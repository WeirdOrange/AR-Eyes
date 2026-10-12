import type { AbstractMesh } from "@babylonjs/core";
import type { SceneManager } from "./SceneManager";

export const serializeSceneData = (manager: SceneManager) => {
    const serializedMeshes = manager.scene.meshes.filter((mesh) => 
        mesh.name !== "plane" && 
        mesh.name !== "center" &&
        mesh.name !== "marker" && 
        !mesh.name.includes("gizmo") &&
        mesh.id !== "camera"
    ).map((mesh: AbstractMesh) => {
        return {
            id: mesh.id,
            name: mesh.name,
            position: {
                x: mesh.position.x,
                y: mesh.position.y,
                z: mesh.position.z,
            },
            rotation: mesh.rotationQuaternion ? {
                x: mesh.rotationQuaternion.x,
                y: mesh.rotationQuaternion.y,
                z: mesh.rotationQuaternion.z,
                w: mesh.rotationQuaternion.w,
            } : {
                x: mesh.rotation.x,
                y: mesh.rotation.y,
                z: mesh.rotation.z,
            },
            scaling: {
                x: mesh.scaling.x,
                y: mesh.scaling.y,
                z: mesh.scaling.z,
            },
            baseSize: mesh.getBoundingInfo().boundingBox.extendSize.scale(2)
        };
    });

    return {
        meshes: serializedMeshes
    }
}