import {
    AbstractMesh,
    Color3, Vector3,
    TransformNode,
    type Node, type Scene,
} from "@babylonjs/core";
import { v4 as uuidv4 } from "uuid";

export type SceneMode = "edit" | "view";
export type ObjectKind = "primitive" | "library" | "structure";

export interface ObjectMeta {
    objectId: string;
    name: string;
    kind: ObjectKind;
    shape?: string;
    shapeOptions?: Record<string, unknown>;
    libraryKey?: string;
    modelId?: string;
    locked: boolean;
    createdBy?: string;
    createdAt: string;
}

const KEY = "sceneObject";

export function getMeta(node: Node | null | undefined): ObjectMeta | undefined {
    return node?.metadata?.[KEY] as ObjectMeta | undefined;
}

export function tagObject(
    node: Node,
    init: Partial<Omit<ObjectMeta, "objectId">> & { kind: ObjectKind }
): ObjectMeta {
    const meta: ObjectMeta = {
        name: node.name,
        locked: false,
        createdAt: new Date().toISOString(),
        ...init,
        objectId: node.id,
    };
    node.metadata = { ...(node.metadata ?? {}), [KEY]: meta };
    return meta;
}

export function registerImportedModel(
    root: TransformNode,
    init: { id?: string; name: string; libraryKey: string; modelId?: string; createdBy?: string | null }
): ObjectMeta {
    root.id = init.id ?? uuidv4();
    return tagObject(root, {
        kind: "library",
        name: init.name,
        libraryKey: init.libraryKey,
        modelId: init.modelId,
        createdBy: init.createdBy ?? undefined,
    });
}

export function markSystem(node: Node): void {
    node.metadata = { ...(node.metadata ?? {}), system: true };
}
 
export function isSystem(node: Node | null | undefined): boolean {
    return !!node?.metadata?.system;
}

export function resolveSceneObject(node: Node | null | undefined): TransformNode | null {
    let cur: Node | null | undefined = node;
    while (cur) {
        if (cur instanceof TransformNode && getMeta(cur)) return cur;
        cur = cur.parent;
    }
    return null;
}

export function ensureSceneObject (node: Node | null | undefined): TransformNode | null {
    if (!node || isSystem(node)) return null;

    const tagged = resolveSceneObject(node);
    if (tagged) return tagged;

    if (!(node instanceof TransformNode)) return null;
    let top: TransformNode = node;
    while (top.parent instanceof TransformNode) top = top.parent;
    if (isSystem(top)) return null;

    tagObject(top, {kind: "primitive"});
    return top;
}

export function canEdit(mode: SceneMode, node: Node | null | undefined): boolean {
    if (mode !== "edit" || !node) return false;
    if (isSystem(node)) return false;
    return !getMeta(node)?.locked;
}

export function applyLockState(node: TransformNode, locked: boolean): void {
    const meta = getMeta(node);
    if (meta) meta.locked = locked;
}

export function applyHiddenState(node: TransformNode, hidden: boolean): void {
    const meta = getMeta(node);
    if (meta) meta.hidden = hidden;
    for (const m of collectMeshes(node)) m.isVisible = !hidden;
}

export function applyName(node: TransformNode, name: string): void {
    const meta = getMeta(node);
    if (meta) meta.name = name;
}

export function listSceneObjects(scene: Scene): TransformNode[] {
    return scene.getNodes().filter((n): n is TransformNode => n instanceof TransformNode && !!getMeta(n) && n.isEnabled());
}

export function collectMeshes(node: TransformNode): AbstractMesh[] {
    const meshes: AbstractMesh[] = node instanceof AbstractMesh ? [node] : [];
    for (const d of node.getDescendants(false)) {
        if (d instanceof AbstractMesh) meshes.push(d);
    }
    return meshes;
}

export function getWorldBounds(node: TransformNode): {min: Vector3; max: Vector3} | null {
    node.computeWorldMatrix(true);
    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);
    let found = false;

    for (const m of collectMeshes(node)) {
        if (m.getTotalVertices() === 0) continue;
        m.computeWorldMatrix(true);
        const box = m.getBoundingInfo().boundingBox;
        min.minimizeInPlace(box.minimumWorld);
        max.maximizeInPlace(box.maximumWorld);
        found = true;
    }
    return found ? {min, max} : null;
}

export function getObjectSize(node: TransformNode): Vector3 {
    node.computeWorldMatrix(true);
    const toLocal = node.getWorldMatrix().clone().invert();

    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);

    for (const m of collectMeshes(node)) {
        if (m.getTotalVertices() === 0) continue;
        m.computeWorldMatrix(true);
        const meshToNode = m.getWorldMatrix().multiply(toLocal);
        for (const corner of m.getBoundingInfo().boundingBox.vectors) {
            const p = Vector3.TransformCoordinates(corner, meshToNode);
            min.minimizeInPlace(p);
            max.maximizeInPlace(p);
        }
    }
    if (!Number.isFinite(min.x)) return Vector3.Zero();
    
    const s = node.absoluteScaling;
    return new Vector3(
        (max.x - min.x) * Math.abs(s.x),
        (max.y - min.y) * Math.abs(s.y),
        (max.z - min.z) * Math.abs(s.z)
    );
}

export function setOutline (
    node: TransformNode | null,
    on: boolean,
    color: Color3 = Color3.White(),
    width = 0.05
): void {
    if (!node) return;

    for (const m of collectMeshes(node)) {
        if (m.getTotalVertices() === 0) continue;
        m.renderOutline = on;
        if (on) {
            m.outlineColor = color;
            m.outlineWidth = width;
        }
    }
}