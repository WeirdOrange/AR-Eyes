
import { cropGlb, type CropStats } from "./CropGlb.ts";
import { cropPly, type PlyStats } from "./CropPly.ts";
import { transformGlb } from "./TransformGlb.ts";
import { transformPly } from "./TransformPly.ts";
import { parseBox, parseTransform, type Box, type Mat4 } from "./types.js";
 
export class HttpError extends Error {
    status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}
 
/** The columns of the `models` table this feature touches. */
export interface ModelRow {
    id: string;
    user_id: string;
    r2_model_path: string;
    r2_ply_path: string | null;
    r2_model_original_path: string | null;
    r2_ply_original_path: string | null;
    edit_state: Record<string, unknown> | null;
}
 
export interface ModelPatch {
    r2_model_path: string;
    r2_ply_path: string | null;
    r2_model_original_path: string | null;
    r2_ply_original_path: string | null;
    edit_state: Record<string, unknown>;
    modified_at: string;
}
 
export interface EditDeps {
    /** Resolve a Supabase access token to a user; throw if it's invalid. */
    verifyUser(token: string): Promise<{ id: string }>;
    getModel(id: string): Promise<ModelRow | null>;
    updateModel(id: string, patch: ModelPatch): Promise<void>;
    /** `storedPath` is whatever is in models.r2_*_path (a public URL). */
    read(storedPath: string): Promise<Buffer>;
    /** Upload and return the value to store in the row (public URL). */
    write(file: { buffer: Buffer; contentType: string; nameHint: string }): Promise<string>;
    remove?(storedPath: string): Promise<void>;
    /** Refuse bigger inputs (the whole file is held in memory). Default 500 MB. */
    maxBytes?: number;
}
 
export interface EditInput {
    token: string;
    modelId: unknown;
    /** { model: Box, pointCloud?: Box | null } or null/absent */
    crop?: unknown;
    /** { model: Mat4, pointCloud?: Mat4 | null } or null/absent */
    transform?: unknown;
}
 
export interface EditResult {
    modelUrl: string;
    plyUrl: string | null;
    stats: { crop: CropStats | null; pointCloud: PlyStats | null };
}
 
const DEFAULT_CROP = { minX: 0, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 1 };
const DEFAULT_ROTATION = { x: 0, y: 0, z: 0 };
const DEFAULT_MAX_BYTES = 500 * 1024 * 1024;
 
// One change per model at a time: two tabs / a double click would otherwise race on the "original" bookkeeping
const inflight = new Set<string>();
 
const asRecord = (v: unknown): Record<string, unknown> | null =>
    v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
 
async function authorise(token: string, modelId: unknown, deps: EditDeps): Promise<ModelRow> {
    if (typeof modelId !== "string" || !modelId) throw new HttpError(400, "modelId is required.");
 
    let user: { id: string };
    try {
        user = await deps.verifyUser(token);
    } catch {
        throw new HttpError(401, "Please sign in again.");
    }
    const row = await deps.getModel(modelId);
    if (!row) throw new HttpError(404, "Model not found.");
    if (row.user_id !== user.id) throw new HttpError(403, "Only the owner can change this model.");
    return row;
}
 
/** Re-read inside the lock, so a request that waited never works from a stale row. */
async function freshRow(deps: EditDeps, id: string): Promise<ModelRow> {
    const row = await deps.getModel(id);
    if (!row) throw new HttpError(404, "Model not found.");
    return row;
}
 
async function readLimited(deps: EditDeps, path: string): Promise<Buffer> {
    const buf = await deps.read(path);
    const max = deps.maxBytes ?? DEFAULT_MAX_BYTES;
    if (buf.length > max) throw new HttpError(413, `This file is too large to edit (${Math.round(buf.length / 1024 / 1024)} MB).`);
    return buf;
}
 
async function exclusive<T>(modelId: string, work: () => Promise<T>): Promise<T> {
    if (inflight.has(modelId)) throw new HttpError(409, "This model is already being changed. Try again in a moment.");
    inflight.add(modelId);
    try {
        return await work();
    } finally {
        inflight.delete(modelId);
    }
}
 
/** Runs a cropper/transformer and turns its plain Error into a 422 the user can read. */
function step<T>(label: string, fn: () => T): T {
    try {
        return fn();
    } catch (e) {
        throw new HttpError(422, `${label}${e instanceof Error ? e.message : "couldn't be edited."}`);
    }
}
 
/**
 * Applies the requested edits to the model's CURRENT files. The very first originals are remembered so they can
 * be restored; later edits chain from the previous result.
 */
