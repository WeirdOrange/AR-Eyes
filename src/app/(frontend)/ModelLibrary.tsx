import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";

import tempImage from '../assets/TempImages/temp2.png'
import { useRef } from "react";

const tempData = [
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
];

export default function ModelLibraryPage() {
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