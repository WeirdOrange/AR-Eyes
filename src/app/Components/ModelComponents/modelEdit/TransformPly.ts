import { Buffer } from "buffer";
import { parseHeader, TYPE_SIZE } from "./cropPly.js";
import { parseTransform } from "./types.js";

export function transformPly(input: Buffer, transformInput: unknown): { ply: Buffer } {
    const B = parseTransform(transformInput);
    const { format, elements, bodyStart } = parseHeader(input);
    if (format !== "binary_little_endian" && format !== "ascii") {
        throw new Error(`Unsupported PLY format "${format}" (need binary_little_endian or ascii).`);
    }
    const vertex = elements[0];
    if (!vertex || vertex.name !== "vertex") throw new Error("Expected the vertex element first.");
    if (vertex.props.some((p) => p.list)) throw new Error("List properties on vertices are not supported.");

    const names = vertex.props.map((p) => p.name);
    const [ix, iy, iz] = ["x", "y", "z"].map((k) => names.indexOf(k));
    if (ix < 0 || iy < 0 || iz < 0) throw new Error("PLY vertices have no x/y/z.");
    const [nx, ny, nz] = ["nx", "ny", "nz"].map((k) => names.indexOf(k));
    const hasNormals = nx >= 0 && ny >= 0 && nz >= 0;

    // Cofactor matrix of the 3x3 part = det * inverse-transpose: the right way to move a normal (then renormalised)
    const a00 = B[0], a01 = B[4], a02 = B[8], a10 = B[1], a11 = B[5], a12 = B[9], a20 = B[2], a21 = B[6], a22 = B[10];
    const K = [
        a11 * a22 - a12 * a21, -(a10 * a22 - a12 * a20), a10 * a21 - a11 * a20,
        -(a01 * a22 - a02 * a21), a00 * a22 - a02 * a20, -(a00 * a21 - a01 * a20),
        a01 * a12 - a02 * a11, -(a00 * a12 - a02 * a10), a00 * a11 - a01 * a10,
    ];
    const point = (x: number, y: number, z: number): [number, number, number] => [
        B[0] * x + B[4] * y + B[8] * z + B[12],
        B[1] * x + B[5] * y + B[9] * z + B[13],
        B[2] * x + B[6] * y + B[10] * z + B[14],
    ];
    const normal = (x: number, y: number, z: number): [number, number, number] => {
        const r: [number, number, number] = [K[0] * x + K[1] * y + K[2] * z, K[3] * x + K[4] * y + K[5] * z, K[6] * x + K[7] * y + K[8] * z];
        const l = Math.hypot(r[0], r[1], r[2]) || 1;
        return [r[0] / l, r[1] / l, r[2] / l];
    };

    if (format === "binary_little_endian") {
        const offsets: number[] = [];
        let rec = 0;
        for (const p of vertex.props) {
            const size = TYPE_SIZE[p.type];
            if (!size) throw new Error(`Unknown PLY type "${p.type}".`);
            offsets.push(rec);
            rec += size;
        }
        const floating = (i: number) => ["float", "float32", "double", "float64"].includes(vertex.props[i].type);
        if (![ix, iy, iz].every(floating)) throw new Error("x/y/z must be float or double.");
        if (hasNormals && ![nx, ny, nz].every(floating)) throw new Error("Normals must be float or double.");
        if (bodyStart + vertex.count * rec > input.length) throw new Error("PLY file is truncated.");

        const out = Buffer.from(input); // everything else is copied as is
        const get = (base: number, i: number) => (TYPE_SIZE[vertex.props[i].type] === 8 ? out.readDoubleLE(base + offsets[i]) : out.readFloatLE(base + offsets[i]));
        const put = (base: number, i: number, v: number) => {
            if (TYPE_SIZE[vertex.props[i].type] === 8) out.writeDoubleLE(v, base + offsets[i]);
            else out.writeFloatLE(v, base + offsets[i]);
        };
        for (let v = 0; v < vertex.count; v++) {
            const base = bodyStart + v * rec;
            const p = point(get(base, ix), get(base, iy), get(base, iz));
            put(base, ix, p[0]); put(base, iy, p[1]); put(base, iz, p[2]);
            if (hasNormals) {
                const n = normal(get(base, nx), get(base, ny), get(base, nz));
                put(base, nx, n[0]); put(base, ny, n[1]); put(base, nz, n[2]);
            }
        }
        return { ply: out };
    }

    const lines = input.toString("latin1", bodyStart).split(/\r?\n/);
    const fmt = (v: number) => Number(v.toPrecision(9)).toString();
    for (let r = 0; r < vertex.count && r < lines.length; r++) {
        const f = lines[r].trim().split(/\s+/);
        const p = point(parseFloat(f[ix]), parseFloat(f[iy]), parseFloat(f[iz]));
        f[ix] = fmt(p[0]); f[iy] = fmt(p[1]); f[iz] = fmt(p[2]);
        if (hasNormals) {
            const n = normal(parseFloat(f[nx]), parseFloat(f[ny]), parseFloat(f[nz]));
            f[nx] = fmt(n[0]); f[ny] = fmt(n[1]); f[nz] = fmt(n[2]);
        }
        lines[r] = f.join(" ");
    }
    return { ply: Buffer.concat([input.subarray(0, bodyStart), Buffer.from(lines.join("\n"), "latin1")]) };
}