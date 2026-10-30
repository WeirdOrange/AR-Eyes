import { supabase } from "../../../api/Supabase";
import { generateThumbnail } from "./generateThumbnail";

const MAX_MODEL_BYTES = 100 * 1024 * 1024;

export interface UploadOptions {
    name?: string;
    description?: string;
    visibility?: "private" | "whitelist" | "public";
    onProgress?: (fraction: number) => void;
}

export interface UploadedModel {
    id: string;
    r2_model_path: string;
    r2_thumbnail_path: string | null;
}

async function assertValidGlb(file: File): Promise<void> {
    if (!/\.glb$/i.test(file.name)) throw new Error("Only .glb files are supported.");
    if (file.size === 0) throw new Error("This file is empty.");
    if (file.size > MAX_MODEL_BYTES) {
        throw new Error(`This file is too large (limit ${Math.round(MAX_MODEL_BYTES / 1024 / 1024)} MB).`);
    }
    // Every GLB starts with the ASCII magic "glTF". Cheap check that it really is one.
    const magic = new TextDecoder().decode(await file.slice(0, 4).arrayBuffer());
    if (magic !== "glTF") throw new Error("This file isn't a valid GLB.");
}

function putWithProgress(url: string, body: Blob, contentType: string, onProgress?: (fraction: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url);
        xhr.setRequestHeader("Content-Type", contentType);
        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress?.(e.loaded / e.total);
        };
        xhr.onload = () =>
            xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (HTTP ${xhr.status}).`));
        xhr.onerror = () => reject(new Error("Network error during upload (check the bucket's CORS settings)."));
        xhr.send(body);
    });
}

export const uploadModel = async (file: File, opts: UploadOptions = {}): Promise<UploadedModel> => {
    await assertValidGlb(file);
 
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("You must be signed in to upload models.");

   let thumbnail: Blob | null = null;
    try {
        thumbnail = await generateThumbnail(file);
    } catch (error) {
        console.warn("Could not generate a thumbnail; uploading without one:", error);
    }
 
    const res = await fetch("/api/uploadModel", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ fileName: file.name, fileSize: file.size, withThumbnail: !!thumbnail }),
    });
    if (!res.ok) throw new Error(`Couldn't start the upload (HTTP ${res.status}).`);
 
    const { uploadUrl, r2path, thumbnailUploadUrl, r2ThumbnailPath } = await res.json();
    if (!uploadUrl || !r2path) throw new Error("The server didn't return an upload URL.");
 
    await putWithProgress(uploadUrl, file, "model/gltf-binary", opts.onProgress);
 
    let storedThumbnailPath: string | null = null;
    if (thumbnail && thumbnailUploadUrl && r2ThumbnailPath) {
        try {
            await putWithProgress(thumbnailUploadUrl, thumbnail, "image/jpeg");
            storedThumbnailPath = r2ThumbnailPath;
        } catch (error) {
            console.warn("Thumbnail upload failed; the model will show without a preview:", error);
        }
    }

    const { data, error } = await supabase
        .from("models")
        .insert({
            user_id: session.user.id,
            name: opts.name?.trim() || file.name.replace(/\.glb$/i, ""),
            description: opts.description?.trim() || null,
            r2_model_path: r2path,
            r2_thumbnail_path: storedThumbnailPath,
            file_size_bytes: file.size,
            ...(opts.visibility ? { visibility: opts.visibility } : {}),
        })
        .select("id, r2_model_path, r2_thumbnail_path")
        .single();

    if (error) throw new Error(`The file was uploaded but couldn't be saved to your library: ${error.message}`);
 
    return data as UploadedModel;
}