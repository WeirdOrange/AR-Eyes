import { v4 as uuidv4 } from "uuid";
import type { SceneManager } from "./SceneManager";
import { AddMeshObjCommand, LockMeshCommand, RemoveMeshObjCommand } from "./Command";
import { canEdit, getMeta, listSceneObjects } from "./SceneObject";
import { useEditorStore, UseHistoryStore, useSceneStore } from "./SceneStore";
import type { SceneActionId } from "./Shortcuts";

// The actions that act on the 3D scene. (toggleFloorPlan / openSettings open UI that lives in SceneBuilder.)
export type SceneAction = Exclude<SceneActionId, "toggleFloorPlan" | "openSettings">;

export const SCENE_ACTIONS: ReadonlySet<SceneActionId> = new Set<SceneActionId>([
    "undo", "redo", "select", "move", "rotate", "scale", "lock", "delete", "addBox",
]);

export const isSceneAction = (id: SceneActionId): id is SceneAction => SCENE_ACTIONS.has(id);

export function performSceneAction(id: SceneAction, manager: SceneManager | null, userId?: string | null): void {
    if (!manager || manager.mode !== "edit") return;

    const history = UseHistoryStore.getState();
    const tools = useSceneStore.getState();
    const selectedId = useEditorStore.getState().selectedMeshId;
    const selected = selectedId ? manager.getObject(selectedId) : null;

    switch (id) {
        case "undo":
            tools.setSelectedTool("none");
            history.undo(manager);
            break;
        case "redo":
            tools.setSelectedTool("none");
            history.redo(manager);
            break;

        case "select": tools.setSelectedTool("none"); break;
        case "move": tools.setSelectedTool("position"); break;
        case "rotate": tools.setSelectedTool("rotate"); break;
        case "scale": tools.setSelectedTool("scale"); break;

        case "lock":
            if (selectedId && selected) {
                history.executeCommand(new LockMeshCommand(selectedId, !getMeta(selected)?.locked), manager);
            }
            break;

        case "delete":
            // A locked object can't be deleted (unlock it first), same as the Delete button
            if (selectedId && canEdit(manager.mode, selected)) {
                history.executeCommand(new RemoveMeshObjCommand(selectedId), manager);
            }
            break;

        case "addBox": {
            const size = 1; // 1 unit = 1 m
            const spawn = manager.getSpawnPoint(); // on the floor, in front of the camera
            spawn.y = size / 2;                    // sits ON the floor
            const count = listSceneObjects(manager.scene).length + 1;
            history.executeCommand(
                new AddMeshObjCommand(uuidv4(), "box", spawn, { size }, userId, `Box ${count}`),
                manager
            );
            break;
        }
    }
}