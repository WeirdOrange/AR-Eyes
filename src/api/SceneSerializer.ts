import { SceneManager } from "../app/Components/WebXRComponents/SceneManager"
import { SerializeSceneData } from "../app/Components/WebXRComponents/DeserealizeScene"
import { supabase } from "./Supabase";

export const saveSceneSerializer = async (
    userId: string, 
    manager: SceneManager,
    sceneId: string | null = null,
    defaultName: string = "Untitled Scene"
) => {
    try {
        const sceneData = SerializeSceneData(manager);
        const payload: any = {
            user_id: userId,
            scene_data: sceneData,
            modified_at: new Date().toISOString()
        };

        let request;

        if (sceneId) {
            payload.id = sceneId;
            request = supabase.from('scenes').upsert(payload, { onConflict: 'id' });
        } else {
            payload.name = defaultName; 
            request = supabase.from('scenes').insert(payload);
        }

        const { data, error } = await request.select().single();

        if (error) {
            console.error("Supabase Save Error:", error.message);
            throw error;
        }

        return data;
    } catch (error) {
        console.error("Failed to save scene:", error);
        return null;
    }
};