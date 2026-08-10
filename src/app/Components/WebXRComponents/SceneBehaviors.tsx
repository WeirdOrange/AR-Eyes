import { ActionManager, 
    Color3, 
    ExecuteCodeAction, 
    Mesh, 
    PointerDragBehavior, 
    Vector3,
    Scene,
    PointerEventTypes,
    PointerInfo,
    AbstractMesh
 } from "@babylonjs/core";
import ShowObjectProperty from "./ObjectProperty.tsx"

const outlineColor = new Color3(223, 225, 225); // Red outline color
const outlineWidth = 0.05;

// Outline effect functions
export const applyOutlineEffect = (object: Mesh) => {
    object.renderOutline = true;
    object.outlineColor = outlineColor;
    object.outlineWidth = outlineWidth;
}

export const clearOutlineEffect = (object: Mesh) => {
    if (object && object.material) {
        object.renderOutline = false;
        object.material.alpha = 1;
    }
}

// Click behavior for meshes
export const behaviorClick = (object: Mesh, onSelect: (mesh: Mesh) => void) => {
    object.actionManager = new ActionManager(object.getScene());
    object.actionManager.registerAction(
        new ExecuteCodeAction(ActionManager.OnPickTrigger, function () {
            // assigned a one time effect on click, can be changed to toggle if needed
            // console.log("Mesh clicked:", object.name);
            applyOutlineEffect(object);
            onSelect(object);
        })
    );
};

export const behaviorDrag = (object: Mesh) => {
const pointerDragBehavior = new PointerDragBehavior({ dragPlaneNormal: new Vector3(0, 1, 0) });
pointerDragBehavior.useObjectOrientationForDragging = false;
pointerDragBehavior.updateDragPlane = false;
pointerDragBehavior.validateDrag = (newPosition) => {
    const oldAbsolutePosition = object.getAbsolutePosition().clone();
    object.setAbsolutePosition(newPosition);
    object.computeWorldMatrix(true);
    const scene = object.getScene();
    const stopDrag = (scene.meshes || []).some(stopper => {
    if (stopper === object || stopper.name === 'ground1') return false; // Skip self and ground
    // console.log(`Checking intersection between ${object.name} and ${stopper.name}`);
    return (object.intersectsMesh(stopper, true))
    });

    object.setAbsolutePosition(oldAbsolutePosition);
    object.computeWorldMatrix(true);

    if (stopDrag) {
    object.outlineColor = new Color3(1, 0, 0); // RED = Blocked
    } else {
    object.outlineColor = outlineColor; // Default outline color
    }

    return !stopDrag;
}
object.addBehavior(pointerDragBehavior);

pointerDragBehavior.onDragStartObservable.add(() => {
    // console.log("Drag started on:", object.name);
    applyOutlineEffect(object);
});
pointerDragBehavior.onDragEndObservable.add(() => {
    // console.log("Drag ended on:", object.name);
    clearOutlineEffect(object);
});
}

export const behaviorDoubleClick = (object: Mesh) => {
    object.actionManager = new ActionManager(object.getScene());
    object.actionManager.registerAction(
        new ExecuteCodeAction(ActionManager.OnDoublePickTrigger, function () {
        console.log("Mesh double-clicked:", object.name);
        // TODO: Open properties panel for the object
        })
    );
};

export function delay (time: number) {
    return new Promise(resolve => setTimeout(resolve,time));
}

export class SceneBuilderInput {
    private _scene: Scene;
    private _observer: any;
    public _selectedMesh: AbstractMesh | null = null;

    // Drag State Usage
    private _holdTimer: number = 0;
    private isDragging: boolean = false;
    private _pendingMesh: AbstractMesh | null = null;
    private readonly HOLD_DELAY_MS = 500;

    constructor (scene: Scene) {
        this._scene = scene;
    }

    public attachControl(): void {
        this._observer = this._scene.onPointerObservable.add((PointerInfo) => {
            // Handler for Each Actions Observed
            switch (PointerInfo.type) {
                case PointerEventTypes.POINTERDOWN:
                    this._handlePointerSelect(PointerInfo);
                    // TODO: Set Move / Drag Mesh
                    break;
                case PointerEventTypes.POINTERUP:
                    this._handlePointerUp(PointerInfo);
                    break;
                case PointerEventTypes.POINTERPICK:
                    // TODO: Show Quick Tabs
                    // TODO: Show Properties Tab
                    break;
                case PointerEventTypes.POINTERTAP:
                    this._handlePointerSelect(PointerInfo);
                    // TODO: Select Mesh
                    break;
                case PointerEventTypes.POINTERDOUBLETAP:
                    // TODO: Show Utilities / Additional Tabs (Comeback after MVP)
                    break;
                case PointerEventTypes.POINTERWHEEL:
                    // TODO: If Selected Mesh, Resize Item, Rotate Axis, etc
                    // TODO: Probably not needed
                    break;
            }
        });
    }

    public detachControl(): void {
        if (this._observer) {
            this._scene.onPointerObservable.remove(this._observer);
        }
    }

    private _selectMesh(mesh: AbstractMesh) {
        this._clearSelection();
        this._selectedMesh = mesh;

        this._selectedMesh.renderOutline = true;
        this._selectedMesh.outlineColor = outlineColor;
        this._selectedMesh.outlineWidth = 0.05;

        return mesh;
    }

    private _clearSelection(): void {
        if (this._selectedMesh) {
            this._selectedMesh.renderOutline = false;
            this._selectedMesh = null;
        }
    }

    private _handlePointerSelect(pointerInfo: PointerInfo): void {
        const event = pointerInfo.event as PointerEvent;

        if (event.button !== 0) return; // Reject everything that are not Left-Clicks

        const pickInfo = pointerInfo.pickInfo; // Fetch 3D data of where cursor is pointing
        
        if (pickInfo && pickInfo.hit && pickInfo.pickedMesh) { // Check if internal raycast hits a mesh
            const mesh = pickInfo.pickedMesh;
            if (mesh.name === "ground") {
                this._clearSelection();
                return;
            }
            this._pendingMesh = mesh;
            this.isDragging = false;
            this._holdTimer = window.setTimeout(() => {
                this.isDragging = true;
                this._handlePointerDrag(pointerInfo);
            }, this.HOLD_DELAY_MS)
            
            this._selectMesh(mesh);
        } else {
            this._clearSelection()
        }
    }

    private _handlePointerUp(pointerInfo: PointerInfo): void {
        // Handle Drop Logics
        if (this._holdTimer !== null) {
            window.clearTimeout(this._holdTimer);
            this._holdTimer = 0;
        }

        if (this.isDragging == true) {
            // this._pendingMesh.position.y -= 0.5;
        }

        this.isDragging = false;
        this._pendingMesh = null;
        console.log("Is Dragging: ",this.isDragging, " Selected Mesh: ", this._selectedMesh)
    }

    private _handlePointerDrag(pointerInfo: PointerInfo): void {
        // Handle Move Logics
        console.log("Is Dragging: ",this.isDragging, " Selected Mesh: ", this._selectedMesh)

        if (this.isDragging && this._pendingMesh) {
            const pickInfo = this._scene.pick(
                this._scene.pointerX,
                this._scene.pointerY,
                (mesh) => mesh.name === "ground"
            )
            
            if (pickInfo.hit && pickInfo.pickedPoint) {
                this._pendingMesh.position.y += 0.5;
                this._pendingMesh.position.x = pickInfo.pickedPoint.x;
                this._pendingMesh.position.z = pickInfo.pickedPoint.z;
            }
        } else return;
    }
}