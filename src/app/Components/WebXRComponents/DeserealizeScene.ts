/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    Color3,
    MeshBuilder,
    Quaternion,
    StandardMaterial,
    type TransformNode,
} from "@babylonjs/core";
import type { SceneManager } from "./SceneManager";
import { createPrimitive } from "./Command";
import { importModel, resolveModelUrl } from "./LoadModeltoScene";
import { getMeta, listSceneObjects, tagObject, type ObjectKind } from "./SceneObject";
import { useViewPointStore, type Viewpoint } from "./SceneStore";
import { buildWall, readWallOptions } from "../FloorPlanner/WallBuilder";
import { applyPrimitiveColor, getPrimitiveColor } from "./ObjectColor";
import { readFloorPlan, useFloorPlanStore, type SavedFloorPlan } from "../FloorPlanner/FloorPlanStore";

interface Vec3 {x: number, y: number, z: number};
interface Quat extends Vec3 {w: number};

export interface SerializedObject {
    id: string;
    name: string;
    kind: ObjectKind;
    shape?: string;
    shapeOptions?: Record<string, unknown>;
    libraryKey?: string;
    modelId?: string;
    position: Vec3;
    rotation: Quat;
    scaling: Vec3;
    color?: string;
    locked: boolean;
    createdBy?: string;
    createdAt?: string;
}

export interface SerializedScene {
    version: 2;
    objects: SerializedObject[];
    viewpoints?: Viewpoint[];
    startViewpointId?: string | null;
    floorPlan?: SavedFloorPlan;
}

export const SerializeSceneData = (manager: SceneManager) => {
    const objects: SerializedObject[] = [];
    console.log("All Scene Objects: ", listSceneObjects(manager.scene));

    for (const node of listSceneObjects(manager.scene)) {
        const meta = getMeta(node);
        if (!meta) continue;

        const restorable = meta.kind === "library" ? !!meta.libraryKey : !!meta.shape;
        if (!restorable) {
            console.warn("Seriralize Scene Data: Skipping object that has no rebuild recipe: ", node.id);
            continue;
        }

        const q = node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation);
        objects.push({
            id: node.id,
            name: meta.name,
            kind: meta.kind,
            shape: meta.shape,
            shapeOptions: meta.shapeOptions,
            libraryKey: meta.libraryKey,
            modelId: meta.modelId,
            position: { x: node.position.x, y: node.position.y, z: node.position.z },
            rotation: { x: q.x, y: q.y, z: q.z, w: q.w },
            scaling: { x: node.scaling.x, y: node.scaling.y, z: node.scaling.z },
            color: meta.kind === "primitive" ? getPrimitiveColor(node) ?? undefined : undefined,
            locked: meta.locked,
            createdBy: meta.createdBy,
            createdAt: meta.createdAt,
        });
    }

    const { viewpoints, startId } = useViewPointStore.getState();
    const fp = useFloorPlanStore.getState();
    const floorPlan = fp.plan.walls.length + fp.plan.zones.length > 0 || fp.builtIds.length > 0
        ? { plan: fp.plan, defaultHeight: fp.defaultHeight, builtIds: fp.builtIds, builtSignature: fp.builtSignature }
        : undefined;
    return { version: 2, objects, viewpoints, startViewpointId: startId, floorPlan };
}

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isVec = (v: any) => !!v && isNum(v.x) && isNum(v.y) && isNum(v.z);
const isViewpoint = (v: any): v is Viewpoint =>
    typeof v?.id === "string" && typeof v?.name === "string" && isVec(v.position) && isVec(v.rotation);

function loadViewpoints(sceneData: any): void {
    const list: Viewpoint[] = Array.isArray(sceneData.viewpoints) ? sceneData.viewpoints.filter(isViewpoint) : [];
    const start = list.some((v) => v.id === sceneData.startViewpointId) ? sceneData.startViewpointId : null;
    useViewPointStore.getState().setAll(list, start);
}

function loadFloorPlan(sceneData: any): void {
    const saved = readFloorPlan(sceneData.floorPlan);
    if (saved) useFloorPlanStore.getState().load(saved);
}

