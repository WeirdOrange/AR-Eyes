export type Vec3 = [number, number, number];

/** Axis-aligned box in a file's own coordinates. */
export interface Box {
    min: Vec3;
    max: Vec3;
}

/** Validates untrusted input (it comes from an HTTP body). Throws a message that is safe to show the user. */
export function parseBox(value: unknown): Box {
    const isVec3 = (v: unknown): v is Vec3 =>
        Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number" && Number.isFinite(n));

    const b = value as { min?: unknown; max?: unknown } | null | undefined;
    if (!b || !isVec3(b.min) || !isVec3(b.max)) {
        throw new Error("Crop box must be { min: [x,y,z], max: [x,y,z] }.");
    }
    for (let i = 0; i < 3; i++) {
        if (!(b.min[i] < b.max[i])) throw new Error("Crop box min must be below max on every axis.");
    }
    return { min: b.min, max: b.max };
}

/** 16 numbers, column-major 4x4: the same layout as a glTF node `matrix`. */
export type Mat4 = number[];

/**
 * Validates a transform that came from an HTTP body. Only a rotation with a UNIFORM positive scale (plus a move)
 * is accepted: stretching, shearing or mirroring would silently break normals and triangle winding.
 */
export function parseTransform(value: unknown): Mat4 {
    if (!Array.isArray(value) || value.length !== 16 || !value.every((n) => typeof n === "number" && Number.isFinite(n))) {
        throw new Error("Transform must be 16 numbers (a column-major 4x4 matrix).");
    }
    const m = value as number[];
    if (Math.abs(m[3]) > 1e-6 || Math.abs(m[7]) > 1e-6 || Math.abs(m[11]) > 1e-6 || Math.abs(m[15] - 1) > 1e-6) {
        throw new Error("Transform must be an affine matrix.");
    }

    const col = (c: number): [number, number, number] => [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]];
    const len = (v: number[]) => Math.hypot(v[0], v[1], v[2]);
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const [c0, c1, c2] = [col(0), col(1), col(2)];

    const s = len(c0);
    if (!(s > 1e-4 && s < 1e4)) throw new Error("The scale is out of range.");
    const uniform = Math.abs(len(c1) / s - 1) < 1e-3 && Math.abs(len(c2) / s - 1) < 1e-3;
    const orthogonal = Math.abs(dot(c0, c1)) / (s * s) < 1e-3 && Math.abs(dot(c0, c2)) / (s * s) < 1e-3 && Math.abs(dot(c1, c2)) / (s * s) < 1e-3;
    if (!uniform || !orthogonal) throw new Error("Only a rotation with a uniform scale can be applied (no stretching or shearing).");

    const cross = [c1[1] * c2[2] - c1[2] * c2[1], c1[2] * c2[0] - c1[0] * c2[2], c1[0] * c2[1] - c1[1] * c2[0]];
    if (dot(c0, cross) <= 0) throw new Error("Mirroring can't be applied.");
    return m;
}
