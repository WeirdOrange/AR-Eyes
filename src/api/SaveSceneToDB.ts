import { SceneManager } from "../app/Components/WebXRComponents/SceneManager"
import { serializeSceneData } from "../app/Components/WebXRComponents/SerializeScene"
import { supabase } from "./Supabase";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const saveSceneToDatabase = async (
    sceneId: string,
    userId: string,
    manager: SceneManager,
    defaultName: string = "Untitled Scene",
    accessToken?: string
) => {
    try {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
        
        const sceneData = serializeSceneData(manager);
        const payload: any = {
            user_id: userId,
            scene_data: sceneData,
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

        const url = `${SUPABASE_URL}/rest/v1/scenes`;
        
        if (sceneId) {
            payload.id = sceneId;
            headers["Prefer"] = "resolution=merge-duplicates, return=minimal";
        } else {
            payload.name = defaultName;
        }
    
        fetch(url, {
            method: "POST",
            headers: headers,
            body: JSON.stringify(payload),
            keepalive: true 
        }).catch(err => console.error("Exit save failed:", err));

    } catch (error) {
        console.error("Failed to save scene: ", error);
        return null;
    }
}