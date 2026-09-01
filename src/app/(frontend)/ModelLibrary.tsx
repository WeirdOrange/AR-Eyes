'use client'
import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";

import tempImage from '../assets/TempImages/temp2.png'

const tempData = [
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
    { name: "Model A", imageSrc: tempImage },
    { name: "Model B", imageSrc: tempImage },
];

export default function ModelLibraryPage() {

    const uploadModel = async (file: File) => {
        const res = await fetch("/api/tempUploadUrl", {
            method: "POST",
            body: JSON.stringify({ fileName: file.name, userId: 'user-uuid' }),
        });
        const { uploadUrl, r2path } = await res.json();

        await fetch(uploadUrl, {
            method: "PUT",
            body: file,
            headers: { 'Content-Type': 'model/gltf-binary' }
        });

        console.log('Model uploaded to R2 at path:', r2path);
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
                        
                        <div className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" onClick={() => window.location.href = "/model-creation"}>
                            <input type="button" 
                                className="text-center text-dark-purple font-bold text-xl leading-tight" value="Import<br/>Models"
                                onClick={() => {
                                    const fileInput = document.createElement("input");
                                    fileInput.type = "file";
                                    fileInput.accept = ".gltf,.glb";
                                    fileInput.onchange = (e) => {
                                        const file = (e.target as HTMLInputElement).files?.[0];
                                        if (file) {
                                            uploadModel(file);
                                        }
                                    };
                                    fileInput.click();
                                }}
                            >
                                Import<br/>Models
                            </input>
                        </div>

                        {tempData.map((item, index) => (
                            <>
                            {/* {index < 4 && (
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            )} */}
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            </>
                        ))}
                        
                    </div>
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}