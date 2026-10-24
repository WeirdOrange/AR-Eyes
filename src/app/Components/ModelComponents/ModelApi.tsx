import { supabase } from "../../../api/Supabase";
import type { FileBox, ModelEditState } from "./ModelSceneManager";

export type Visibility = "private" | "whitelist" | "public";

export interface ModelRecord {
    id: string;
    user_id: string;
    name: string;
    description: string | null;
    r2_model_path: string;
    r2_thumbnail_path: string | null;
    r2_ply_path: string | null;
    /** Set once a crop has been applied: the untouched files, kept so the crop can be undone. */
    r2_model_original_path: string | null;
    r2_ply_original_path: string | null;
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

async function callWorker(path: string, body: unknown): Promise<void> {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("You must be signed in.");

    const res = await fetch(`${import.meta.env.VITE_CLOUDCOMPARE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `The server couldn't do that (HTTP ${res.status}).`);
    }
}

export interface FileEdits {
    crop: { model: FileBox; pointCloud: FileBox | null } | null;
    /** Rotation + scale as 4x4 matrices (16 numbers) in each file's own coordinates, or null. */
    transform: { model: number[]; pointCloud: number[] | null } | null;
}

export async function applyEdits(id: string, edits: FileEdits): Promise<ModelRecord> {
    await callWorker("/apply-edits", { modelId: id, ...edits });
    return fetchModel(id);
}

export async function restoreOriginalModel(id: string): Promise<ModelRecord> {
    await callWorker("/restore-original", { modelId: id });
    return fetchModel(id);
}