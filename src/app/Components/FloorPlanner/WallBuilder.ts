import { AbstractMesh, Color3, Mesh, MeshBuilder, StandardMaterial, SubMesh, TransformNode, type Scene } from "@babylonjs/core";

export type WallType = "physical" | "occluder"

export interface WallOpening {
    kind: "door" | "window";
    offset: number;   // metres from the wall's START to the CENTRE of the opening
    width: number;    // metres
    height: number;   // metres
    sill: number;     // metres from the floor to the bottom of the opening (0 for doors)
}

export interface WallOptions {
    length: number;
    height: number;
    thickness: number;
    openings: WallOpening[];
    color?: string;
    type?: WallType; // undefined = "physical"
}

export const DEFAULT_WALL_COLOR = "#e8e6e1";

const MIN_OPENING = 0.3;
const END_MARGIN = 0.1;      // solid wall kept between an opening and a corner
const DEFAULT_COLOR = "#e8e6e1";

const num = (v: unknown, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Turns whatever came out of the database into safe options (a hand-edited or old row must not crash the scene). */
export function readWallOptions(raw: unknown): WallOptions {
    const o = (raw ?? {}) as Record<string, unknown>;
    const openings = Array.isArray(o.openings) ? o.openings : [];
    return {
        length: Math.max(num(o.length, 1), 0.1),
        height: clamp(num(o.height, 2.7), 0.5, 10),
        thickness: clamp(num(o.thickness, 0.2), 0.05, 1),
        color: typeof o.color === "string" && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : DEFAULT_COLOR,
        type: o.type === "occluder" ? "occluder" : "physical",
        openings: openings.map((x: any): WallOpening => ({
            kind: x?.kind === "door" ? "door" : "window",
            offset: num(x?.offset, 0),
            width: num(x?.width, 0.9),
            height: num(x?.height, 1.2),
            sill: Math.max(num(x?.sill, 0), 0),
        })),
    };
}

/** Keeps an opening inside the wall: never wider than it, never past a corner, never taller than the wall. */
function fitOpening(o: WallOpening, length: number, wallHeight: number): WallOpening | null {
    const width = Math.min(Math.max(o.width, MIN_OPENING), length - 2 * END_MARGIN);
    if (width < MIN_OPENING) return null; // wall too short to hold anything
    const offset = clamp(o.offset, width / 2 + END_MARGIN, length - width / 2 - END_MARGIN);
    const sill = clamp(o.sill, 0, wallHeight - MIN_OPENING);
    const height = clamp(o.height, MIN_OPENING, wallHeight - sill);
    return { kind: o.kind, offset, width, height, sill };
}

// Materials are shared between walls (looked up by name), so rebuilding a wall never disposes them.
function material(scene: Scene, name: string, setup: (m: StandardMaterial) => void): StandardMaterial {
    const existing = scene.getMaterialByName(name);
    if (existing instanceof StandardMaterial) return existing;
    const m = new StandardMaterial(name, scene);
    setup(m);
    return m;
}
const wallMaterial = (scene: Scene, color: string) => {
    const c = color.toLowerCase();
    return material(scene, `wall_${c}`, (m) => {
        m.diffuseColor = Color3.FromHexString(c);
        m.specularColor = new Color3(0.08, 0.08, 0.08);
    });
};

// Occluders: a faint ghost in the editor, depth-only (invisible) in AR.
const occluderMeshes = new WeakSet<AbstractMesh>(); // a WeakSet, so no metadata that could confuse getMeta
const xrScenes = new WeakSet<Scene>();

function styleOccluder(m: StandardMaterial, inXR: boolean) {
    if (inXR) {
        m.disableColorWrite = true;  // writes depth, draws no colour
        m.alpha = 1;
    } else {
        m.disableColorWrite = false;
        m.diffuseColor = new Color3(0.2, 0.7, 0.9);
        m.alpha = 0.3;
    }
}

const occluderMaterial = (scene: Scene) =>
    material(scene, "wall_occluder", (m) => {
        m.backFaceCulling = false;
        styleOccluder(m, xrScenes.has(scene));
    });

export function setOccluderXR(scene: Scene, inXR: boolean): void {
    if (inXR) xrScenes.add(scene); else xrScenes.delete(scene);
    const m = scene.getMaterialByName("wall_occluder");
    if (m instanceof StandardMaterial) styleOccluder(m, inXR);
}

// Occluders must draw first so their depth hides everything behind them.
export function occluderFirst(a: SubMesh, b: SubMesh): number {
    const rank = (s: SubMesh) => (occluderMeshes.has(s.getMesh()) ? 0 : 1);
    return rank(a) - rank(b) || a.getMesh().uniqueId - b.getMesh().uniqueId;
}

const glassMaterial = (scene: Scene) =>
    material(scene, "wall_glass", (m) => {
        m.diffuseColor = new Color3(0.7, 0.85, 0.95);
        m.alpha = 0.35;
        m.backFaceCulling = false;
    });

const frameMaterial = (scene: Scene) =>
    material(scene, "wall_frame", (m) => {
        m.diffuseColor = new Color3(0.96, 0.96, 0.96);
        m.specularColor = new Color3(0.1, 0.1, 0.1);
    });

const doorMaterial = (scene: Scene) =>
    material(scene, "wall_door", (m) => {
        m.diffuseColor = new Color3(0.55, 0.36, 0.2);
        m.specularColor = new Color3(0.1, 0.1, 0.1);
    });

/** Merges pieces into one mesh (one draw call) and parents it to the wall. Pieces are in wall-local space. */
function mergeInto(root: TransformNode, pieces: (Mesh | null)[], mat: StandardMaterial, name: string, occluder = false): void {
    const list = pieces.filter((p): p is Mesh => p !== null);
    if (list.length === 0) return;
    const merged = list.length === 1 ? list[0] : Mesh.MergeMeshes(list, true, true);
    if (!merged) return;
    merged.name = name;
    merged.material = mat;
    merged.parent = root;
    if (occluder) occluderMeshes.add(merged);
}

/** Fills `root` with the wall's meshes. Call it on an empty node (buildWall) or after clearing its children. */
export function populateWall(root: TransformNode, options: WallOptions): void {
    const scene = root.getScene();
    const { length, height, thickness } = options;
    const half = length / 2;
    const id = root.name;

    // A box spanning z0..z1 (along the wall, measured from the START) and y0..y1 (height), built in wall-local space.
    const box = (label: string, z0: number, z1: number, y0: number, y1: number, depth = thickness): Mesh | null => {
        if (z1 - z0 < 1e-4 || y1 - y0 < 1e-4) return null;
        const m = MeshBuilder.CreateBox(`${id}_${label}`, { width: depth, height: y1 - y0, depth: z1 - z0 }, scene);
        m.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2 - half);
        return m;
    };

    const openings = options.openings
        .map((o) => fitOpening(o, length, height))
        .filter((o): o is WallOpening => o !== null)
        .sort((a, b) => a.offset - b.offset);

    const solids: (Mesh | null)[] = [];
    const frames: (Mesh | null)[] = [];
    const glass: (Mesh | null)[] = [];
    const leaves: (Mesh | null)[] = [];

    // The wall extends half a thickness past each end so that walls meeting at a corner close up with no notch.
    let cursor = -thickness / 2;

    for (const o of openings) {
        const z0 = o.offset - o.width / 2;
        const z1 = o.offset + o.width / 2;
        const top = o.sill + o.height;

        solids.push(box("segment", cursor, z0, 0, height));
        if (o.sill > 0) solids.push(box("below", z0, z1, 0, o.sill));    // under a window
        if (top < height) solids.push(box("above", z0, z1, top, height)); // lintel over a door / window

        // Frame: a thin surround slightly narrower than the wall.
        const bar = 0.05;
        const fd = thickness * 0.7;
        frames.push(box("frameL", z0, z0 + bar, o.sill, top, fd));
        frames.push(box("frameR", z1 - bar, z1, o.sill, top, fd));
        frames.push(box("frameT", z0, z1, top - bar, top, fd));
        if (o.kind === "window") frames.push(box("frameB", z0, z1, o.sill, o.sill + bar, fd));

        if (o.kind === "window") {
            glass.push(box("glass", z0 + bar, z1 - bar, o.sill + bar, top - bar, 0.02));
        } else {
            leaves.push(box("leaf", z0 + bar, z1 - bar, o.sill, top - bar, 0.04));
        }
        cursor = z1;
    }
    solids.push(box("segment", cursor, length + thickness / 2, 0, height));
    
    if (options.type === "occluder") {
        mergeInto(root, solids, occluderMaterial(scene), `${id}_occluder`, true);
        for (const p of [...frames, ...glass, ...leaves]) p?.dispose();
        return;
    }
    mergeInto(root, solids, wallMaterial(scene, options.color ?? DEFAULT_WALL_COLOR), `${id}_wall`);
    mergeInto(root, frames, frameMaterial(scene), `${id}_frames`);
    mergeInto(root, glass, glassMaterial(scene), `${id}_glass`);
    mergeInto(root, leaves, doorMaterial(scene), `${id}_doors`);
}

export function buildWall(scene: Scene, name: string, options: WallOptions): TransformNode {
    const root = new TransformNode(name, scene);
    populateWall(root, options);
    return root;
}