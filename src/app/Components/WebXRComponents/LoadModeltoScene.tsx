import { ImportMeshAsync, TransformNode } from "@babylonjs/core";
import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";
import { randomUUID } from "crypto";

export async function loadModelToScene(
    { manager }: SceneComponentProp,
    modelUrl: string,
    onProgress: (progress: number) => void
) {
    if (!manager) return;
    try {
        await ImportMeshAsync(
            modelUrl,
            manager.scene, 
            {onProgress: (evt) => {
                if (evt.lengthComputable) {
                    const progress = (evt.loaded / evt.total) * 100;
                    onProgress(progress);
                } else {
                    onProgress(0);
                }
            }}
        ).then((result) => {
            const masterAnchor = new TransformNode(`{model_${result.meshes[0].name}_${randomUUID()}}`, manager.scene);

            result.meshes.forEach((mesh) => {
                if (!mesh.parent) {
                    mesh.parent = masterAnchor;
                }
            });
            
            console.log("Model loaded:", masterAnchor);
            })
            .catch(console.error);

    } catch (error) {
        console.error("Error loading model:", error);
        throw error;
    }
}