import { AbstractMesh, Color3, StandardMaterial, type TransformNode } from "@babylonjs/core";

const matName = (id: string) => `${id}_color`;

export function getPrimitiveColor(node: TransformNode): string | null {
    if (!(node instanceof AbstractMesh)) return null;
    const m = node.material;
    return m instanceof StandardMaterial && m.name === matName(node.id)
        ? m.diffuseColor.toHexString().toLowerCase()
        : null;
}

export function applyPrimitiveColor(node: TransformNode, hex: string | null): void {
    if (!(node instanceof AbstractMesh)) return;
    const name = matName(node.id);
    let mat = node.material instanceof StandardMaterial && node.material.name === name ? node.material : null;

    if (hex === null) {
        if (mat) { node.material = null; mat.dispose(); }
        return;
    }
    if (!mat) {
        mat = new StandardMaterial(name, node.getScene());
        mat.specularColor = new Color3(0.1, 0.1, 0.1);
        node.material = mat;
    }
    mat.diffuseColor = Color3.FromHexString(hex);
}