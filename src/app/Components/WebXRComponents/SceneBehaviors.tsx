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

export class SceneBuilderInput {
    private _scene: Scene;
    private _observer: any;
    private _selectedMesh: AbstractMesh | null = null;

    constructor (scene: Scene) {
        this._scene = scene;
    }

    public attachControl(): void {
        this._observer = this._scene.onPointerObservable.add((PointerInfo) => {
            // Handler for Each Actions Observed
            switch (PointerInfo.type) {
                case PointerEventTypes.POINTERDOWN:
                    this._handlePointerDown(PointerInfo);
                    break;
                case PointerEventTypes.POINTERMOVE:
                    this._handlePointerMove(PointerInfo);
                    break;
                case PointerEventTypes.POINTERUP:
                    this._handlePointerUp(PointerInfo);
                    break;
            }
        });
    }

    public detachControl(): void {
        if (this._observer) {
            this._scene.onPointerObservable.remove(this._observer);
        }
    }

    private _selectMesh(mesh: AbstractMesh): void {
        this._clearSelection();
        this._selectedMesh = mesh;

        this._selectedMesh.renderOutline = true;
        this._selectedMesh.outlineColor = outlineColor;
        this._selectedMesh.outlineWidth = 0.05;
    }

    private _clearSelection(): void {
        if (this._selectedMesh) {
            this._selectedMesh.renderOutline = false;
            this._selectedMesh = null;
        }
    }

    private _handlePointerDown(pointerInfo: PointerInfo): void {
        const event = pointerInfo.event as PointerEvent;

        if (event.button !== 0) return; // Reject everything that are not Left-Clicks

        const pickInfo = pointerInfo.pickInfo; // Fetch 3D data of where cursor is pointing
        
        if (pickInfo && pickInfo.hit && pickInfo.pickedMesh) { // Check if internal raycast hits a mesh
            const mesh = pickInfo.pickedMesh;
            if (mesh.name === "ground") {
                this._clearSelection();
                return;
            }
            this._selectMesh(mesh);
        } else {
            this._clearSelection()
        }
    }

    private _handlePointerUp(pointerInfo: PointerInfo): void {
        // Handle Drop Logics
    }

    private _handlePointerMove(pointerInfo: PointerInfo): void {
        // Handle Move Logics
    }
}