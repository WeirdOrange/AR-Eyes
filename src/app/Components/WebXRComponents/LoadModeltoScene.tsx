import { ImportMeshAsync } from "@babylonjs/core";
import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";

export async function loadModelToScene(
    { manager }: SceneComponentProp,
    modelUrl: string,
    onProgress: (progress: number) => void
) {
    if (!manager) return;
    try {
        const result = await ImportMeshAsync(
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
        );

        const mesh = result.meshes[0];
        return mesh;
    } catch (error) {
        console.error("Error loading model:", error);
        throw error;
    }
}