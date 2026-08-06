import { ActionManager, Color3, ExecuteCodeAction, Mesh, PointerDragBehavior, Vector3 } from "@babylonjs/core";
import ShowObjectProperty from "../ObjectProperty.tsx"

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
            onSelect(object); // Call React on updated state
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
