import { Buffer } from "buffer";
import { parseBox } from "./types.js";
 
export const TYPE_SIZE: Record<string, number> = {
    char: 1, int8: 1, uchar: 1, uint8: 1,
    short: 2, int16: 2, ushort: 2, uint16: 2,
    int: 4, int32: 4, uint: 4, uint32: 4,
    float: 4, float32: 4, double: 8, float64: 8,
};
 
export interface PlyProp {
    list: boolean;
    name: string;
    type: string;
}
export interface PlyElement {
    name: string;
    count: number;
    props: PlyProp[];
}
 
export interface PlyStats {
    pointsBefore: number;
    pointsAfter: number;
}
 
export function parseHeader(buf: Buffer): { format: string | null; elements: PlyElement[]; headerLines: string[]; bodyStart: number } {
    const marker = buf.indexOf("end_header");
    if (marker < 0) throw new Error("Not a PLY file (no end_header).");
    const end = buf.indexOf("\n", marker);
    if (end < 0) throw new Error("Malformed PLY header.");
 
    const lines = buf.toString("latin1", 0, marker).split(/\r?\n/);
    if (lines[0].trim() !== "ply") throw new Error("Not a PLY file.");
 
    let format: string | null = null;
    const elements: PlyElement[] = [];
    const headerLines: string[] = [];
    for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        const parts = line.split(/\s+/);
        if (parts[0] === "format") format = parts[1] ?? null;
        if (parts[0] === "element") {
            elements.push({ name: parts[1], count: parseInt(parts[2], 10), props: [] });
        } else if (parts[0] === "property") {
            const el = elements[elements.length - 1];
            if (!el) throw new Error("Property before element in PLY header.");
            if (parts[1] === "list") el.props.push({ list: true, name: parts[parts.length - 1], type: "list" });
            else el.props.push({ list: false, name: parts[2], type: parts[1] });
        }
        headerLines.push(line);
    }
    return { format, elements, headerLines, bodyStart: end + 1 };
}
 
export function cropPly(input: Buffer, boxInput: unknown): { ply: Buffer; stats: PlyStats } {
    const box = parseBox(boxInput);
    const { format, elements, headerLines, bodyStart } = parseHeader(input);
    if (format !== "binary_little_endian" && format !== "ascii") {
        throw new Error(`Unsupported PLY format "${format}" (need binary_little_endian or ascii).`);
    }
 
    const vertex = elements[0];
    if (!vertex || vertex.name !== "vertex") throw new Error("Expected the vertex element first.");
    if (vertex.props.some((p) => p.list)) throw new Error("List properties on vertices are not supported.");
 
    const names = vertex.props.map((p) => p.name);
    const [ix, iy, iz] = ["x", "y", "z"].map((k) => names.indexOf(k));
    if (ix < 0 || iy < 0 || iz < 0) throw new Error("PLY vertices have no x/y/z.");
 
    const inside = (x: number, y: number, z: number): boolean =>
        x >= box.min[0] && x <= box.max[0] && y >= box.min[1] && y <= box.max[1] && z >= box.min[2] && z <= box.max[2];
 
    let body: Buffer;
    let kept = 0;
 
    if (format === "binary_little_endian") {
        const offsets: number[] = [];
        let rec = 0;
        for (const p of vertex.props) {
            const size = TYPE_SIZE[p.type];
            if (!size) throw new Error(`Unknown PLY type "${p.type}".`);
            offsets.push(rec);
            rec += size;
        }
        for (const i of [ix, iy, iz]) {
            if (!["float", "float32", "double", "float64"].includes(vertex.props[i].type)) throw new Error("x/y/z must be float or double.");
        }
        if (bodyStart + vertex.count * rec > input.length) throw new Error("PLY file is truncated.");
 
        const read = (base: number, i: number): number => {
            const o = base + offsets[i];
            return TYPE_SIZE[vertex.props[i].type] === 8 ? input.readDoubleLE(o) : input.readFloatLE(o);
        };
 
        const out = Buffer.alloc(vertex.count * rec);
        for (let v = 0; v < vertex.count; v++) {
            const base = bodyStart + v * rec;
            if (inside(read(base, ix), read(base, iy), read(base, iz))) {
                input.copy(out, kept * rec, base, base + rec);
                kept++;
            }
        }
        body = out.subarray(0, kept * rec);
    } else {
        const rows = input.toString("latin1", bodyStart).split(/\r?\n/).slice(0, vertex.count);
        const keep: string[] = [];
        for (const row of rows) {
            const f = row.trim().split(/\s+/);
            if (inside(parseFloat(f[ix]), parseFloat(f[iy]), parseFloat(f[iz]))) keep.push(row.trim());
        }
        kept = keep.length;
        body = Buffer.from(keep.join("\n") + (keep.length ? "\n" : ""), "latin1");
    }
 
    if (kept === 0) throw new Error("The crop box removes every point. Make it larger.");
 
    // Header: update the vertex count, drop later elements (faces, ...) and their properties
    const header: string[] = [];
    let skipping = false;
    for (const line of headerLines) {
        const p = line.split(/\s+/);
        if (p[0] === "element") {
            skipping = p[1] !== "vertex";
            if (skipping) continue;
            header.push(`element vertex ${kept}`);
            continue;
        }
        if (skipping && p[0] === "property") continue;
        header.push(line);
    }
    if (header[header.length - 1] !== "end_header") header.push("end_header");
 
    return {
        ply: Buffer.concat([Buffer.from(header.join("\n") + "\n", "latin1"), body]),
        stats: { pointsBefore: vertex.count, pointsAfter: kept },
    };
}