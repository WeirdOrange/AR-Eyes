import assert from "node:assert/strict";
import fs from "node:fs";
import { cropGlb, parseGlb, writeGlb, type Gltf } from "../src/cropGlb.js";
import { cropPly } from "../src/cropPly.js";
import { cropModel, restoreOriginal, HttpError, type CropDeps, type ModelRow, type ModelPatch } from "../src/cropService.js";
import { createCropHandlers, type RequestLike, type ResponseLike } from "../src/cropRoutes.js";
import process from "node:process";
import { Buffer } from "buffer";

/* ---------- synthetic GLB: N x N quad grid in the XY plane, parent translate + child scale ---------- */
function makeGlb(N = 20) {
    const verts = (N + 1) * (N + 1);
    const pos = Buffer.alloc(verts * 12), nrm = Buffer.alloc(verts * 12), uv = Buffer.alloc(verts * 8);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const v = j * (N + 1) + i;
        pos.writeFloatLE(i, v * 12); pos.writeFloatLE(j, v * 12 + 4); pos.writeFloatLE(0, v * 12 + 8);
        nrm.writeFloatLE(1, v * 12 + 8);
        uv.writeFloatLE(i / N, v * 8); uv.writeFloatLE(j / N, v * 8 + 4);
    }
    const tris: number[] = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        tris.push(a, b, d, a, d, c);
    }
    const idx = Buffer.alloc(tris.length * 4); // uint32 on purpose
    tris.forEach((t, k) => idx.writeUInt32LE(t, k * 4));
    const image = Buffer.from("FAKE-PNG-BYTES-1234567");

    const parts = [pos, nrm, uv, idx, image];
    const views: Gltf["bufferViews"] = [];
    const chunks: Buffer[] = [];
    let off = 0;
    parts.forEach((p) => {
        const pad = (4 - (off % 4)) % 4;
        if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; }
        views.push({ buffer: 0, byteOffset: off, byteLength: p.length });
        chunks.push(p);
        off += p.length;
    });
    const bin = Buffer.concat(chunks);
    const gltf: Gltf = {
        asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }],
        nodes: [{ children: [1], translation: [10, 0, 0] }, { mesh: 0, scale: [2, 2, 2] }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
        materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
        textures: [{ source: 0 }], images: [{ bufferView: 4, mimeType: "image/jpeg" }],
        accessors: [
            { bufferView: 0, componentType: 5126, count: verts, type: "VEC3", min: [0, 0, 0], max: [N, N, 0] },
            { bufferView: 1, componentType: 5126, count: verts, type: "VEC3" },
            { bufferView: 2, componentType: 5126, count: verts, type: "VEC2" },
            { bufferView: 3, componentType: 5125, count: tris.length, type: "SCALAR" },
        ],
        bufferViews: views, buffers: [{ byteLength: bin.length }],
    };
    return { glb: writeGlb(gltf, bin), image, N, tris };
}

function readBack(glb: Buffer) {
    const { gltf, bin } = parseGlb(glb);
    const prim = gltf.meshes![0].primitives[0];
    const p = gltf.accessors[prim.attributes.POSITION];
    const ix = gltf.accessors[prim.indices!];
    const pOff = gltf.bufferViews[p.bufferView!].byteOffset! + (p.byteOffset ?? 0);
    const iOff = gltf.bufferViews[ix.bufferView!].byteOffset! + (ix.byteOffset ?? 0);
    const positions: number[][] = [];
    for (let i = 0; i < p.count; i++) positions.push([0, 1, 2].map((c) => bin.readFloatLE(pOff + i * 12 + c * 4)));
    const indices: number[] = [];
    for (let i = 0; i < ix.count; i++) indices.push(ix.componentType === 5123 ? bin.readUInt16LE(iOff + i * 2) : bin.readUInt32LE(iOff + i * 4));
    return { gltf, bin, prim, positions, indices, pAcc: p };
}

const section = (name: string) => console.log(`\n# ${name}`);

