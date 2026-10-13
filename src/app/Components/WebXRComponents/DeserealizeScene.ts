import { MeshBuilder, Quaternion, Vector3 } from "@babylonjs/core";
import type { SceneManager } from "./SceneManager";

export const deserializeSceneData = (manager: SceneManager, sceneData: any) => {
    if (!sceneData || !sceneData.meshes) {
        console.warn("No valid scene data found to deserialize.");
        return;
    }

    sceneData.meshes.forEach((meshData: any) => {
        let newMesh;

        const width = meshData.baseSize?.x || 1;
        const height = meshData.baseSize?.y || 1;
        const depth = meshData.baseSize?.z || 1;

        if (meshData.name.toLowerCase().includes("sphere")) {
            newMesh = MeshBuilder.CreateSphere(meshData.name, {diameter: width}, manager.scene);
        } else if (meshData.name.toLowerCase().includes("cylinder")) {
            newMesh = MeshBuilder.CreateCylinder(meshData.name, {height: height, diameter: width}, manager.scene);
        } else {
            newMesh = MeshBuilder.CreateBox(meshData.name, {
                width: width,
                height: height,
                depth: depth
            }, manager.scene);
        }

        // TODO: Add hidden id to imported mesh

        newMesh.id = meshData.id;
        newMesh.name = meshData.name;

        newMesh.position = new Vector3(
            meshData.position.x,
            meshData.position.y,
            meshData.position.z
        );

        if (meshData.rotation.w !== undefined) {
            newMesh.rotationQuaternion = new Quaternion(
                meshData.rotation.x,
                meshData.rotation.y,
                meshData.rotation.z,
                meshData.rotation.w
            );
        } else {
            newMesh.rotation = new Vector3(
                meshData.rotation.x,
                meshData.rotation.y,
                meshData.rotation.z
            );
        }

        newMesh.scaling = new Vector3(
            meshData.scaling.x,
            meshData.scaling.y,
            meshData.scaling.z
        )
    });
}