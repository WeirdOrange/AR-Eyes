import { useEffect, useState } from "react";
import PointCloudViewer from "./testPointCloudViewer";

export default function PointCloudUploader() {
    const [files, setFiles] = useState<FileList | null>(null);
    const [status, setStatus] = useState<string>('Idle');
    const [taskId, setTaskId] = useState<string | null>(null);

    const [progress, setProgress] = useState<number>(0);
    const [statusCode, setStatusCode] = useState<number | null>(null);

    const [showCLP, setShowCLP] = useState<boolean>(false);

    const handleUpload = async () => {
        if (!files || files.length === 0) return;

        setStatus('Uploading images to NodeODM...');
        setStatusCode(null);

        try {
            const formData = new FormData();

            // Array.from(files).forEach((file) => {
            //     formData.append('images', file);
            // });

            // Cloud Point Generation Options
            const odmOptions = {
                "skip-3dmodel": true,
                "skip-orthophoto": true,
                "pc-quality": "medium",  //Adjust for speed vs density
                "feature-quality": "medium",
                "max-concurrency": 2
            };
            formData.append('options', JSON.stringify(odmOptions));

            const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new`, {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            console.log("response: ", data)
            setTaskId(data.uuid);
            console.log("TaskID: ", taskId)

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

                const uploadRes = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/upload/${taskId}`, {
                    method: 'POST',
                    body: uploadFormData,
                });
                console.log("Upload response: ", uploadRes.json())

                if (!uploadRes.ok) throw new Error(`Chunk ${chunkNumber} failed: ${uploadRes.statusText}`);
            }
            setTaskId(data.uuid);
            console.log("TaskID: ", taskId)

            setStatus('Committing task to engine...');
            const commitRes = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/commit/${taskId}`, {
                method: 'POST'
            });
            console.log("Upload response: ", commitRes.json())
            setTaskId(data.uuid);
            console.log("TaskID: ", taskId)

            if (!commitRes.ok) throw new Error(`Commit failed: ${commitRes.statusText}`)
            setStatus(`Upload Complete! Task queued with UUID: ${data.uuid}`);
            setStatusCode(10);
        } catch (error: any) {
            setStatus(`Error: ${error.message}`);
        }
    }

    useEffect(() => {
        if (!taskId || statusCode === 30 || statusCode === 40) return;

        const intervalId = setInterval(async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/info`);
                if (!response.ok) throw new Error('Failed to fetch status');

                const data = await response.json();
                setStatusCode(data.status.code);
                setProgress(data.progress || 0);

                if (data.status.code === 20) {
                    setStatus(`Processing: ${data.progress} complete...`);
                } else if (data.status.code === 40) {
                    setStatus('Task Completed!')
                } else if (data.status.code === 30) {
                    setStatus(`Task Failed: ${data.status.errorMessage || 'Unknown error'}`);
                }
            } catch (error) {
                console.error("Polling error: ", error);
            }
        }, 3000)

        return () => clearInterval(intervalId);
    }, [taskId, statusCode]);

    return (
        <div className="p-6 border rounded-md max-w-xl mx-auto mt-6 bg-white shadow-sm">
            <h3 className="text-xl font-bold mb-4 text-text">Generate Preliminary Point Cloud</h3>
            
            <input 
                type="file" 
                multiple 
                accept="image/jpeg, image/png"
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

            {statusCode === 40 && (
                <>
                <a 
                    href={`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/download/all.zip`}
                    download
                    className="mt-4 inline-block px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                >
                    Download Point Cloud Results (ZIP)
                </a>
                <button className="w-48 h-24" onClick={() => setShowCLP(true)}>
                    Show 3D 
                </button>
                <div className={`mt-8 ${showCLP ? "hidden" : ""}`}>
                    <h3 className="text-xl font-bold mb-4 text-gray-800">3D Preview</h3>
                    <PointCloudViewer taskId={taskId} />
                </div>
                </>
            )}
            
            <div className="mt-4 text-sm font-mono text-gray-700 bg-gray-50 p-2 rounded">
                Status: {status}
            </div>
        </div>
    )
}