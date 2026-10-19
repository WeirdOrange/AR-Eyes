import { useEffect, useRef, useState } from "react";
import DropDownButton from "../Components/ModelComponents/DropDownButton";
import { ModelSceneManager } from "../Components/ModelComponents/ModelSceneManager";
import { ModelSidebar } from "../Components/ModelComponents/ModelSidebar";
import { FiChevronsRight, FiHome } from "react-icons/fi";
import { useLocation } from "react-router-dom";

const options = [
    {icon: FiChevronsRight, text: "Edit"},
    {icon: FiHome, text: "Duplicate"},
    {icon: FiChevronsRight, text: "Share"},
    {icon: FiHome, text: "Remove"},
]

export interface ModelViewerProps {
    modelUrl: string;
    pointCloudUrl?: string;
}

export default function ModelViewer () {
    const reactCanvas = useRef(null);
    const managerRef = useRef<ModelSceneManager|null>(null);
    const [isSceneReady, setIsSceneReady] = useState<boolean>(false);

    const location = useLocation();
    const state = location.state as ModelViewerProps | null;

    // Setup Basic Babylon Scene and Engine
    useEffect(() => {
        if (!reactCanvas.current) return;
        console.log("Model URL:", state?.modelUrl);
        console.log("Point Cloud URL:", state?.pointCloudUrl);

        managerRef.current = new ModelSceneManager(reactCanvas.current, state?.modelUrl || "", state?.pointCloudUrl || "");

        managerRef.current.scene.executeWhenReady(() => {
            setIsSceneReady(true);
        });

        const handleResize = () => managerRef.current?.engine.resize();
        window.addEventListener("resize", handleResize)

        return () => {
            window.removeEventListener("resize", handleResize);
            managerRef.current?.dispose();
        };
    }, []); // Note to self: DO NOT ADD ANYTHING HERE TO MAKE IT LOAD AGAIN

    const [openDropdown, setOpenDropdown] = useState<string | null>(null);

    const handleDropdownToggle = (dropdownName: string) => {
        setOpenDropdown(openDropdown === dropdownName ? null : dropdownName);
    };

    const [isPointCloudVisible, setIsPointCloudVisible] = useState<boolean>(false);
    const handleModelToPointCloud = () => {
        if (!isPointCloudVisible) {
            managerRef.current?.updateModelToPointCloud();
            setIsPointCloudVisible(true);
        } else {
            managerRef.current?.updatePointCloudToModel();
            setIsPointCloudVisible(false);
        }
    }

    if (!state?.modelUrl || !state?.pointCloudUrl) {
        console.log("Model URL:", state.modelUrl);
        console.log("Point Cloud URL:", state.pointCloudUrl);
        console.log("State Transferred:", state);

        return (
            <div className="w-screen h-screen flex items-center justify-center bg-indigo-200">
                <p>Loading 3D Viewer...</p>
            </div>
        );
    }

    return (
        <div className="w-screen h-screen relative bg-linear-to-b from-white to-indigo-200 overflow-hidden">
            <ModelSidebar />

            <div className="absolute flex flex-col top-4 right-4 z-100 justify-items-end gap-4 grow">
                <DropDownButton 
                    options={[{text:'Inti Classroom ver 1'}]} 
                    isOpen={openDropdown === "modelName"} 
                    onToggle={() => handleDropdownToggle("modelName")} 
                    onClose={() => setOpenDropdown(null)}
                    divStyle="flex flex-col w-full h-fit items-end"
                    buttonStyle="w-80 h-10 bg-light-purple hover:bg-blue-periwinkle rounded-sm border-[0.40px] border-indigo-300 text-dark-gray text-xs rounded-sm"
                    />

                <DropDownButton 
                    options={[{text:'Share'}]} 
                    isOpen={openDropdown === "share"} 
                    onToggle={() => handleDropdownToggle("share")} 
                    onClose={() => setOpenDropdown(null)}
                    divStyle="flex flex-col w-full h-fit items-end"
                    buttonStyle="w-30 h-10 bg-light-purple hover:bg-blue-periwinkle rounded-sm border-[0.40px] border-indigo-300 text-dark-gray text-xs rounded-sm"
                    />
                
                <DropDownButton 
                    options={[{text:'Edit'}]} 
                    isOpen={openDropdown === "edit"} 
                    onToggle={() => handleDropdownToggle("edit")} 
                    onClose={() => setOpenDropdown(null)}
                    divStyle="flex flex-col w-full h-fit items-end"
                    buttonStyle="w-30 h-10 bg-light-purple hover:bg-blue-periwinkle rounded-sm border-[0.40px] border-indigo-300 text-dark-gray text-xs rounded-sm"
                    />

                <DropDownButton 
                    options={[{text:'Shading'}]} 
                    isOpen={openDropdown === "shading"} 
                    onToggle={() => handleDropdownToggle("shading")} 
                    onClose={() => setOpenDropdown(null)}
                    divStyle="flex flex-col w-full h-fit items-end"
                    buttonStyle="w-30 h-10 bg-light-purple hover:bg-blue-periwinkle rounded-sm border-[0.40px] border-indigo-300 text-dark-gray text-xs rounded-sm"
                    />
                    
                <DropDownButton 
                    options={[{text:'Measure'}]} 
                    isOpen={openDropdown === "measure"} 
                    onToggle={() => handleDropdownToggle("measure")} 
                    onClose={() => setOpenDropdown(null)}
                    divStyle="flex flex-col w-full h-fit items-end"
                    buttonStyle="w-30 h-10 bg-light-purple hover:bg-blue-periwinkle rounded-sm border-[0.40px] border-indigo-300 text-dark-gray text-xs rounded-sm"
                    />
                        
                <button className="w-30 h-10 bg-light-purple hover:bg-blue-periwinkle rounded-sm text-xs font-dm self-end content-center text-dark-gray"
                onClick={handleModelToPointCloud}>
                    Point Clouds
                </button>
            </div>
            
            <div className="absolute top-0 left-0 z-0 w-full h-full">
                <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
            </div>
        </div>
    )
}