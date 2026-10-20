import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../../api/Supabase";
import { uploadImagesToProcessor } from "../../../api/nodeODMClient";
import type { DatasetImage } from "./ImageEditing";

const NODEODM_URL = import.meta.env.VITE_NODEODM_URL;
const NODEODM_TOKEN = import.meta.env.VITE_PUBLIC_NODEODM_TOKEN;
const CLOUDCOMPARE_URL = import.meta.env.VITE_CLOUDCOMPARE_URL;

const nodeOdm = (path: string) => `${NODEODM_URL}${path}?token=${NODEODM_TOKEN}`;

const CHUNK_SIZE = 3;

// Point cloud generation options (unchanged from the page)
const ODM_OPTIONS = [
    { name: "skip-orthophoto", value: true },
    { name: "use-3dmesh", value: true },

    { name: "feature-quality", value: "ultra" },
    { name: "min-num-features", value: 30000 },

    { name: "bg-removal", value: true },
    { name: "auto-boundary", value: true },
    { name: "pc-quality", value: "ultra" },
    { name: "pc-geometric", value: true },
    { name: "pc-filter", value: 5 },

    { name: "depthmap-resolution", value: 2016 },
    { name: "mesh-octree-depth", value: 12 },
    { name: "orthophoto-resolution", value: 0.05 },

    { name: "max-concurrency", value: 4 },
    { name: "resize-to", value: 2048 },
    { name: "mesh-size", value: 300000 },
];

export type ReconstructionVisibility = "private" | "public";

interface Options {
    datasetImages: DatasetImage[];
    name: string;
    description: string;
    visibility: ReconstructionVisibility;
    /** Returns the canvas to screenshot for the thumbnail (see the note in the old page about preserveDrawingBuffer). */
    getPreviewCanvas: () => HTMLCanvasElement | null;
}