export async function applyEdits(input: EditInput, deps: EditDeps): Promise<EditResult> {
    const authorised = await authorise(input.token, input.modelId, deps);
 
    const cropIn = asRecord(input.crop);
    const transformIn = asRecord(input.transform);
    if (!cropIn && !transformIn) throw new HttpError(400, "Nothing to apply.");
 
    let cropModelBox: Box | null = null;
    let cropPlyBox: Box | null = null;
    let modelMatrix: Mat4 | null = null;
    let plyMatrix: Mat4 | null = null;
    try {
        if (cropIn) {
            cropModelBox = parseBox(cropIn.model);
            if (cropIn.pointCloud) cropPlyBox = parseBox(cropIn.pointCloud);
        }
        if (transformIn) {
            modelMatrix = parseTransform(transformIn.model);
            if (transformIn.pointCloud) plyMatrix = parseTransform(transformIn.pointCloud);
        }
    } catch (e) {
        throw new HttpError(400, e instanceof Error ? e.message : "Invalid edit.");
    }
 
    return exclusive(authorised.id, async () => {
        const row = await freshRow(deps, authorised.id);
 
        // The model and its point cloud must change together, or the viewer's "Point cloud" toggle would show a different object
        if (row.r2_ply_path && ((cropModelBox && !cropPlyBox) || (modelMatrix && !plyMatrix))) {
            throw new HttpError(400, "The point cloud must be edited together with the model. Wait for it to finish loading and try again.");
        }
 
        let glb = await readLimited(deps, row.r2_model_path);
        let cropStats: CropStats | null = null;
        if (cropModelBox) {
            const box = cropModelBox;
            const cropped = step("", () => cropGlb(glb, box));
            glb = cropped.glb;
            cropStats = cropped.stats;
        }
        if (modelMatrix) {
            const m = modelMatrix;
            glb = step("", () => transformGlb(glb, m).glb);
        }
 
        let ply: Buffer | null = null;
        let plyStats: PlyStats | null = null;
        if (row.r2_ply_path && (cropPlyBox || plyMatrix)) {
            ply = await readLimited(deps, row.r2_ply_path);
            if (cropPlyBox) {
                const box = cropPlyBox;
                const source = ply;
                const cropped = step("Point cloud: ", () => cropPly(source, box));
                ply = cropped.ply;
                plyStats = cropped.stats;
            }
            if (plyMatrix) {
                const m = plyMatrix;
                const source = ply;
                ply = step("Point cloud: ", () => transformPly(source, m).ply);
            }
        }
 
        // Everything above is read-only; nothing in R2 or the database changes unless all of it succeeded.
        const stamp = Date.now();
        const modelUrl = await deps.write({ buffer: glb, contentType: "model/gltf-binary", nameHint: `${row.id}-${stamp}.glb` });
        const plyUrl = ply
            ? await deps.write({ buffer: ply, contentType: "application/octet-stream", nameHint: `${row.id}-${stamp}.ply` })
            : row.r2_ply_path;
 
        await deps.updateModel(row.id, {
            r2_model_path: modelUrl,
            r2_ply_path: plyUrl,
            // keep the first original only
            r2_model_original_path: row.r2_model_original_path ?? row.r2_model_path,
            r2_ply_original_path: row.r2_ply_original_path ?? row.r2_ply_path,
            // what was baked in must not be applied a second time by the viewer
            edit_state: {
                ...(row.edit_state ?? {}),
                ...(cropModelBox ? { crop: DEFAULT_CROP } : {}),
                ...(modelMatrix ? { scale: 1, rotation: DEFAULT_ROTATION } : {}),
            },
            modified_at: new Date().toISOString(),
        });
 
        // Delete the intermediate files we just replaced (never the originals)
        if (deps.remove) {
            if (row.r2_model_original_path && row.r2_model_path !== row.r2_model_original_path) await deps.remove(row.r2_model_path).catch(() => {});
            if (ply && row.r2_ply_path && row.r2_ply_original_path && row.r2_ply_path !== row.r2_ply_original_path) {
                await deps.remove(row.r2_ply_path).catch(() => {});
            }
        }
 
        return { modelUrl, plyUrl, stats: { crop: cropStats, pointCloud: plyStats } };
    });
}
 
export async function restoreOriginal(input: { token: string; modelId: unknown }, deps: EditDeps): Promise<{ modelUrl: string; plyUrl: string | null }> {
    const authorised = await authorise(input.token, input.modelId, deps);
 
    return exclusive(authorised.id, async () => {
        const row = await freshRow(deps, authorised.id);
        const originalModel = row.r2_model_original_path;
        if (!originalModel) throw new HttpError(409, "This model has no original to restore.");
 
        const plyUrl = row.r2_ply_original_path ?? row.r2_ply_path;
        await deps.updateModel(row.id, {
            r2_model_path: originalModel,
            r2_ply_path: plyUrl,
            r2_model_original_path: null,
            r2_ply_original_path: null,
            edit_state: { ...(row.edit_state ?? {}), crop: DEFAULT_CROP, scale: 1, rotation: DEFAULT_ROTATION },
            modified_at: new Date().toISOString(),
        });
 
        if (deps.remove) {
            await deps.remove(row.r2_model_path).catch(() => {});
            if (row.r2_ply_original_path && row.r2_ply_path && row.r2_ply_path !== row.r2_ply_original_path) {
                await deps.remove(row.r2_ply_path).catch(() => {});
            }
        }
        return { modelUrl: originalModel, plyUrl };
    });
}