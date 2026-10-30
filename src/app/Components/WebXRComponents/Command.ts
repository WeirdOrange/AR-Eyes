/* eslint-disable @typescript-eslint/no-explicit-any */
import { 
    Mesh,
    MeshBuilder, 
    Quaternion,
    Scene,
    TransformNode,
    Vector3 
} from "@babylonjs/core";
import { SceneManager } from "./SceneManager";
import { useEditorStore } from "./SceneStore";
import { applyHiddenState, applyLockState, applyName, getMeta, tagObject } from "./SceneObject";
import { populateWall, type WallOptions } from "../FloorPlanner/WallBuilder";
import { applyPrimitiveColor, getPrimitiveColor } from "./ObjectColor";
import { useFloorPlanStore } from "../FloorPlanner/FloorPlanStore";

export interface InputCommand {
    // UNDO AND EXECUTE ACTIONS THROUGH COMMANDS
    execute(manager:SceneManager): void;
    undo(manager:SceneManager): void;
}

function findObject(manager: SceneManager, id: string): TransformNode | null {
    const node = manager.scene.getNodeById(id);
    return node instanceof TransformNode ? node : null;
}

function deselectIfSelected(id: string): boolean {
    const editor = useEditorStore.getState();
    if (editor.selectedMeshId !== id) return false;
    editor.setSelectedMeshId(null);
    return true;
}

// Command for Removing existing Mesh Object
export class RemoveMeshObjCommand implements InputCommand {
    protected meshId: string;
    private wasSelected: boolean = false;
    // public name: string;

    constructor (meshId: string){
        this.meshId = meshId;
        // this.name = `Removed ${this.meshId}`;
    }

    execute(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (node) {
            node.setEnabled(false);
            if (useEditorStore.getState().selectedMeshId === this.meshId) {
                this.wasSelected = true;
                useEditorStore.getState().setSelectedMeshId(null);
            }
        }
    }
    
    undo(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (node) {
            node.setEnabled(true);
            if (this.wasSelected) useEditorStore.getState().setSelectedMeshId(this.meshId);
        }
    }
}

const FACTORIES: Record<string, (name: string, options: any, scene: Scene) => Mesh> = {
    "box": (n, o, s) => MeshBuilder.CreateBox(n, o, s),
    "sphere": (n, o, s) => MeshBuilder.CreateSphere(n, o, s),
    "capsule": (n, o, s) => MeshBuilder.CreateCapsule(n, o, s),
    "cylinder": (n, o, s) => MeshBuilder.CreateCylinder(n, o, s),
    "disc": (n, o, s) => MeshBuilder.CreateDisc(n, o, s),
    "dashed lines": (n, o, s) => MeshBuilder.CreateDashedLines(n, o, s),
}

export function createPrimitive(scene: Scene, name: string, type: string, options: any): Mesh | null {
    const factory = FACTORIES[type];
    if (!factory) {
        console.warn("createPrimitive: unknown mesh type", type);
        return null;
    }
    return factory(name, options, scene);
}

// Command for Adding new Mesh Object
export class AddMeshObjCommand implements InputCommand {
    private meshId: string;
    private type: string;
    private spawnPosition: Vector3;
    private options: any;
    private createdBy: string | undefined;
    private displayName: string | undefined;

    constructor(meshId: string, type: string, spawnPosition: Vector3, options: any, createdBy?: string | null, displayName?: string) {
        this.meshId = meshId;
        this.type = type;
        this.spawnPosition = spawnPosition.clone();
        this.options = options;
        this.createdBy = createdBy ?? undefined;
        this.displayName = displayName;
    }

    execute(manager: SceneManager): void {
        const existing = findObject(manager, this.meshId);if (existing) {
            existing.setEnabled(true);
            return;
        }
 
        const mesh = createPrimitive(manager.scene, this.meshId, this.type, this.options);
        if (!mesh) return;
        mesh.position.copyFrom(this.spawnPosition);
        mesh.computeWorldMatrix(true);
 
        tagObject(mesh, {
            kind: "primitive",
            name: this.displayName ?? this.type,
            shape: this.type,
            shapeOptions: { ...this.options },
            createdBy: this.createdBy,
        });
    }
 
    undo(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
 
        node.setEnabled(false);
        deselectIfSelected(this.meshId);
    }
}

export class MoveMeshCommand implements InputCommand {
    private meshId: string;
    private previousPosition: Vector3;
    private newPosition: Vector3;

    constructor(meshId: string, previousPosition: Vector3, newPosition: Vector3) {
        this.meshId = meshId;
        this.previousPosition = previousPosition.clone();
        this.newPosition = newPosition.clone();
    }

    private apply(manager: SceneManager, position: Vector3): void {
        const node = findObject(manager, this.meshId);
        if (!node) {
            console.warn("MoveMeshCommand: object not found", this.meshId);
            return;
        }
        node.position.copyFrom(position);
        node.computeWorldMatrix(true);
    }

    execute(manager: SceneManager): void { this.apply(manager, this.newPosition); }
    undo(manager: SceneManager): void { this.apply(manager, this.previousPosition); }
}

export class RotateMeshCommand implements InputCommand {
    private meshId: string;
    private prevAngle: Quaternion;
    private newAngle: Quaternion;

    constructor (meshId:string, prevAngle:Quaternion, newAngle:Quaternion) {
        this.meshId = meshId;
        this.prevAngle = prevAngle.clone();
        this.newAngle = newAngle.clone();
    }

