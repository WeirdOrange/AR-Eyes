/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase } from "../../api/Supabase";
import { generateThumbnail } from "../Components/ModelComponents/generateThumbnail";

export const MAX_MODEL_BYTES = 50 * 1024 * 1024;
const THUMBNAIL_TIMEOUT_MS = 15_000;

type UploadResponse = { success: boolean; url: string; error?: string };

/** Returns an error message, or null if the file is acceptable. */
export function validateModelFile(file: File): string | null {
    if (!/\.glb$/i.test(file.name)) return "Only .glb files are supported.";
    if (file.size > MAX_MODEL_BYTES) return "That file is over 50 MB.";
    return null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function postWithProgress(
    url: string,
    body: Blob,
    headers: Record<string, string>,
    onProgress?: (pct: number) => void
): Promise<UploadResponse> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", url);
        Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
            let json: Partial<UploadResponse> | null = null;
            try {
                json = JSON.parse(xhr.responseText);
            } catch {
                /* response wasn't JSON (e.g. an HTML error page) */
            }
            if (xhr.status >= 200 && xhr.status < 300 && json?.success && json.url) {
                resolve(json as UploadResponse);
            } else {
                reject(new Error(json?.error || `Upload failed (${xhr.status})`));
            }
        };
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.send(body);
    });
}

export async function uploadModelAssets(
    file: File,
    opts: { onProgress?: (pct: number) => void; visibility?: "public" | "private" } = {}
): Promise<Record<string, any>> {
    const report = opts.onProgress ?? (() => {});

    const problem = validateModelFile(file);
    if (problem) throw new Error(problem);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Please sign in to upload models.");
    const auth = { Authorization: `Bearer ${session.access_token}` };

    report(0);

    // The thumbnail is optional: if it hangs or throws, upload the model anyway.
    let thumbnailFile: File | null = null;
    try {
        const blob = await withTimeout(generateThumbnail(file), THUMBNAIL_TIMEOUT_MS, "Thumbnail generation");
        thumbnailFile = new File([blob], `${file.name.replace(/\.glb$/i, "")}_thumb.jpg`, { type: "image/jpeg" });
    } catch (e) {
        console.warn("[upload] thumbnail failed, continuing without it:", e);
    }
    report(5);

    const model = await postWithProgress(
        `/api/uploadModel?fileName=${encodeURIComponent(file.name)}`,
        file,
        { ...auth, "Content-Type": "model/gltf-binary" },
        (p) => report(5 + Math.round(p * 0.85))
    );

    let thumbUrl: string | null = null;
    if (thumbnailFile) {
        try {
            const thumb = await postWithProgress(
                `/api/uploadModel?fileName=${encodeURIComponent(thumbnailFile.name)}`,
                thumbnailFile,
                { ...auth, "Content-Type": "image/jpeg" }
            );
            thumbUrl = thumb.url;
        } catch (e) {
            console.warn("[upload] thumbnail upload failed, continuing without it:", e);
        }
    }
    report(95);

    const { data, error } = await supabase
        .from("models")
        .insert({
            user_id: session.user.id,
            name: file.name.replace(/\.glb$/i, ""),
            description: "",
            r2_model_path: model.url,
            r2_thumbnail_path: thumbUrl,
            file_size_bytes: file.size,
            visibility: opts.visibility ?? "public",
        })
        .select("*, public_profiles(name)")
        .single();

    if (error) throw new Error(error.message);

    report(100);
    return data;
}