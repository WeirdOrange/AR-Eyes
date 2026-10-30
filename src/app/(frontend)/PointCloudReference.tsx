import { useEffect, useState } from "react";
import PointCloudViewer from "./testPointCloudViewer";
import "@babylonjs/loaders";

export default function PointCloudUploader() {
    const [files, setFiles] = useState<FileList | null>(null);
    const [status, setStatus] = useState<string>('Idle');
    const [taskId, setTaskId] = useState<string | null>(null);

    const [progress, setProgress] = useState<number>(0);
    const [statusCode, setStatusCode] = useState<number | null>(null);

    const [showCLP, setShowCLP] = useState<boolean>(false);
    const [compressedModelUrl, setCompressedModelUrl] = useState<string | null>(null);
    const [completeModelUrl, setCompleteModelUrl] = useState<string | null>(null);

    const handleUpload = async () => {
        if (!files || files.length === 0) return;

        setStatus('Uploading images to NodeODM...');
        setStatusCode(null);

        try {
            const formData = new FormData();

            // Cloud Point Generation Options
            const odmOptions = [
                { name: "auto-boundary", value: true},
                { name: "depthmap-resolution", value: 2016},
                { name: "mesh-octree-depth", value: 12},
                { name: "orthophoto-resolution", value: 0.05},
                { name: "pc-filter", value: 5},
                { name: "pc-geometric", value: true},
                { name: "skip-orthophoto", value: true},
                { name: "pc-quality", value: "medium"},
                { name: "feature-quality", value: "ultra"},
                { name: "use-3dmesh", value: true},
                { name: "max-concurrency", value: 2}
            ];
            formData.append('options', JSON.stringify(odmOptions));

            const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/init?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            console.log("data: ", data);
            const taskuuid = data.uuid;
            setTaskId(taskuuid);
            console.log("TaskID: ", taskuuid)

            if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);
            
            const fileArray = Array.from(files);
            const CHUNK_SIZE = 10;
            const totalChunks = Math.ceil(fileArray.length / CHUNK_SIZE);

            for (let i = 0; i < fileArray.length; i += CHUNK_SIZE) {
                const chunkNumber = Math.floor(i / CHUNK_SIZE) + 1;
                setStatus(`Uploading chunk ${chunkNumber} of ${totalChunks}...`);

                const chunk = fileArray.slice(i, i + CHUNK_SIZE);
                const uploadFormData = new FormData();

                chunk.forEach(file => {
                    uploadFormData.append('images', file);
                })

                const uploadRes = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/upload/${taskuuid}?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                    method: 'POST',
                    body: uploadFormData,
                });
                console.log("Upload response: ", uploadRes.json())

                if (!uploadRes.ok) throw new Error(`Chunk ${chunkNumber} failed: ${uploadRes.statusText}`);
            }
            console.log("State TaskID: ", taskId)

            setStatus('Committing task to engine...');
            const commitRes = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/commit/${taskuuid}?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                method: 'POST'
            });
            console.log("Upload response: ", commitRes.json())
            console.log("Saved TaskID: ", taskuuid)

            if (!commitRes.ok) throw new Error(`Commit failed: ${commitRes.statusText}`)
            setStatus(`Upload Complete! Task queued with UUID: ${taskuuid}`);
            setStatusCode(10);
        } catch (error: any) {
            setStatus(`Error: ${error.message}`);
        }
    }

    useEffect(() => {
        console.log("Status Code: ", statusCode);
        if (!taskId || statusCode === 30) return;
        if (statusCode === 40 && taskId && files) {
            setStatusCode(45);

            const triggerCompression = async () => {
                try {
                    setStatus('Optimizing point cloud...');

                    const response = await fetch(`${import.meta.env.VITE_CLOUDCOMPARE_URL}/compress`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            taskId: taskId,
                            imageCount: files.length
                        })
                    });

                    if (!response.ok) {
                        const errData = await response.json();
                        throw new Error(errData.error || 'Compression failed');
                    }

                    const data = await response.json();
                    console.log("CC data: ",data)
                    const plyUrl = `${import.meta.env.VITE_CLOUDCOMPARE_URL}${data.relativeDownloadUrl}`;
                    const modelUrl = `${import.meta.env.VITE_CLOUDCOMPARE_URL}${data.modelDownloadUrl}`;

                    setCompressedModelUrl(plyUrl);
                    setCompleteModelUrl(modelUrl);
                    setStatusCode(50);
                    setStatus('Optimization Complete! 3D Model is Ready to View.');

                } catch (error: any) {
                    console.error("Compression error: ", error);
                    setStatus(`Compression Error: ${error.message}`);
                    setStatusCode(30);
                }
            }

            // Hold until NodeODM releases RAM
            setTimeout(() => {
                triggerCompression();
            }, 2000);
            // triggerCompression();
        }

        const intervalId = setInterval(async () => {
            try {
                if (statusCode === null || statusCode >= 40) return;
                const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/info`);
                if (!response.ok) throw new Error('Failed to fetch status');

                const data = await response.json();
                setProgress(data.progress || 0);
                setStatusCode(data.status.code);

                if (data.status.code === 20) {
                    setStatus(`Processing: ${data.progress.toFixed(2)}% complete...`);
                } else if (data.status.code === 30) {
                    setStatus(`Task Failed: ${data.status.errorMessage || 'Unknown error'}`);
                }
            } catch (error) {
                console.error("Polling error: ", error);
            }
        }, 3000)

        return () => clearInterval(intervalId);
    }, [taskId, statusCode, files]);

    return (
        <div className="p-6 border rounded-md max-w-xl mx-auto mt-6 bg-white shadow-sm">
            <h3 className="text-xl font-bold mb-4 text-text">Generate Preliminary Point Cloud</h3>
            
            <input 
                type="file" 
                multiple 
                accept="image/jpeg, image/jpg, image/png"
                onChange={(e) => setFiles(e.target.files)}
                className="mb-4 block w-full border border-gray-200 p-2 rounded text-text"
            />
            
            <button 
                onClick={handleUpload}
                disabled={!files || status.includes('Uploading')}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
                Start Processing
            </button>
            {taskId && statusCode === 20 && (
                <div className="mt-4 w-full bg-gray-200 rounded-full h-2.5">
                    <div 
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" 
                    style={{ width: `${progress}%` }}
                    ></div>
                </div>
            )}

            {statusCode === 50 && (
                <>
                <a 
                    href={`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/download/all.zip?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`}
                    download
                    className="mt-4 inline-block px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                >
                    Download Point Cloud Results (ZIP)
                </a>
                <button className="w-48 h-24 text-text border border-amber-500" onClick={() => setShowCLP(!showCLP)}>
                    Process 3D Reconstruction
                </button>

                {showCLP ? (
                    <div className={`mt-8`}>
                        <h3 className="text-xl font-bold mb-4 text-gray-800">Point Cloud Preview</h3>
                        <p>{compressedModelUrl}</p>
                        <PointCloudViewer assetUrl={compressedModelUrl} />
                    </div>
                ) : (
                    <div className={`mt-8`}>
                        <h3 className="text-xl font-bold mb-4 text-gray-800">3D Preview</h3>
                        <p>{compressedModelUrl}</p>
                        <PointCloudViewer assetUrl={completeModelUrl} />
                    </div>
                )}
                </>
            )}
            
            <div className="mt-4 text-sm font-mono text-gray-700 bg-gray-50 p-2 rounded">
                Status: {status}
            </div>
        </div>
    )
}