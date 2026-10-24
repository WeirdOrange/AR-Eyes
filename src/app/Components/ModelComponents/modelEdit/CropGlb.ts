
import { Buffer } from "buffer";
import { parseBox, type Box } from "./types.ts";
 
/* ------------------------------ glTF subset ------------------------------ */
 
export interface GltfAccessor {
    bufferView?: number;
    byteOffset?: number;
    componentType: number;
    normalized?: boolean;
    count: number;
    type: string;
    min?: number[];
    max?: number[];
    sparse?: {
        count: number;
        indices: { bufferView: number; byteOffset?: number; componentType: number };
        values: { bufferView: number; byteOffset?: number };
    };
}
export interface GltfBufferView {
    buffer: number;
    byteOffset?: number;
    byteLength: number;
    byteStride?: number;
    target?: number;
}
export interface GltfPrimitive {
    attributes: Record<string, number>;
    indices?: number;
    mode?: number;
    material?: number;
    targets?: Record<string, number>[];
}
export interface GltfMesh {
    primitives: GltfPrimitive[];
}
export interface GltfNode {
    children?: number[];
    mesh?: number;
    skin?: number;
    matrix?: number[];
    translation?: number[];
    rotation?: number[];
    scale?: number[];
}
export interface Gltf {
    asset: { version: string };
    scene?: number;
    scenes?: { nodes?: number[] }[];
    nodes?: GltfNode[];
    meshes?: GltfMesh[];
    accessors: GltfAccessor[];
    bufferViews: GltfBufferView[];
    buffers: { byteLength: number; uri?: string }[];
    images?: { bufferView?: number; uri?: string; mimeType?: string }[];
    animations?: { samplers: { input: number; output: number }[] }[];
    skins?: { inverseBindMatrices?: number }[];
    extensionsUsed?: string[];
    [key: string]: unknown;
}
 
export interface CropStats {
    trianglesBefore: number;
    trianglesAfter: number;
    verticesBefore: number;
    verticesAfter: number;
}
 
interface Ctx {
    gltf: Gltf;
    bin: Buffer;
    newViews: Map<number, Buffer>;
    stats: CropStats;
}
 
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;
const COMPONENT_BYTES: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COUNT: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const UNSUPPORTED_EXTENSIONS = ["KHR_draco_mesh_compression", "EXT_meshopt_compression", "EXT_mesh_gpu_instancing"];
 
/* ---------------------------- GLB container ---------------------------- */
 
export function parseGlb(buf: Buffer): { gltf: Gltf; bin: Buffer } {
    if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) throw new Error("Not a GLB file.");
    if (buf.readUInt32LE(4) !== 2) throw new Error("Only glTF 2.0 binary files are supported.");
 
    let gltf: Gltf | null = null;
    let bin: Buffer | null = null;
    let off = 12;
    while (off + 8 <= buf.length) {
        const len = buf.readUInt32LE(off);
        const type = buf.readUInt32LE(off + 4);
        const start = off + 8;
        if (type === CHUNK_JSON && !gltf) gltf = JSON.parse(buf.toString("utf8", start, start + len)) as Gltf;
        else if (type === CHUNK_BIN && !bin) bin = buf.subarray(start, start + len);
        off = start + len;
    }
    if (!gltf) throw new Error("GLB has no JSON chunk.");
    if (!bin) throw new Error("GLB has no binary chunk.");
    return { gltf, bin };
}
 
export function writeGlb(gltf: Gltf, bin: Buffer): Buffer {
    const json = Buffer.from(JSON.stringify(gltf), "utf8");
    const jsonPad = (4 - (json.length % 4)) % 4;
    const binPad = (4 - (bin.length % 4)) % 4;
    const jsonLen = json.length + jsonPad;
    const binLen = bin.length + binPad;
    const out = Buffer.alloc(12 + 8 + jsonLen + 8 + binLen);
 
    out.writeUInt32LE(0x46546c67, 0);
    out.writeUInt32LE(2, 4);
    out.writeUInt32LE(out.length, 8);
    out.writeUInt32LE(jsonLen, 12);
    out.writeUInt32LE(CHUNK_JSON, 16);
    json.copy(out, 20);
    out.fill(0x20, 20 + json.length, 20 + jsonLen);
    const binStart = 20 + jsonLen;
    out.writeUInt32LE(binLen, binStart);
    out.writeUInt32LE(CHUNK_BIN, binStart + 4);
    bin.copy(out, binStart + 8);
    return out;
}
 