/* ---------------------------------- GLB ---------------------------------- */
section("GLB");
{
    const { glb, image, tris } = makeGlb(20);
    // world = translate(10) * scale(2): x_w = 2x + 10, y_w = 2y. Keep world x in [10, 30] and y in [0, 20]
    const box = { min: [10, 0, -1], max: [30, 20, 1] };

    // expected count, computed independently from the raw grid
    let expected = 0;
    for (let t = 0; t < tris.length; t += 3) {
        let sx = 0, sy = 0;
        for (let k = 0; k < 3; k++) { const v = tris[t + k]; sx += v % 21; sy += Math.floor(v / 21); }
        const cx = 2 * (sx / 3) + 10, cy = 2 * (sy / 3);
        if (cx >= 10 && cx <= 30 && cy >= 0 && cy <= 20) expected++;
    }

    const { glb: out, stats } = cropGlb(glb, box);
    assert.equal(stats.trianglesBefore, 20 * 20 * 2);
    assert.equal(stats.trianglesAfter, expected, "triangle count matches independent calculation");
    assert.ok(expected > 0 && expected < stats.trianglesBefore);
    assert.ok(out.length < glb.length, "file got smaller");

    const r = readBack(out);
    assert.equal(r.indices.length, expected * 3);
    assert.ok(Math.max(...r.indices) < r.positions.length, "indices stay in range");
    assert.equal(r.positions.length, stats.verticesAfter);
    assert.ok(r.positions.length < 21 * 21, "unused vertices were dropped");

    for (let t = 0; t < r.indices.length; t += 3) {
        let cx = 0, cy = 0;
        for (let k = 0; k < 3; k++) { const p = r.positions[r.indices[t + k]]; cx += 2 * p[0] + 10; cy += 2 * p[1]; }
        cx /= 3; cy /= 3;
        assert.ok(cx >= 10 - 1e-6 && cx <= 30 + 1e-6 && cy >= -1e-6 && cy <= 20 + 1e-6, "kept centroids are inside the box");
    }

    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    r.positions.forEach((p) => p.forEach((v, c) => { mn[c] = Math.min(mn[c], v); mx[c] = Math.max(mx[c], v); }));
    assert.deepEqual(r.pAcc.min, mn);
    assert.deepEqual(r.pAcc.max, mx);

    const img = r.gltf.images![0], iv = r.gltf.bufferViews[img.bufferView!];
    assert.deepEqual(r.bin.subarray(iv.byteOffset, iv.byteOffset! + iv.byteLength), image, "texture bytes untouched");
    assert.ok((r.gltf.materials as { pbrMetallicRoughness: { baseColorTexture: unknown } }[])[0].pbrMetallicRoughness.baseColorTexture);
    assert.equal(r.gltf.accessors[r.prim.attributes.NORMAL].count, r.positions.length);
    assert.equal(r.gltf.accessors[r.prim.attributes.TEXCOORD_0].count, r.positions.length);
    for (const v of r.gltf.bufferViews) assert.equal(v.byteOffset! % 4, 0, "views 4-byte aligned");
    assert.equal(r.gltf.buffers[0].byteLength, r.bin.length);
    assert.equal(r.gltf.accessors.length, 4, "only POSITION, NORMAL, TEXCOORD_0 and indices remain (old geometry collected)");
    assert.equal(r.gltf.bufferViews.length, 5, "4 geometry views + the embedded texture");

    const uvAcc = r.gltf.accessors[r.prim.attributes.TEXCOORD_0], uvView = r.gltf.bufferViews[uvAcc.bufferView!];
    for (let i = 0; i < r.positions.length; i++) {
        assert.ok(Math.abs(r.bin.readFloatLE(uvView.byteOffset! + i * 8) - r.positions[i][0] / 20) < 1e-6, "UVs follow their vertices");
    }

    assert.ok(cropGlb(out, { min: [10, 0, -1], max: [20, 10, 1] }).stats.trianglesAfter < stats.trianglesAfter, "chained crop works");

    assert.throws(() => cropGlb(glb, { min: [100, 100, 100], max: [101, 101, 101] }), /removes the whole model/);
    assert.throws(() => cropGlb(glb, { min: [1, 0, 0], max: [0, 1, 1] }), /min must be below max/);
    assert.throws(() => cropGlb(glb, { min: [0, 0], max: [1, 1, 1] }), /Crop box must be/);
    assert.throws(() => cropGlb(glb, { min: [NaN, 0, 0], max: [1, 1, 1] }), /Crop box must be/);
    assert.throws(() => cropGlb(Buffer.from("nope nope nope nope nope"), box), /Not a GLB/);

    // unsupported content fails loudly instead of producing a broken file
    const draco = parseGlb(glb);
    draco.gltf.extensionsUsed = ["KHR_draco_mesh_compression"];
    assert.throws(() => cropGlb(writeGlb(draco.gltf, draco.bin), box), /KHR_draco_mesh_compression/);

    fs.writeFileSync("/tmp/test_in.glb", glb);
    fs.writeFileSync("/tmp/test_out.glb", out);
    console.log(`  ok  ${stats.trianglesBefore} -> ${stats.trianglesAfter} triangles, ${glb.length} -> ${out.length} bytes`);
}

