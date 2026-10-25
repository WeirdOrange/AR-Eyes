import { useRef, useState } from "react";
import { useAuth } from "../../Auth/AuthContext";
import { uploadModelAssets, validateModelFile } from "../UploadModelAssets";

export function ModelUpload({ onUploaded }: { onUploaded: () => void }) {
    const { user } = useAuth();
    const inputRef = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFile = async (file: File) => {
        setError(null);
        if (!user) return setError("Sign in to upload models.");
        const problem = validateModelFile(file);
        if (problem) return setError(problem);

        try {
            setProgress(0);
            await uploadModelAssets(file, { onProgress: setProgress });
            onUploaded();
        } catch (e) {
            console.error("Model upload failed:", e);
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