/* ------------------------------- matrices ------------------------------- */
// column-major 4x4, as in glTF
 
const IDENTITY = Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
 
export function composeTRS(n: GltfNode): Float64Array {
    if (n.matrix) return Float64Array.from(n.matrix);
    const [tx = 0, ty = 0, tz = 0] = n.translation ?? [];
    const [x = 0, y = 0, z = 0, w = 1] = n.rotation ?? [];
    const [sx = 1, sy = 1, sz = 1] = n.scale ?? [];
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    return Float64Array.from([
        (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
        (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
        (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
        tx, ty, tz, 1,
    ]);
}
 
export function mul(a: Float64Array, b: Float64Array): Float64Array {
    const o = new Float64Array(16);
    for (let c = 0; c < 4; c++)
        for (let r = 0; r < 4; r++) {
            let s = 0;
            for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
            o[c * 4 + r] = s;
        }
    return o;
}
 
/** Indices of the nodes the scene starts from. */
export function sceneRoots(gltf: Gltf): number[] {
    const nodes = gltf.nodes ?? [];
    const isChild = new Set<number>();
    nodes.forEach((n) => (n.children ?? []).forEach((c) => isChild.add(c)));
    const scene = gltf.scenes?.[gltf.scene ?? 0];
    return scene?.nodes ?? nodes.map((_, i) => i).filter((i) => !isChild.has(i));
}
 
export function worldMatrices(gltf: Gltf): Map<number, Float64Array> {
    const nodes = gltf.nodes ?? [];
    const world = new Map<number, Float64Array>();
    const roots = sceneRoots(gltf);
 
    const visit = (i: number, parent: Float64Array): void => {
        const m = mul(parent, composeTRS(nodes[i]));
        world.set(i, m);
        (nodes[i].children ?? []).forEach((c) => visit(c, m));
    };
    roots.forEach((i) => visit(i, IDENTITY));
    return world;
}
 
/* ------------------------------- accessors ------------------------------- */
 
function readPacked(gltf: Gltf, bin: Buffer, index: number): { acc: GltfAccessor; elemSize: number; data: Buffer } {
    const acc = gltf.accessors[index];
    if (acc.sparse) throw new Error("Sparse accessors on cropped geometry are not supported.");
    const compBytes = COMPONENT_BYTES[acc.componentType];
    const comps = TYPE_COUNT[acc.type];
    if (!compBytes || !comps) throw new Error("Unsupported accessor type.");
 
    const elemSize = compBytes * comps;
    const data = Buffer.alloc(acc.count * elemSize);
    if (acc.bufferView === undefined) return { acc, elemSize, data };
 
    const bv = gltf.bufferViews[acc.bufferView];
    const base = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const stride = bv.byteStride ?? elemSize;
    for (let i = 0; i < acc.count; i++) bin.copy(data, i * elemSize, base + i * stride, base + i * stride + elemSize);
    return { acc, elemSize, data };
}
 
function readIndices(gltf: Gltf, bin: Buffer, index: number): Uint32Array {
    const { acc, data } = readPacked(gltf, bin, index);
    const out = new Uint32Array(acc.count);
    if (acc.componentType === 5121) for (let i = 0; i < acc.count; i++) out[i] = data[i];
    else if (acc.componentType === 5123) for (let i = 0; i < acc.count; i++) out[i] = data.readUInt16LE(i * 2);
    else if (acc.componentType === 5125) for (let i = 0; i < acc.count; i++) out[i] = data.readUInt32LE(i * 4);
    else throw new Error("Unsupported index type.");
    return out;
}
 
interface AccessorInfo {
    componentType: number;
    type: string;
    count: number;
    normalized?: boolean;
    min?: number[];
    max?: number[];
    target?: number;
    byteStride?: number;
}
 
function addAccessor(ctx: Ctx, data: Buffer, info: AccessorInfo): number {
    const view: GltfBufferView = { buffer: 0, byteOffset: 0, byteLength: data.length };
    if (info.target) view.target = info.target;
    if (info.byteStride) view.byteStride = info.byteStride;
    const viewIndex = ctx.gltf.bufferViews.push(view) - 1;
    ctx.newViews.set(viewIndex, data);
 
    const acc: GltfAccessor = { bufferView: viewIndex, byteOffset: 0, componentType: info.componentType, count: info.count, type: info.type };
    if (info.normalized) acc.normalized = true;
    if (info.min) acc.min = info.min;
    if (info.max) acc.max = info.max;
    return ctx.gltf.accessors.push(acc) - 1;
}
 
/* ------------------------------- cropping ------------------------------- */
 
const inside = (box: Box, x: number, y: number, z: number): boolean =>
    x >= box.min[0] && x <= box.max[0] && y >= box.min[1] && y <= box.max[1] && z >= box.min[2] && z <= box.max[2];
 
/** Returns false when nothing of the primitive survives; otherwise rewrites it in place. */
function cropPrimitive(ctx: Ctx, prim: GltfPrimitive, world: Float64Array, box: Box): boolean {
    const { gltf, bin } = ctx;
    const mode = prim.mode ?? 4;
    if (mode !== 4 && mode !== 0) throw new Error(`Unsupported primitive mode ${mode} (only triangles and points).`);
    if (prim.targets) throw new Error("Meshes with morph targets are not supported.");
 
    const posIndex = prim.attributes.POSITION;
    const posAcc = posIndex === undefined ? undefined : gltf.accessors[posIndex];
    if (!posAcc || posAcc.componentType !== 5126 || posAcc.type !== "VEC3") {
        throw new Error("Only float POSITION data is supported (no quantized meshes).");
    }
 
    const n = posAcc.count;
    const pos = readPacked(gltf, bin, posIndex).data;
    const wx = new Float64Array(n), wy = new Float64Array(n), wz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        const x = pos.readFloatLE(i * 12), y = pos.readFloatLE(i * 12 + 4), z = pos.readFloatLE(i * 12 + 8);
        wx[i] = world[0] * x + world[4] * y + world[8] * z + world[12];
        wy[i] = world[1] * x + world[5] * y + world[9] * z + world[13];
        wz[i] = world[2] * x + world[6] * y + world[10] * z + world[14];
    }
 
    const indices = prim.indices !== undefined ? readIndices(gltf, bin, prim.indices) : null;
    const count = indices ? indices.length : n;
    const at = (k: number): number => (indices ? indices[k] : k);
 
    const kept: number[] = [];
    if (mode === 4) {
        ctx.stats.trianglesBefore += Math.floor(count / 3);
        for (let t = 0; t + 2 < count; t += 3) {
            const a = at(t), b = at(t + 1), c = at(t + 2);
            const cx = (wx[a] + wx[b] + wx[c]) / 3, cy = (wy[a] + wy[b] + wy[c]) / 3, cz = (wz[a] + wz[b] + wz[c]) / 3;
            if (inside(box, cx, cy, cz)) kept.push(a, b, c);
        }
        ctx.stats.trianglesAfter += kept.length / 3;
    } else {
        for (let k = 0; k < count; k++) {
            const v = at(k);
            if (inside(box, wx[v], wy[v], wz[v])) kept.push(v);
        }
    }
    ctx.stats.verticesBefore += n;
    if (kept.length === 0) return false;
 
    // Compact: the new vertex order is the order of first use
    const remap = new Int32Array(n).fill(-1);
    const order: number[] = [];
    const newIndices: number[] = new Array(kept.length);
    for (let k = 0; k < kept.length; k++) {
        const v = kept[k];
        if (remap[v] < 0) {
            remap[v] = order.length;
            order.push(v);
        }
        newIndices[k] = remap[v];
    }
    const m = order.length;
    ctx.stats.verticesAfter += m;
 
    for (const [name, accIndex] of Object.entries(prim.attributes)) {
        const { acc, elemSize, data } = readPacked(gltf, bin, accIndex);
        const stride = Math.ceil(elemSize / 4) * 4; // vertex attributes must be 4-byte aligned
        const out = Buffer.alloc(m * stride);
        for (let j = 0; j < m; j++) data.copy(out, j * stride, order[j] * elemSize, order[j] * elemSize + elemSize);
 
        const info: AccessorInfo = { componentType: acc.componentType, type: acc.type, count: m, normalized: acc.normalized, target: 34962 };
        if (stride !== elemSize) info.byteStride = stride;
        if (name === "POSITION") {
            const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
            for (let j = 0; j < m; j++)
                for (let c = 0; c < 3; c++) {
                    const v = out.readFloatLE(j * stride + c * 4);
                    if (v < min[c]) min[c] = v;
                    if (v > max[c]) max[c] = v;
                }
            info.min = min;
            info.max = max;
        }
        prim.attributes[name] = addAccessor(ctx, out, info);
    }
 
    const use32 = m > 65535;
    const idxBuf = Buffer.alloc(newIndices.length * (use32 ? 4 : 2));
    for (let k = 0; k < newIndices.length; k++) {
        if (use32) idxBuf.writeUInt32LE(newIndices[k], k * 4);
        else idxBuf.writeUInt16LE(newIndices[k], k * 2);
    }
    prim.indices = addAccessor(ctx, idxBuf, {
        componentType: use32 ? 5125 : 5123, type: "SCALAR", count: newIndices.length, target: 34963,
    });
    return true;
}
 
/* -------------------- drop unused data and repack the BIN -------------------- */
 
function repack(gltf: Gltf, bin: Buffer, newViews: Map<number, Buffer>): Buffer {
    // 1. accessors still referenced
    const usedAcc = new Set<number>();
    const mark = (i: number | undefined): void => { if (i !== undefined) usedAcc.add(i); };
    for (const mesh of gltf.meshes ?? [])
        for (const p of mesh.primitives) {
            Object.values(p.attributes).forEach(mark);
            mark(p.indices);
            (p.targets ?? []).forEach((t) => Object.values(t).forEach(mark));
        }
    for (const a of gltf.animations ?? []) for (const s of a.samplers) { mark(s.input); mark(s.output); }
    for (const s of gltf.skins ?? []) mark(s.inverseBindMatrices);
 
    const accMap = new Map<number, number>();
    const accessors: GltfAccessor[] = [];
    gltf.accessors.forEach((acc, i) => {
        if (usedAcc.has(i)) {
            accMap.set(i, accessors.length);
            accessors.push(acc);
        }
    });
 
    // 2. buffer views still referenced (by accessors, sparse data, embedded images)
    const usedViews = new Set<number>();
    accessors.forEach((a) => {
        if (a.bufferView !== undefined) usedViews.add(a.bufferView);
        if (a.sparse) { usedViews.add(a.sparse.indices.bufferView); usedViews.add(a.sparse.values.bufferView); }
    });
    (gltf.images ?? []).forEach((img) => { if (img.bufferView !== undefined) usedViews.add(img.bufferView); });
 
    const viewMap = new Map<number, number>();
    const views: GltfBufferView[] = [];
    const chunks: Buffer[] = [];
    let offset = 0;
    gltf.bufferViews.forEach((bv, i) => {
        if (!usedViews.has(i)) return;
        const start = bv.byteOffset ?? 0;
        const bytes = newViews.get(i) ?? bin.subarray(start, start + bv.byteLength);
        const pad = (4 - (offset % 4)) % 4;
        if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
        viewMap.set(i, views.length);
        views.push({ ...bv, buffer: 0, byteOffset: offset, byteLength: bytes.length });
        chunks.push(bytes);
        offset += bytes.length;
    });
 
    // 3. rewrite references
    const acc = (i: number): number => accMap.get(i) as number;
    const view = (i: number): number => viewMap.get(i) as number;
    for (const mesh of gltf.meshes ?? [])
        for (const p of mesh.primitives) {
            for (const k of Object.keys(p.attributes)) p.attributes[k] = acc(p.attributes[k]);
            if (p.indices !== undefined) p.indices = acc(p.indices);
        }
    for (const a of gltf.animations ?? []) for (const s of a.samplers) { s.input = acc(s.input); s.output = acc(s.output); }
    for (const s of gltf.skins ?? []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = acc(s.inverseBindMatrices);
    accessors.forEach((a) => {
        if (a.bufferView !== undefined) a.bufferView = view(a.bufferView);
        if (a.sparse) {
            a.sparse.indices.bufferView = view(a.sparse.indices.bufferView);
            a.sparse.values.bufferView = view(a.sparse.values.bufferView);
        }
    });
    (gltf.images ?? []).forEach((img) => { if (img.bufferView !== undefined) img.bufferView = view(img.bufferView); });
 
    const newBin = Buffer.concat(chunks);
    gltf.accessors = accessors;
    gltf.bufferViews = views;
    gltf.buffers = [{ byteLength: newBin.length }];
    return newBin;
}
 
/* --------------------------------- public --------------------------------- */
 
export function cropGlb(input: Buffer, boxInput: unknown): { glb: Buffer; stats: CropStats } {
    const box = parseBox(boxInput);
    const { gltf, bin } = parseGlb(input);
 
    for (const ext of gltf.extensionsUsed ?? []) {
        if (UNSUPPORTED_EXTENSIONS.includes(ext)) {
            throw new Error(`This GLB uses ${ext}, which can't be cropped. Crop before compressing, or export an uncompressed GLB.`);
        }
    }
    if (gltf.buffers.length !== 1 || gltf.buffers[0].uri) throw new Error("Expected a single embedded binary buffer.");
 
    const world = worldMatrices(gltf);
    const users = new Map<number, number[]>();
    (gltf.nodes ?? []).forEach((node, i) => {
        if (node.mesh === undefined) return;
        if (node.skin !== undefined) throw new Error("Skinned meshes are not supported.");
        const list = users.get(node.mesh) ?? [];
        list.push(i);
        users.set(node.mesh, list);
    });
    for (const [mesh, nodes] of users) {
        if (nodes.length > 1) throw new Error(`Mesh ${mesh} is instanced by ${nodes.length} nodes, which can't be cropped.`);
    }
 
    const ctx: Ctx = {
        gltf, bin, newViews: new Map(),
        stats: { trianglesBefore: 0, trianglesAfter: 0, verticesBefore: 0, verticesAfter: 0 },
    };
 
    // Crop every mesh that is actually placed in the scene
    const meshMap = new Map<number, number>();
    const meshes: GltfMesh[] = [];
    (gltf.meshes ?? []).forEach((mesh, mi) => {
        const nodeIdx = users.get(mi)?.[0];
        const m = nodeIdx !== undefined ? world.get(nodeIdx) : undefined;
        if (!m) return; // not part of the rendered scene: drop it
        mesh.primitives = mesh.primitives.filter((p) => cropPrimitive(ctx, p, m, box));
        if (mesh.primitives.length > 0) {
            meshMap.set(mi, meshes.length);
            meshes.push(mesh);
        }
    });
    if (meshes.length === 0) throw new Error("The crop box removes the whole model. Make it larger.");
 
    gltf.meshes = meshes;
    (gltf.nodes ?? []).forEach((node) => {
        if (node.mesh === undefined) return;
        const mapped = meshMap.get(node.mesh);
        if (mapped !== undefined) node.mesh = mapped;
        else delete node.mesh;
    });
 
    const newBin = repack(gltf, bin, ctx.newViews);
    return { glb: writeGlb(gltf, newBin), stats: ctx.stats };
}