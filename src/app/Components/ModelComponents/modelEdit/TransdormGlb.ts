import { composeTRS, mul, parseGlb, sceneRoots, writeGlb } from "./cropGlb.js";
import { parseTransform } from "./types.js";
 
export function transformGlb(input: Buffer, transformInput: unknown): { glb: Buffer } {
    const matrix = Float64Array.from(parseTransform(transformInput));
    const { gltf, bin } = parseGlb(input);
 
    // A node that is animated must keep separate translation/rotation/scale, which we'd be replacing with a matrix.
    if (gltf.animations?.length) throw new Error("Animated models can't be rotated or scaled this way.");
 
    const nodes = gltf.nodes ?? [];
    const roots = sceneRoots(gltf);
    if (roots.length === 0) throw new Error("The model has no scene to transform.");
 
    for (const i of roots) {
        const node = nodes[i];
        node.matrix = Array.from(mul(matrix, composeTRS(node)));
        delete node.translation;
        delete node.rotation;
        delete node.scale;
    }
    return { glb: writeGlb(gltf, bin) };
}