/* ---------------------------------- PLY ---------------------------------- */
section("PLY");
{
    const N = 1000;
    const header = `ply\nformat binary_little_endian 1.0\ncomment test\nelement vertex ${N}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face 5\nproperty list uchar int vertex_indices\nend_header\n`;
    const rec = 15;
    const body = Buffer.alloc(N * rec);
    for (let i = 0; i < N; i++) {
        body.writeFloatLE(i, i * rec); body.writeFloatLE(i * 2, i * rec + 4); body.writeFloatLE(-i, i * rec + 8);
        body[i * rec + 12] = i % 256; body[i * rec + 13] = 7; body[i * rec + 14] = 9;
    }
    const ply = Buffer.concat([Buffer.from(header), body, Buffer.from("junk-face-data")]);
    const { ply: out, stats } = cropPly(ply, { min: [100, 0, -500], max: [199, 1000, 0] });
    assert.equal(stats.pointsAfter, 100);
    const text = out.toString("latin1", 0, out.indexOf("end_header") + 11);
    assert.match(text, /element vertex 100/);
    assert.doesNotMatch(text, /element face|vertex_indices/);
    assert.equal(out.length, text.length + 100 * rec, "no trailing face data");
    assert.equal(out.readFloatLE(text.length), 100);
    assert.equal(out[text.length + 12], 100 % 256, "colour travelled with its point");
    assert.throws(() => cropPly(ply, { min: [1e6, 0, 0], max: [1e6 + 1, 1, 1] }), /removes every point/);
    assert.throws(() => cropPly(Buffer.from("ply\nformat binary_big_endian 1.0\nelement vertex 0\nend_header\n"), { min: [0, 0, 0], max: [1, 1, 1] }), /Unsupported PLY format/);

    const ascii = Buffer.from("ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n5 5 5\n9 9 9\n");
    const a = cropPly(ascii, { min: [4, 4, 4], max: [6, 6, 6] });
    assert.equal(a.stats.pointsAfter, 1);
    assert.match(a.ply.toString(), /element vertex 1[\s\S]*5 5 5\n$/);
    console.log("  ok  binary 1000 -> 100 points, ascii 3 -> 1");
}

/* ------------------------------ service logic ------------------------------ */
function makeWorld(extra: Partial<CropDeps> = {}) {
    const { glb } = makeGlb(20);
    const store = new Map<string, Buffer>([["https://r2/orig.glb", glb]]);
    const row: ModelRow = {
        id: "m1", user_id: "owner", r2_model_path: "https://r2/orig.glb", r2_ply_path: null,
        r2_model_original_path: null, r2_ply_original_path: null,
        edit_state: { scale: 3, crop: { minX: 0.2, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 1 } },
    };
    let n = 0;
    const calls = { getModel: 0 };
    const deps: CropDeps = {
        verifyUser: async (t) => {
            if (t === "owner-token") return { id: "owner" };
            if (t === "other-token") return { id: "other" };
            throw new Error("bad");
        },
        getModel: async (id) => { calls.getModel++; return id === "m1" ? { ...row } : null; },
        updateModel: async (_id, patch: ModelPatch) => { Object.assign(row, patch); },
        read: async (p) => store.get(p) as Buffer,
        write: async ({ buffer, nameHint }) => { const u = `https://r2/${++n}-${nameHint}`; store.set(u, buffer); return u; },
        remove: async (p) => { store.delete(p); },
        ...extra,
    };
    return { deps, row, store, calls };
}
const BOX = { min: [10, 0, -1], max: [30, 20, 1] };
const status = (e: unknown) => (e as HttpError).status;

