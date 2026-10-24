import { Buffer } from "buffer";
import { cropGlb, type CropStats } from "./CropGlb.ts";
import { cropPly, type PlyStats } from "./CropPly.ts";
import { parseBox, type Box } from "./types.js";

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

export interface CropDeps {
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

export interface CropInput {
    token: string;
    modelId: unknown;
    model: unknown;
    pointCloud?: unknown;
}

export interface CropResult {
    modelUrl: string;
    plyUrl: string | null;
    stats: { model: CropStats; pointCloud: PlyStats | null };
}

const DEFAULT_CROP = { minX: 0, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 1 };
const DEFAULT_MAX_BYTES = 500 * 1024 * 1024;

// One crop per model at a time: two tabs / a double click would otherwise race on the "original" bookkeeping
const inflight = new Set<string>();

async function authorise(token: string, modelId: unknown, deps: CropDeps): Promise<ModelRow> {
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

async function readLimited(deps: CropDeps, path: string): Promise<Buffer> {
    const buf = await deps.read(path);
    const max = deps.maxBytes ?? DEFAULT_MAX_BYTES;
    if (buf.length > max) throw new HttpError(413, `This file is too large to crop (${Math.round(buf.length / 1024 / 1024)} MB).`);
    return buf;
}

/** Re-read inside the lock, so a request that waited never works from a stale row. */
async function freshRow(deps: CropDeps, id: string): Promise<ModelRow> {
    const row = await deps.getModel(id);
    if (!row) throw new HttpError(404, "Model not found.");
    return row;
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

/**
 * Crops from the model's CURRENT files. The very first originals are remembered so they can be restored;
 * later crops chain from the previous crop.
 */
export async function cropModel(input: CropInput, deps: CropDeps): Promise<CropResult> {
    const authorised = await authorise(input.token, input.modelId, deps);

    let modelBox: Box;
    let pointCloudBox: Box | null = null;
    try {
        modelBox = parseBox(input.model);
        if (input.pointCloud) pointCloudBox = parseBox(input.pointCloud);
    } catch (e) {
        throw new HttpError(400, e instanceof Error ? e.message : "Invalid crop box.");
    }

    return exclusive(authorised.id, async () => {
        const row = await freshRow(deps, authorised.id);
        let cropped: { glb: Buffer; stats: CropStats };
        try {
            cropped = cropGlb(await readLimited(deps, row.r2_model_path), modelBox);
        } catch (e) {
            if (e instanceof HttpError) throw e;
            throw new HttpError(422, e instanceof Error ? e.message : "Couldn't crop the model.");
        }

        let croppedPly: { ply: Buffer; stats: PlyStats } | null = null;
        if (row.r2_ply_path && pointCloudBox) {
            try {
                croppedPly = cropPly(await readLimited(deps, row.r2_ply_path), pointCloudBox);
            } catch (e) {
                if (e instanceof HttpError) throw e;
                throw new HttpError(422, `Point cloud: ${e instanceof Error ? e.message : "couldn't crop it."}`);
            }
        }

        // Everything above is read-only; nothing in R2 or the database changes unless all of it succeeded.
        const stamp = Date.now();
        const modelUrl = await deps.write({ buffer: cropped.glb, contentType: "model/gltf-binary", nameHint: `${row.id}-${stamp}.glb` });
        const plyUrl = croppedPly
            ? await deps.write({ buffer: croppedPly.ply, contentType: "application/octet-stream", nameHint: `${row.id}-${stamp}.ply` })
            : row.r2_ply_path;

        await deps.updateModel(row.id, {
            r2_model_path: modelUrl,
            r2_ply_path: plyUrl,
            // keep the first original only
            r2_model_original_path: row.r2_model_original_path ?? row.r2_model_path,
            r2_ply_original_path: row.r2_ply_original_path ?? row.r2_ply_path,
            edit_state: { ...(row.edit_state ?? {}), crop: DEFAULT_CROP }, // the crop is baked in now
            modified_at: new Date().toISOString(),
        });

        // Delete the intermediate crop we just replaced (never the original)
        if (deps.remove) {
            if (row.r2_model_original_path && row.r2_model_path !== row.r2_model_original_path) await deps.remove(row.r2_model_path).catch(() => {});
            if (croppedPly && row.r2_ply_path && row.r2_ply_original_path && row.r2_ply_path !== row.r2_ply_original_path) {
                await deps.remove(row.r2_ply_path).catch(() => {});
            }
        }

        return { modelUrl, plyUrl, stats: { model: cropped.stats, pointCloud: croppedPly?.stats ?? null } };
    });
}

export async function restoreOriginal(input: { token: string; modelId: unknown }, deps: CropDeps): Promise<{ modelUrl: string; plyUrl: string | null }> {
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
            edit_state: { ...(row.edit_state ?? {}), crop: DEFAULT_CROP },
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