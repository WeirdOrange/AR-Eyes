import { Tools } from "@babylonjs/core";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import type { ModelSceneManager } from "../app/Components/ModelComponents/ModelSceneManager";
import { s3 } from "./r2Connection";

const R2_BUCKET_NAME = import.meta.env.VITE_R2_BUCKET_NAME;

export async function uploadModelThumbnail(modelId: string, manager: ModelSceneManager, size = 512): Promise<string> {
    // Renders the camera's current view, including the crop clip planes
    const dataUrl = await Tools.CreateScreenshotUsingRenderTargetAsync(
        manager.engine, manager.camera,
        { width: size, height: size }, "image/jpeg",
        1, false, undefined, false, false, true, 0.8
    );
    const bytes = new Uint8Array(await (await fetch(dataUrl)).arrayBuffer());
    const key = `m${modelId}/thumbnail.jpg`; // use whatever key convention your model files already follow

    await s3.send(new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: bytes,
        ContentType: "image/jpeg",
        ContentLength: bytes.length,
    }));
    return `${import.meta.env.VITE_R2_PUBLIC_URL}/${key}?t=${Date.now()}`; // ?t= busts the cache after re-uploads
}