import { AbstractMesh, ArcRotateCamera, Matrix, type TransformNode, Vector3 } from "@babylonjs/core";

export interface NodeBounds {
    min: Vector3;
    max: Vector3;
}

export function getNodeBounds(root: TransformNode, relativeTo?: TransformNode): NodeBounds | null {
    root.computeWorldMatrix(true);
    const meshes = root.getDescendants(false).filter((n) : n is AbstractMesh => n instanceof AbstractMesh);
    if (root instanceof AbstractMesh) meshes.push(root);

    const inverse: Matrix | null = relativeTo ? relativeTo.computeWorldMatrix(true).clone().invert() : null;

    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);
    let found = false;

    for (const mesh of meshes) {
        if (mesh.metadata?.ignoreBounds) continue;
        if (mesh.getTotalVertices() === 0) continue; // e.g. the empty "__root__" node of a glTF
        
        mesh.computeWorldMatrix(true);
        const box = mesh.getBoundingInfo().boundingBox;

        if (inverse) {
            for (const corner of box.vectorsWorld) {
                const p = Vector3.TransformCoordinates(corner, inverse);
                min.minimizeInPlace(p);
                max.maximizeInPlace(p);
            }
        } else {
            min.minimizeInPlace(box.minimumWorld);
            max.maximizeInPlace(box.maximumWorld);
        }
        found = true;
    }
    return found ? { min, max } : null;
}

export function frameNode(camera: ArcRotateCamera, root: TransformNode, padding = 1.15): boolean {
    const bounds = getNodeBounds(root);
    if (!bounds) return false;
 
    const center = Vector3.Center(bounds.min, bounds.max);
    const radius = Math.max(Vector3.Distance(bounds.min, bounds.max) / 2, 1e-4);

    camera.setTarget(center);
    camera.radius = (radius / Math.sin(camera.fov / 2)) * padding;
 
    camera.lowerRadiusLimit = radius * 0.2;
    camera.upperRadiusLimit = radius * 20;
    camera.minZ = Math.max(radius / 100, 1e-3);
    camera.maxZ = radius * 50;
    camera.wheelPrecision = 1000 / radius;
    camera.panningSensibility = 1000 / radius;
    return true;
}