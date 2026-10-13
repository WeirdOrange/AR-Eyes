import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";

import tempImage from '../assets/TempImages/temp2.png'
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const tempData = [
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
];

const r2_Bucket_Url = import.meta.env.VITE_R2_PUBLIC_URL;

export default function ModelLibraryPage() {
    const [models, setModels] = useState([]);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const uploadModel = async (file: File) => {
        console.log("Uploading model:", file);
        try {
            const res = await fetch(`/api/uploadModel?fileName=${encodeURIComponent(file.name)}`, {
                method: "POST",
                body: file,
                headers: { 'Content-Type': 'model/gltf' }
            });

            console.log("Upload response status:", res.status)

            const data = await res.json();

            console.log("Upload response data:", data);

            if (data.success) {
                console.log("Model uploaded successfully:", data.url);
                // TODO: Save url to supabase
            } else {
                console.error("Error uploading model:", data.error);
            }
        } catch (error) {
            console.error("Error parsing JSON:", error);
        }
    }
    
    const fetchModels = async () => {
        try {
            const response = await fetch("/api/fetchModel");
            const data = await response.json();

            if (data.success) {
                const modelFiles = data.files.filter((f) => f.key.endsWith('.gltf') || f.key.endsWith('.glb') || f.key.endsWith('.obj'));
                setModels(modelFiles);
            }
        } catch (error) {
            console.error("Error fetching models:", error);
        }
    }

    const handleModelUploadButton = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.currentTarget.files?.[0];
        console.log("Selected file:", file);
        if (file) {
            uploadModel(file);
        }
        if (e.currentTarget) {
            e.currentTarget.value = ""; // Reset the input value to allow re-uploading the same file
        }
    }
    
    const navigate = useNavigate();
    const handleLoadModelViewer = async (url: string, modelName: string) => {
        try {
            console.log("Full Url: ", url);
            console.log("modelName Url: ", modelName);

            const fileType = url.split(".").pop();
            const modelUrl = `${url.split(".")[0]}/${modelName}.${fileType}`;
            const plyUrl = `${url.split(".")[0]}/${modelName}.ply`;
            console.log("Opening ", modelUrl, "...")
            console.log("Opening ", plyUrl, "...")

            navigate('/model-viewer', { 
                state: { 
                    modelUrl: modelUrl, 
                    pointCloudUrl: plyUrl 
                }});
        } catch (error) {
            console.error("Error loading model:", error);
        }
    }

    useEffect(() => {
        fetchModels()
    }, [])

    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-4 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div className="w-full h-full text-left">
                    <div className="flex items-center w-full">
                        <h2 className="text-md p-4 pt-1 pb-1 font-barlow rounded-lg text-dark-black bg-light-gray font-medium">Your Models</h2>
                        <h2 className="text-md p-4 pt-1 pb-1 font-barlow rounded-lg text-dark-gray font-light">Explore</h2>
                    </div>

                    <div className="pt-4 w-full h-full text-center">
                        <h1 className="text-4xl font-bold font-barlow text-dark-black">Model Creation</h1>
                        <p className="text-xl text-dark-black">Create and manage your 3D models here.</p>
                    </div>

                    <div className="pt-8 max-w-7xl grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        <div className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" onClick={() => window.location.href = "/model-creation"}>
                            <div className="text-center text-dark-purple font-bold text-xl leading-tight">
                                Create<br/>New
                            </div>
                        </div>
                        
                        <div className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" >
                            <button type="button" 
                                className="text-center text-dark-purple w-full aspect-4/3 font-bold text-xl leading-tight" value="Import<br/>Models"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                Import<br/>Models
                            </button>
                            <input
                                type="file"
                                accept=".gltf,.glb"
                                ref={fileInputRef}
                                className="hidden"
                                style={{ display: 'none' }}
                                onChange={handleModelUploadButton}
                            />
                        </div>

                        {models.length > 0 && (
                            <div className="w-full h-full">
                                {models.map((model) => {
                                const fullUrl = `${r2_Bucket_Url}/${model.key}`;
                                const modelName = model.key.split(/_(.+)/);
                                
                                return (
                                    <button 
                                    key={model.key}
                                    onClick={() => handleLoadModelViewer(fullUrl, modelName)}
                                    className="mb-2 h-12 w-full bg-blue-500 text-white text-xs pl-2 pr-2 border rounded-lg"
                                    >
                                    {modelName}
                                    </button>
                                );
                            })}
                            </div>
                        )}

                        {tempData.map((item, index) => (
                            <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                        ))}
                        
                        
                    </div>
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}