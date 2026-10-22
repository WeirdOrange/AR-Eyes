import { supabase } from "../../../api/Supabase";
import type { ModelEditState } from "./ModelSceneManager";

export type Visibility = "private" | "whitelist" | "public";

export interface ModelRecord {
    id: string;
    user_id: string;
    name: string;
    description: string | null;
    r2_model_path: string;
    r2_thumbnail_path: string | null;
    r2_ply_path: string | null;
    visibility: Visibility;
    edit_state: ModelEditState | null;
}

export type ModelPatch = Partial<Pick<ModelRecord, "name" | "description" | "visibility" | "edit_state">>;

export async function fetchModel(id: string): Promise<ModelRecord> {
    const { data, error } = await supabase.from("models").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    // RLS hides private models from other people, so "missing" and "not yours" look the same on purpose.
    if (!data) throw new Error("This model doesn't exist, or it isn't shared with you.");
    return data as ModelRecord;
}

export async function updateModel(id: string, patch: ModelPatch): Promise<ModelRecord> {
    const { data, error } = await supabase
        .from("models")
        .update({ ...patch, modified_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .maybeSingle();

    if (error) throw new Error(error.message);
    // An update that RLS blocks affects zero rows and returns no error, so check for that explicitly.
    if (!data) throw new Error("You don't have permission to change this model.");
    return data as ModelRecord;
}

export async function getCurrentUserId(): Promise<string | null> {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
}

export async function fetchSharedModel(id: string): Promise<ModelRecord> {
    const { data, error } = await supabase.rpc("get_shared_model", { p_id: id }).single();
    if (error) throw error;
    return data as ModelRecord;
}