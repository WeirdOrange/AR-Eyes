import { Scene, Tools } from "@babylonjs/core";
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { SceneManager } from "../app/Components/WebXRComponents/SceneManager"
import { serializeSceneData } from "../app/Components/WebXRComponents/SerializeScene"
import { supabase } from "./Supabase";
import { s3 } from "./r2Connection";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;
const R2_BUCKET_NAME = import.meta.env.VITE_R2_BUCKET_NAME;

export const saveSceneToDatabase = async (
    sceneId: string,
    userId: string,
    manager: SceneManager,
    defaultName: string = "Untitled Scene",
    defaultDesc: string = "",
    visibility: string = 'public',
    accessToken?: string
) => {
    try {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
        
        console.log("Started saving to database")
        const sceneData = serializeSceneData(manager);
        const payload: Record<string, any> = {
            user_id: userId,
            scene_data: sceneData,
            description: defaultDesc,
            name: defaultName,
            visibility: visibility,
            modified_at: new Date().toISOString()
        };
        
        // const url = `${SUPABASE_URL}/rest/v1/scenes?id=eq.${sceneId}&user_id=eq.${userId}`;
    
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Prefer": "return=minimal"
        };
    
        if (accessToken) {
            headers["Authorization"] = `Bearer ${accessToken}`;
        }

        // const url = `${SUPABASE_URL}/rest/v1/scenes`;
        
        if (sceneId) {
            payload.id = sceneId;
            headers["Prefer"] = "resolution=merge-duplicates, return=minimal";
        }

        console.log("Saving to supabase")
        const { data: savedScene, error: dbError } = await supabase.from("scenes")
            .upsert(payload, {onConflict: "id"})
            .select()
            .single();

        console.log("Finished request: ", savedScene)
        if (dbError) {
            console.error("Database upsert failed: ", dbError);
            return null;
        }

        const activeSceneId = savedScene.id;
        
        const base64DataUrl = await Tools.CreateScreenshotUsingRenderTargetAsync(
            manager.engine, manager.camera,
            {width: 1920, height: 1080}, "image/jpeg",
            1, false, undefined, false, false, true, 0.6
            // sample, antialiasing, fileName, renderSprites, enableStencilBuffer, useLayerMask, JPEG Quality
        );
        
        const response = await fetch(base64DataUrl);
        // const imageBlob = await response.blob();
        const arrayBuffer = await response.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);

        const fileKey = `s${activeSceneId}/screenshot.jpg`;
        
        console.log("Uploading Screenshot to r2: ")
        console.log("Response: ", response)
        console.log("arrayBuffer: ", arrayBuffer)
        console.log("uint8Array: ", uint8Array)

        console.log("R2 Bucket: ", R2_BUCKET_NAME)
        console.log("R2 Connection: ", s3)

        await s3.send(new PutObjectCommand({
                Bucket: R2_BUCKET_NAME,
                Key: fileKey,
                Body: uint8Array,
                ContentType: 'image/jpeg',
                ContentLength: uint8Array.length
            }));
        console.log("Finished request: ", savedScene)

        const screenshotUrl = `${import.meta.env.VITE_R2_PUBLIC_URL}/${fileKey}?t=${Date.now()}`;
        payload.screenshot_url = screenshotUrl;
    
        const { data, error } = await supabase.from('scenes')
                .upsert(payload)

        if (error) console.error("Exit save failed:", error);

        return data;

    } catch (error) {
        console.error("Failed to save scene: ", error);
        return null;
    }
}

export const saveSceneOnExit = (
    sceneId: string,
    userId: string,
    manager: SceneManager,
    accessToken?: string
) => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !sceneId) return;

    const sceneData = serializeSceneData(manager);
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