function applyTransform(node: TransformNode, o: {position: Vec3; rotation: any; scaling: Vec3}): void {
    node.position.set(o.position.x, o.position.y, o.position.z);

    if (o.rotation?.w !== undefined) {
        node.rotationQuaternion = new Quaternion(o.rotation.x, o.rotation.y, o.rotation.z, o.rotation.w);
    } else if (o.rotation) {
        node.rotation.set(o.rotation.x, o.rotation.y, o.rotation.z);
    }

    node.scaling.set(o.scaling.x, o.scaling.y, o.scaling.z);
}

async function restoreObject(manager: SceneManager, o: SerializedObject): Promise<void> {
    const scene = manager.scene;
    let node: TransformNode | null = null;

    if (o.kind === "library" && o.libraryKey) {
        try {
            node = await importModel(scene, resolveModelUrl(o.libraryKey), {
                id: o.id,
                displayName: o.name,
                modelId: o.modelId,
                createdBy: o.createdBy,
                placeOnFloor: false,
            });
        } catch (error) {
            console.error("Could not load model ", o.libraryKey, error);
            const placeholder = MeshBuilder.CreateBox(o.id, {size: 1}, scene);
            const mat = new StandardMaterial(`${o.id}_missing`, scene);
            mat.wireframe = true;
            mat.emissiveColor = new Color3(1, 0.3, 0.3);
            mat.disableLighting = true;

            placeholder.material = mat;
            node = placeholder;
        }
    } else if (o.shape === "wall") {
        node = buildWall(scene, o.id, readWallOptions(o.shapeOptions));
    } else if (o.shape) {
        node = createPrimitive(scene, o.id, o.shape, o.shapeOptions ?? {});
    }

    if (!node) return;

    applyTransform(node, o);
    tagObject(node, {
        kind: o.kind,
        name: o.name,
        shape: o.shape,
        shapeOptions: o.shapeOptions,
        libraryKey: o.libraryKey,
        modelId: o.modelId,
        locked: !!o.locked,
        createdBy: o.createdBy,
        createdAt: o.createdAt,
    })
    if (o.kind === "primitive" && o.color && /^#[0-9a-f]{6}$/i.test(o.color)) {
        applyPrimitiveColor(node, o.color);
    }
}

function restoreLegacy(manager: SceneManager, sceneData: any): void {
    sceneData.meshes.forEach((meshData: any) => {
        let newMesh;
        let shape: string;
        let shapeOptions: Record<string, unknown>;

        const width = meshData.baseSize?.x || 1;
        const height = meshData.baseSize?.y || 1;
        const depth = meshData.baseSize?.z || 1;
        const lowerName = String(meshData.name ?? "").toLowerCase();

        if (lowerName.includes("sphere")) {
            shape = "sphere";
            shapeOptions = {diameter: width};
            newMesh = MeshBuilder.CreateSphere(meshData.name, shapeOptions, manager.scene);
        } else if (lowerName.includes("cylinder")) {
            shape = "cylinder";
            shapeOptions = { height, diameter: width };
            newMesh = MeshBuilder.CreateCylinder(meshData.name, shapeOptions, manager.scene);
        } else {
            shape = "box";
            shapeOptions = { width, height, depth };
            newMesh = MeshBuilder.CreateBox(meshData.name, shapeOptions, manager.scene);
        }

        newMesh.id = meshData.id;
        newMesh.name = meshData.name;
        applyTransform(newMesh, meshData);
        tagObject(newMesh, {kind: "primitive", name: meshData.name, shape, shapeOptions});
    })
}

export const deserializeSceneData = async (manager: SceneManager, sceneData: any): Promise<void> => {
    if (!sceneData) {
        console.warn("No valid scene data found to deserialize.");
        return;
    }

    loadViewpoints(sceneData);

    if (Array.isArray(sceneData.objects)) {
        await Promise.all(
            sceneData.objects.map((o: SerializedObject) => 
                restoreObject(manager, o)
                .catch((error) => console.error("Failed to restore object", o?.id, error)))
        );
        return;
    }

    if (Array.isArray(sceneData.meshes)) {
        restoreLegacy(manager, sceneData);
        return;
    }

    console.warn("No valid scene data found to deserialize.");
}