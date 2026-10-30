import { Color4, Tools } from "@babylonjs/core";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import type { ModelSceneManager } from "../app/Components/ModelComponents/ModelSceneManager";
import { s3 } from "./r2Connection";

const R2_BUCKET_NAME = import.meta.env.VITE_R2_BUCKET_NAME;

export async function uploadModelThumbnail(modelId: string, manager: ModelSceneManager, size = 512): Promise<string> {

    const prevClear = manager.scene.clearColor.clone();
    manager.scene.clearColor = new Color4(0, 0, 0, 0);
    
    let dataUrl: string;
    try {
        const w = manager.engine.getRenderWidth();
        const h = manager.engine.getRenderHeight();
        const k = 1024 / Math.max(w, h); // same shape as the current view, so no padding
        dataUrl = await Tools.CreateScreenshotUsingRenderTargetAsync(
            manager.engine, manager.camera,
            { width: Math.round(w * k), height: Math.round(h * k) },
            "image/jpeg", 4, false, undefined, false, false, true
        );
    } finally {
        manager.scene.clearColor = prevClear;
    }

    // Center-crop to a square thumbnail
    const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
    const side = Math.min(bmp.width, bmp.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d")!.drawImage(
        bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size
    );
    const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't encode thumbnail"))), "image/jpeg")
    );
    const bytes = new Uint8Array(await blob.arrayBuffer());

    const key = `m${modelId}/thumbnail.png`;
    await s3.send(new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: bytes,
        ContentType: "image/jpeg",
        ContentLength: bytes.length,
    }));

    return `${import.meta.env.VITE_R2_PUBLIC_URL}/${key}?t=${Date.now()}`;
}