import { useRef, useState } from "react";
import { supabase } from "../../../api/Supabase";
import { useAuth } from "../../Auth/AuthContext";
import { generateThumbnail } from "../ModelComponents/generateThumbnail";

const MAX_BYTES = 50 * 1024 * 1024;

function putWithProgress(url: string, file: File, onProgress: (pct: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url);
        xhr.setRequestHeader("Content-Type", "model/gltf-binary");
        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () =>
            xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`));
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.send(file);
    });
}

export function ModelUpload({ onUploaded }: { onUploaded: () => void }) {
    const { user } = useAuth();
    const inputRef = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFile = async (file: File) => {
        setError(null);
        if (!user) return setError("Sign in to upload models.");
        if (!/\.glb$/i.test(file.name)) return setError("Only .glb files are supported.");
        if (file.size > MAX_BYTES) return setError("That file is over 50 MB.");

        try {
            setProgress(0);
            const { data: { session } } = await supabase.auth.getSession();

            // const res = await fetch("/api/uploadModel", {
            //     method: "POST",
            //     headers: {
            //         "Content-Type": "application/json",
            //         Authorization: `Bearer ${session?.access_token ?? ""}`,
            //     },
            //     body: JSON.stringify({ filename: file.name, size: file.size }),
            // });
            // if (!res.ok) throw new Error("Could not start the upload.");
            // const { uploadUrl, key } = await res.json();

            // await putWithProgress(uploadUrl, file, setProgress);

            // const { error: dbError } = await supabase.from("models").insert({
            //     user_id: user.id,
            //     name: file.name.replace(/\.glb$/i, "").replace(/[-_]+/g, " ").trim() || "Model",
            //     r2_model_path: key,
            //     file_size_bytes: file.size,
            //     visibility: "private",
            // });
            // if (dbError) throw dbError;

            const thumbnailBLOB = await generateThumbnail(file);
            const thumbnailFile = new File([thumbnailBLOB], `${file.name}_thumb.jpg`, {type: 'image/jpeg'});

            console.log("Uploading model and thumbnail to R2...");

            const res = await fetch(`/api/uploadModel?fileName=${encodeURIComponent(file.name)}`, {
                method: "POST",
                body: file,
                headers: { 'Content-Type': 'model/gltf' }
            });
            const uploadData = await res.json();
            console.log("Upload response status:", uploadData);

            const thumbRes = await fetch(`/api/uploadModel?fileName=${encodeURIComponent(thumbnailFile.name)}`, {
                method: "POST",
                body: thumbnailFile,
                headers: { 'Content-Type': 'application/octet-stream' }
            });
            const thumbData = await thumbRes.json();

            if (!uploadData.success) {
                throw new Error(uploadData.error || "MODEL R2 Upload failed");
            }
            if (!thumbData.success) {
                throw new Error(thumbData.error || "THUMBNAIL R2 Upload failed");
            }

            const modelPayload = {
                user_id: user.id,
                name: file.name.split('.')[0], // Name without extension
                description: "",
                r2_model_path: uploadData.url,
                r2_thumbnail_path: thumbData.url,
                file_size_bytes: file.size,
                visibility: 'public'
            }
            const {data, error} = await supabase.from('models')
                .insert([modelPayload])
                .select()
                .single();

            console.log("Upload response data:", data);

            if (data.success) {
                console.log("Model uploaded successfully:", data.url);
            } else {
                console.error("Error uploading model:", data.error);
            }
            
            onUploaded();
        } catch (e) {
            console.error("Model upload failed: ", e);
            setError(e instanceof Error ? e.message : "Upload failed.");
        } finally {
            setProgress(null);
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    return (
        <div className="border-b border-gray-300 p-2">
            <input
                ref={inputRef}
                type="file"
                accept=".glb,model/gltf-binary"
                hidden
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); }}
            />
            <button
                type="button"
                disabled={progress !== null}
                onClick={() => inputRef.current?.click()}
                className="w-full rounded-md border border-dark-gray py-1.5 text-xs text-dark-gray hover:bg-light-blue disabled:opacity-50"
            >
                {progress !== null ? `Uploading… ${progress}%` : "Upload model (.glb)"}
            </button>
            {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
        </div>
    );
}
