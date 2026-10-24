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

export type ModelPatch = Partial<Pick<ModelRecord, "name" | "description" | "visibility" | "edit_state" | "r2_thumbnail_path">>;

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

// ---------- thumbnail ---------- 

const keyOf = (url: string): string | null => {
    try {
        return new URL(url).pathname.substring(1);
    } catch {
        return null;
    }
};

/** Uploads through the same /api/uploadModel function as the model files (it checks the session and returns the public URL). */
async function uploadThumbnail(blob: Blob): Promise<string> {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("You must be signed in.");

    const res = await fetch(`/api/uploadModel?fileName=${encodeURIComponent("thumbnail.jpg")}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: blob,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) throw new Error(json?.error || `Couldn't upload the thumbnail (HTTP ${res.status}).`);
    return json.url as string;
}

/** Uploads a new thumbnail, points the row at it, then (best effort) removes the previous image from R2. */
export async function setThumbnail(id: string, blob: Blob, previousUrl: string | null): Promise<ModelRecord> {
    const url = await uploadThumbnail(blob);
    const updated = await updateModel(id, { r2_thumbnail_path: url });

    const oldKey = previousUrl && previousUrl !== url ? keyOf(previousUrl) : null;
    if (oldKey) {
        fetch("/api/deleteR2Files", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ keys: [oldKey] }),
        }).catch(() => {}); // a leftover old thumbnail is harmless; the new one is already live
    }
    return updated;
}