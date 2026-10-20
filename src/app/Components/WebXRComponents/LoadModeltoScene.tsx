import { ImportMeshAsync, Scene, TransformNode } from "@babylonjs/core";
import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";
import { v4 as uuidv4 } from 'uuid';
import { getWorldBounds, registerImportedModel } from "./SceneObject";
import { useEditorStore, UseHistoryStore } from "./SceneStore";
import { AddExistingObjectCommand } from "./Command";

const R2_BASE = import.meta.env.VITE_R2_PUBLIC_URL as string | undefined;

export function toLibraryKey(url: string): string {
    if (R2_BASE && url.startsWith(`${R2_BASE}/`)) return url.slice(R2_BASE.length + 1);
    return url;
}

export function resolveModelUrl(key: string): string {
    if (/^https?:\/\//i.test(key) || !R2_BASE) return key;
    return `${R2_BASE}/${key}`;
} 

export function modelDisplayName(key: string): string {
    const file = key.split("/").pop() ?? key;
    const base = file.replace(/\.(glb|gltf|obj)$/i, "");
    const rest = base.split(/_(.+)/)[1] ?? base;
    return rest.replace(/[-_]+/g, " ").trim() || "Model";
}

export interface ImportOptions {
    id?: string;
    displayName?: string;
    modelId?: string;
    createdBy?: string | null;
    placeOnFloor?: boolean;
    onProgress?: (progress: number) => void;
}

export async function importModel(
    scene: Scene,
    modelUrl: string,
    opts: ImportOptions = {}
): Promise<TransformNode> {
    const result = await ImportMeshAsync(modelUrl, scene, {
        onprogress: (evt) => {
            opts.onProgress?.(evt.lengthComputable ? (evt.loaded / evt.total) * 100 : 0);
        },
    });

    if (scene.isDisposed) throw new Error("Scene was closed while the model was loading");

    const anchor = new TransformNode(`model_${uuidv4()}`, scene);
    for (const mesh of result.meshes) {
        if (!mesh.parent) mesh.parent = anchor;
    }
    for (const node of result.transformNodes) {
        if (!node.parent) node.parent = anchor;
    }

    const key = toLibraryKey(modelUrl);
    registerImportedModel(anchor, {
        id: opts.id,
        name: opts.displayName ?? modelDisplayName(key),
        libraryKey: key,
        modelId: opts.modelId,
        createdBy: opts.createdBy,
    });

    if (opts.placeOnFloor !== false) {
        const bounds = getWorldBounds(anchor);
        if (bounds) anchor.position.y -= bounds.min.y;
    }
    return anchor;
}

export async function loadModelToScene(
    { manager }: SceneComponentProp,
    modelUrl: string,
    onProgress: (progress: number) => void,
    opts: { createdBy?: string | null; modelId?: string; displayName?: string } = {}
): Promise<TransformNode | undefined> {
    if (!manager || manager.mode !== "edit") return;

    try {
        const spawn = manager.getSpawnPoint();
        const anchor = await importModel(manager.scene, modelUrl, {
            createdBy: opts.createdBy,
            modelId: opts.modelId,
            displayName: opts.displayName,
            onProgress,
        })

        anchor.position.x = spawn.x;
        anchor.position.y += spawn.y;
        anchor.position.z = spawn.z;

        UseHistoryStore.getState().executeCommand(new AddExistingObjectCommand(anchor.id), manager);
        useEditorStore.getState().setSelectedMeshId(anchor.id);

        return anchor;

        // await ImportMeshAsync(
        //     modelUrl,
        //     manager.scene, 
        //     {onProgress: (evt) => {
        //         if (evt.lengthComputable) {
        //             const progress = (evt.loaded / evt.total) * 100;
        //             onProgress(progress);
        //         } else {
        //             onProgress(0);
        //         }
        //     }}
        // ).then((result) => {
        //     const masterAnchor = new TransformNode(`{model_${result.meshes[0].name}_${uuidv4()}}`, manager.scene);

        //     result.meshes.forEach((mesh) => {
        //         if (!mesh.parent) {
        //             mesh.parent = masterAnchor;
        //         }
        //     });
            
        //     console.log("Model loaded:", masterAnchor);
        //     })
            // .catch(console.error);

    } catch (error) {
        console.error("Error loading model:", error);
        throw error;
    }
}