export function useReconstruction({ datasetImages, name, description, visibility, getPreviewCanvas }: Options) {
    const navigate = useNavigate();

    const [isSubmitted, setIsSubmitted] = useState(false);
    const [status, setStatus] = useState("Idle");
    const [taskId, setTaskId] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);
    const [statusCode, setStatusCode] = useState<number | null>(null);
    const [upload, setUpload] = useState({ done: 0, total: 0 });

    const [compressedModelUrl, setCompressedModelUrl] = useState<string | null>(null); // .ply point cloud
    const [completeModelUrl, setCompleteModelUrl] = useState<string | null>(null);     // .glb mesh
    const [submittedImageCount, setSubmittedImageCount] = useState(0);

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const abortControllerRef = useRef<AbortController | null>(null);
    const compressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const runIdRef = useRef(0);

    // Leaving the page cancels in-flight requests. The NodeODM task itself keeps running on the server.
    useEffect(() => () => {
        abortControllerRef.current?.abort();
        if (compressTimerRef.current) clearTimeout(compressTimerRef.current);
    }, []);

    /* ---------------- start ---------------- */

    const start = async () => {
        if (datasetImages.length === 0) {
            setStatus("Error: No images selected");
            return;
        }

        setIsSubmitted(true);
        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        setSubmittedImageCount(datasetImages.length);
        setUpload({ done: 0, total: datasetImages.length });
        setStatus("Uploading images to NodeODM...");
        setStatusCode(0);

        try {
            const formData = new FormData();
            formData.append("options", JSON.stringify(ODM_OPTIONS));

            const response = await fetch(nodeOdm("/task/new/init"), { method: "POST", body: formData, signal });
            if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);

            const { uuid } = await response.json();
            setTaskId(uuid);

            const totalChunks = Math.ceil(datasetImages.length / CHUNK_SIZE);
            for (let i = 0; i < datasetImages.length; i += CHUNK_SIZE) {
                const chunkNumber = Math.floor(i / CHUNK_SIZE) + 1;
                setStatus(`Uploading chunk ${chunkNumber} of ${totalChunks}...`);

                const uploadFormData = new FormData();
                for (const img of datasetImages.slice(i, i + CHUNK_SIZE)) {
                    uploadFormData.append("images", img.file);
                    uploadFormData.append(`edits_${img.file.name}`, JSON.stringify(img.edits));
                }

                await uploadImagesToProcessor(uuid, uploadFormData, signal);
                setUpload({ done: Math.min(i + CHUNK_SIZE, datasetImages.length), total: datasetImages.length });
            }

            setStatus("Committing task to engine...");
            const commitRes = await fetch(nodeOdm(`/task/new/commit/${uuid}`), { method: "POST", signal });
            if (!commitRes.ok) {
                const errData = await commitRes.text().catch(() => "");
                throw new Error(`Commit failed: ${commitRes.status} - ${errData}`);
            }

            setStatus(`Upload complete! Task queued with UUID: ${uuid}`);
            setStatusCode(10);
        } catch (error: any) {
            if (error.name === "AbortError") return;
            console.error("Upload process error:", error);
            setStatus(`Error: ${error.message}`);
            setStatusCode(30);
        }
    };

    /* ---------------- stop / reset ---------------- */

    const stop = async () => {
        runIdRef.current += 1; // makes any in-flight compression result get ignored
        if (compressTimerRef.current) clearTimeout(compressTimerRef.current);
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;

        if (taskId) {
            const body = () => {
                const f = new FormData();
                f.append("uuid", taskId);
                return f;
            };
            try {
                await fetch(nodeOdm("/task/cancel"), { method: "POST", body: body() });
                const removeRes = await fetch(nodeOdm("/task/remove"), { method: "POST", body: body() });
                if (!removeRes.ok) console.warn("Couldn't remove task:", removeRes.statusText);
            } catch (error) {
                console.error("Error cancelling task:", error);
            }
        }

        setIsSubmitted(false);
        setTaskId(null);
        setStatusCode(null);
        setProgress(0);
        setUpload({ done: 0, total: 0 });
        setStatus("Idle");
        setCompressedModelUrl(null);
        setCompleteModelUrl(null);
        setSaveError(null);
    };

    /* ---------------- poll NodeODM, then optimise with CloudCompare ---------------- */

    useEffect(() => {
        if (!taskId) return;

        if (statusCode === 40) {
            setStatusCode(45);
            const runId = runIdRef.current;

            const triggerCompression = async () => {
                try {
                    setStatus("Optimizing point cloud...");

                    const response = await fetch(`${CLOUDCOMPARE_URL}/compress`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ taskId, imageCount: submittedImageCount }),
                    });

                    if (!response.ok) {
                        const errData = await response.json();
                        throw new Error(errData.error || "Compression failed");
                    }
                    if (runId !== runIdRef.current) return; // stopped while compressing

                    const data = await response.json();
                    setCompressedModelUrl(`${CLOUDCOMPARE_URL}${data.relativeDownloadUrl}`);
                    setCompleteModelUrl(`${CLOUDCOMPARE_URL}${data.modelDownloadUrl}`);
                    setStatusCode(50);
                    setStatus("Optimization complete! 3D model is ready to view.");
                } catch (error: any) {
                    if (runId !== runIdRef.current) return;
                    console.error("Compression error:", error);
                    setStatus(`Compression error: ${error.message}`);
                    setStatusCode(30);
                }
            };

            // Hold until NodeODM releases RAM
            compressTimerRef.current = setTimeout(triggerCompression, 2000);
        }

        if (statusCode === null || (statusCode < 40 && statusCode !== 30)) {
            const intervalId = setInterval(async () => {
                try {
                    const response = await fetch(nodeOdm(`/task/${taskId}/info`));
                    if (!response.ok) throw new Error("Failed to fetch status");

                    const data = await response.json();
                    const pct: number = data.progress ?? 0;
                    setProgress(pct);

                    // NodeODM codes: 10 queued, 20 running, 30 failed, 40 completed, 50 cancelled.
                    if (data.status.code === 50) {
                        setStatus("Task was cancelled.");
                        setStatusCode(30);
                        return;
                    }
                    setStatusCode(data.status.code);

                    if (data.status.code === 20) setStatus(`Processing: ${pct.toFixed(2)}% complete...`);
                    else if (data.status.code === 30) setStatus(`Task failed: ${data.status.errorMessage || "Unknown error"}`);
                } catch (error) {
                    console.error("Polling error:", error);
                }
            }, 3000);

            return () => clearInterval(intervalId);
        }
    }, [taskId, statusCode, submittedImageCount]);

    /* ---------------- save to library, then open the viewer ---------------- */

    const saveAndView = async () => {
        if (!completeModelUrl || !compressedModelUrl || saving) return;

        setSaving(true);
        setSaveError(null);
        try {
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("You must be logged in to save models.");

            const canvas = getPreviewCanvas();
            const screenshotBase64 = canvas ? canvas.toDataURL("image/jpeg", 0.8) : null;

            const response = await fetch(`${CLOUDCOMPARE_URL}/save-model`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ taskId, name, description, visibility, screenshotBase64 }),
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || "Failed to save model data");
            }

            const saved = await response.json();

            // With an id the viewer gets the shareable /model-viewer/:id route (edit + share).
            // Have /save-model return the inserted row's `id`; without it the viewer opens read-only like before.
            navigate(saved.id ? `/model-viewer/${saved.id}` : "/model-viewer", {
                state: { id: saved.id, modelUrl: saved.modelUrl, pointCloudUrl: saved.plyUrl },
            });
        } catch (error) {
            console.error("Save error:", error);
            setSaveError(error instanceof Error ? error.message : "Couldn't save the model.");
        } finally {
            setSaving(false);
        }
    };

    const downloadUrl = taskId ? nodeOdm(`/task/${taskId}/download/all.zip`) : null;

    return {
        isSubmitted, status, statusCode, progress, upload, taskId, submittedImageCount,
        compressedModelUrl, completeModelUrl, downloadUrl,
        saving, saveError,
        start, stop, saveAndView,
    };
}