    private apply(manager: SceneManager, angle: Quaternion): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
        if (!node.rotationQuaternion) {
            node.rotationQuaternion = Quaternion.FromEulerVector(node.rotation);
        }
        node.rotationQuaternion.copyFrom(angle);
    }
 
    execute(manager: SceneManager): void { this.apply(manager, this.newAngle); }
    undo(manager: SceneManager): void { this.apply(manager, this.prevAngle); }
}

export class ResizeMeshCommand implements InputCommand {
    private meshId: string;
    private prevScale: Vector3;
    private newScale: Vector3;
    
    constructor(meshId: string, prevScale: Vector3, newScale: Vector3) {
        this.meshId = meshId;
        this.prevScale = prevScale.clone();
        this.newScale = newScale.clone();
    }
 
    private apply(manager: SceneManager, scale: Vector3): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
        node.scaling.copyFrom(scale);
        node.computeWorldMatrix(true);
    }
 
    execute(manager: SceneManager): void { this.apply(manager, this.newScale); }
    undo(manager: SceneManager): void { this.apply(manager, this.prevScale); }
}

export class LockMeshCommand implements InputCommand {
    private meshId: string;
    private locked: boolean;
    private previous: boolean | null = null;

    constructor(meshId: string, locked: boolean) {
        this.meshId = meshId;
        this.locked = locked;
    }

    execute(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
        this.previous = getMeta(node)?.locked ?? false;
        applyLockState(node, this.locked);
    }

    undo(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
        applyLockState(node, this.previous ?? !this.locked);
    }
}

export class ChangeColorCommand implements InputCommand {
    private meshId: string;
    private color: string;
    private previous: string | null | undefined; // undefined until first execute

    constructor(meshId: string, color: string) {
        this.meshId = meshId;
        this.color = color;
    }

    execute(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
        if (this.previous === undefined) this.previous = getPrimitiveColor(node);
        applyPrimitiveColor(node, this.color);
    }

    undo(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (node) applyPrimitiveColor(node, this.previous ?? null);
    }
}
export class AddExistingObjectCommand implements InputCommand {
    private ids: string[];
   
    constructor(ids: string | string[]) {
        this.ids = Array.isArray(ids) ? [...ids] : [ids];
    }

    execute(manager: SceneManager): void {
        for (const id of this.ids) findObject(manager, id)?.setEnabled(true);
    }

    undo(manager: SceneManager): void {
        for (const id of this.ids) {
            const node = findObject(manager, id);
            if (!node) continue;
            node.setEnabled(false);
            deselectIfSelected(id);
        }
    }
}

export class RenameObjectCommand implements InputCommand {
    private meshId: string;
    private name: string;
    private previous: string | null = null;

    constructor(meshId: string, name: string) {
        this.meshId = meshId;
        this.name = name;
    }
    execute(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (!node) return;
        this.previous = getMeta(node)?.name ?? null;
        applyName(node, this.name);
    }
    undo(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (node && this.previous !== null) applyName(node, this.previous);
    }
}

export class HideObjectCommand implements InputCommand {
    private meshId: string;
    private hidden: boolean;

    constructor(meshId: string, hidden: boolean) {
        this.meshId = meshId;
        this.hidden = hidden;
    }
    execute(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (node) applyHiddenState(node, this.hidden);
    }
    undo(manager: SceneManager): void {
        const node = findObject(manager, this.meshId);
        if (node) applyHiddenState(node, !this.hidden);
    }
}

export class UpdateWallCommand implements InputCommand {
    private wallId: string;
    private previous: WallOptions;
    private next: WallOptions;
 
    constructor(wallId: string, previous: WallOptions, next: WallOptions) {
        this.wallId = wallId;
        this.previous = { ...previous, openings: previous.openings.map((o) => ({ ...o })) };
        this.next = { ...next, openings: next.openings.map((o) => ({ ...o })) };
    }
 
    private apply(manager: SceneManager, options: WallOptions): void {
        const root = findObject(manager, this.wallId);
        if (!root) return;
 
        // dispose() without "dispose materials": wall materials are shared between walls.
        for (const child of root.getChildren().slice()) child.dispose();
        populateWall(root, options);
 
        const meta = getMeta(root);
        if (meta) meta.shapeOptions = { ...options, openings: options.openings.map((o) => ({ ...o })) };
    }
 
    execute(manager: SceneManager): void { this.apply(manager, this.next); }
    undo(manager: SceneManager): void { this.apply(manager, this.previous); }
}

export class RebuildFloorPlanCommand implements InputCommand {
    private oldIds: string[];
    private newIds: string[];
    private oldSignature: string | null;
    private newSignature: string;
    private hidden: string[] = []; // only the old objects this command actually hid

    constructor(oldIds: string[], newIds: string[], oldSignature: string | null, newSignature: string) {
        this.oldIds = [...oldIds];
        this.newIds = [...newIds];
        this.oldSignature = oldSignature;
        this.newSignature = newSignature;
    }

    execute(manager: SceneManager): void {
        this.hidden = [];
        for (const id of this.oldIds) {
            const node = findObject(manager, id);
            if (!node || !node.isEnabled()) continue; // already deleted in 3D: leave it deleted
            node.setEnabled(false);
            this.hidden.push(id);
            deselectIfSelected(id);
        }
        for (const id of this.newIds) findObject(manager, id)?.setEnabled(true);
        useFloorPlanStore.getState().setBuilt(this.newIds, this.newSignature);
    }

    undo(manager: SceneManager): void {
        for (const id of this.newIds) {
            const node = findObject(manager, id);
            if (!node) continue;
            node.setEnabled(false);
            deselectIfSelected(id);
        }
        for (const id of this.hidden) findObject(manager, id)?.setEnabled(true);
        useFloorPlanStore.getState().setBuilt(this.oldIds, this.oldSignature);
    }
}