const run = async () => {
    section("service");
    {
        const { deps, row, store, calls } = makeWorld();

        await assert.rejects(cropModel({ token: "other-token", modelId: "m1", model: BOX }, deps), (e) => status(e) === 403);
        await assert.rejects(cropModel({ token: "junk", modelId: "m1", model: BOX }, deps), (e) => status(e) === 401);
        await assert.rejects(cropModel({ token: "owner-token", modelId: "nope", model: BOX }, deps), (e) => status(e) === 404);
        await assert.rejects(cropModel({ token: "owner-token", modelId: 42, model: BOX }, deps), (e) => status(e) === 400);
        await assert.rejects(cropModel({ token: "owner-token", modelId: "m1", model: "garbage" }, deps), (e) => status(e) === 400);
        await assert.rejects(cropModel({ token: "owner-token", modelId: "m1", model: { min: [900, 900, 900], max: [901, 901, 901] } }, deps), (e) => status(e) === 422);
        assert.equal(row.r2_model_path, "https://r2/orig.glb", "failed crops change nothing");
        assert.equal(store.size, 1, "failed crops write nothing");

        calls.getModel = 0;
        const r1 = await cropModel({ token: "owner-token", modelId: "m1", model: BOX }, deps);
        assert.equal(calls.getModel, 2, "row is re-read inside the lock");
        assert.equal(row.r2_model_path, r1.modelUrl);
        assert.equal(row.r2_model_original_path, "https://r2/orig.glb");
        assert.deepEqual((row.edit_state as { crop: unknown }).crop, { minX: 0, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 1 }, "crop reset after baking");
        assert.equal((row.edit_state as { scale: number }).scale, 3, "other edits preserved");

        const first = row.r2_model_path;
        await cropModel({ token: "owner-token", modelId: "m1", model: { min: [10, 0, -1], max: [20, 10, 1] } }, deps);
        assert.equal(row.r2_model_original_path, "https://r2/orig.glb", "original is still the first one");
        assert.ok(!store.has(first), "intermediate crop was cleaned up");
        assert.ok(store.has("https://r2/orig.glb"), "original is kept");

        await assert.rejects(restoreOriginal({ token: "other-token", modelId: "m1" }, deps), (e) => status(e) === 403);
        const r2 = await restoreOriginal({ token: "owner-token", modelId: "m1" }, deps);
        assert.equal(row.r2_model_path, "https://r2/orig.glb");
        assert.equal(row.r2_model_original_path, null);
        assert.equal(r2.modelUrl, "https://r2/orig.glb");
        assert.equal(store.size, 1, "only the original remains after restore");
        await assert.rejects(restoreOriginal({ token: "owner-token", modelId: "m1" }, deps), (e) => status(e) === 409);
        console.log("  ok  auth, validation, failure safety, original kept, chained crops, restore");
    }
    {
        // two crops at once on the same model: exactly one wins, the other is told to retry
        const slow = makeWorld();
        const base = slow.deps.read;
        slow.deps.read = async (p) => { await new Promise((r) => setTimeout(r, 40)); return base(p); };
        const results = await Promise.allSettled([
            cropModel({ token: "owner-token", modelId: "m1", model: BOX }, slow.deps),
            cropModel({ token: "owner-token", modelId: "m1", model: BOX }, slow.deps),
        ]);
        const ok = results.filter((r) => r.status === "fulfilled").length;
        const busy = results.filter((r) => r.status === "rejected" && status(r.reason) === 409).length;
        assert.deepEqual([ok, busy], [1, 1]);
        // ...and the lock is released afterwards
        await cropModel({ token: "owner-token", modelId: "m1", model: BOX }, slow.deps);
        console.log("  ok  concurrent crops: one wins, one gets 409, lock released");
    }
    {
        const small = makeWorld({ maxBytes: 100 });
        await assert.rejects(cropModel({ token: "owner-token", modelId: "m1", model: BOX }, small.deps), (e) => status(e) === 413);
        console.log("  ok  oversized files are refused (413)");
    }

    section("route handlers");
    {
        const { deps } = makeWorld();
        const handlers = createCropHandlers(deps);
        const call = async (h: (q: RequestLike, s: ResponseLike) => Promise<void>, token: string | undefined, body: unknown) => {
            let code = 200;
            let json: unknown;
            const res: ResponseLike = { status(c) { code = c; return res; }, json(b) { json = b; return undefined; } };
            await h({ headers: token ? { authorization: `Bearer ${token}` } : {}, body }, res);
            return { code, json: json as Record<string, unknown> };
        };

        assert.equal((await call(handlers.crop, undefined, { modelId: "m1", model: BOX })).code, 401);
        assert.equal((await call(handlers.crop, "other-token", { modelId: "m1", model: BOX })).code, 403);
        assert.equal((await call(handlers.crop, "owner-token", undefined)).code, 400);
        const ok = await call(handlers.crop, "owner-token", { modelId: "m1", model: BOX });
        assert.equal(ok.code, 200);
        assert.ok(typeof ok.json.modelUrl === "string");
        assert.equal((await call(handlers.restore, "owner-token", { modelId: "m1" })).code, 200);

        // unexpected failures: 500 with a generic message, details never reach the browser
        const broken = makeWorld({ updateModel: async () => { throw new Error("secret db password in here"); } });
        const origError = console.error;
        console.error = () => {};
        const boom = await call(createCropHandlers(broken.deps).crop, "owner-token", { modelId: "m1", model: BOX });
        console.error = origError;
        assert.equal(boom.code, 500);
        assert.doesNotMatch(String(boom.json.error), /secret/);
        console.log("  ok  status codes: 401, 403, 400, 200, and a generic 500");
    }
    console.log("\nall tests passed");
};

run().catch((e) => { console.error(e); process.exit(1); });