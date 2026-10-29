import { Color4, Tools } from "@babylonjs/core";
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { SceneManager } from "../app/Components/WebXRComponents/SceneManager"
import { SerializeSceneData } from "../app/Components/WebXRComponents/DeserealizeScene"
import { supabase } from "./Supabase";
import { s3 } from "./r2Connection";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;
const R2_BUCKET_NAME = import.meta.env.VITE_R2_BUCKET_NAME;

async function uploadThumbnail(sceneId: string, manager: SceneManager): Promise<string> {
    const originalClearColor = manager.scene.clearColor.clone();
    manager.scene.clearColor = new Color4(0, 0, 0, 0);

    const dataUrl = await Tools.CreateScreenshotUsingRenderTargetAsync(
        manager.engine, manager.camera,
        { width: 1280, height: 720 }, "image/jpeg",
        1, false, undefined, false, false, true, 0.6
    );
    manager.scene.clearColor = originalClearColor;
    const bytes = new Uint8Array(await (await fetch(dataUrl)).arrayBuffer());
    const key = `s${sceneId}/screenshot.jpg`;

    await s3.send(new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: bytes,
        ContentType: "image/jpeg",
        ContentLength: bytes.length,
    }));
    return `${import.meta.env.VITE_R2_PUBLIC_URL}/${key}?t=${Date.now()}`;
}

export const saveSceneToDatabase = async (
    sceneId: string,
    userId: string,
    manager: SceneManager,
    defaultName: string = "Untitled Scene",
    defaultDesc: string = "",
    visibility: string = 'public',
    accessToken?: string
) => {
    const { error } = await supabase.from("scenes").upsert({
        id: sceneId,
        user_id: userId,
        scene_data: SerializeSceneData(manager),
        name: defaultName,
        description: defaultDesc,
        visibility: visibility,
        modified_at: new Date().toISOString(),
    }, { onConflict: "id" });

    if (error) throw error;

    // The thumbnail is nice-to-have: never let it fail the save.
    try {
        const thumbnail = await uploadThumbnail(sceneId, manager);
        const { error: thumbError } = await supabase
            .from("scenes")
            .update({ r2_thumbnail_path: thumbnail })
            .eq("id", sceneId);
        if (thumbError) console.warn("Thumbnail link not saved:", thumbError);
    } catch (e) {
        console.warn("Thumbnail upload failed:", e);
    }

    return { error: null };
}

export const saveSceneOnExit = (
    sceneId: string,
    userId: string,
    manager: SceneManager,
    accessToken?: string
) => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !sceneId) return;

    const sceneData = SerializeSceneData(manager);
    const payload = {
        id: sceneId,
        user_id: userId,
        scene_data: sceneData,
        modified_at: new Date().toISOString(),
    };

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${accessToken || SUPABASE_ANON_KEY}`,
        "Prefer": "resolution=merge-duplicates, return=minimal",
    };

    const url = `${SUPABASE_URL}/rest/v1/scenes?on_conflict=id`;

    fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        keepalive: true,
    }).catch((err) => console.error("Exit save failed:", err));
}