import { LuUndo, LuRedo, LuMousePointerClick, LuMove, LuRotate3D } from "react-icons/lu";
import { TbResize, TbCubePlus } from "react-icons/tb";
import { RiDeleteBinFill } from "react-icons/ri";

import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";
import { Vector3 } from "@babylonjs/core";
import { useEffect, useState } from "react";
import { AddMeshObjCommand, RemoveMeshObjCommand } from "./Command";
import { useEditorStore, UseHistoryStore, useSceneStore } from "./SceneStore";
import { loadModelToScene } from "./LoadModeltoScene";
import "@babylonjs/loaders/glTF";

export const ToolsTab = ({ manager }: SceneComponentProp) => {
    const [selectedTool, setSelectedTool] = useState("select");
    const setSceneTool = useSceneStore((state) => state.setSelectedTool);
    const enabledSceneTool = useSceneStore((state) => state.sceneTool);

    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const undoCommand = UseHistoryStore((state) => state.undo);
    const redoCommand = UseHistoryStore((state) => state.redo);

    const handleSelect = () => {
        setSelectedTool("select");
        setSceneTool('none');
        if (manager) {
            manager.showGizmoMode(selectedMeshId, enabledSceneTool)
        }
    }

    const handleUndo = () => {
        setSceneTool('none');
        if (manager) {
            manager.showGizmoMode(selectedMeshId, enabledSceneTool)
            undoCommand(manager);
        }
    }
    const handleRedo = () => {
        setSceneTool('none');
        if (manager) {
            manager.showGizmoMode(selectedMeshId, enabledSceneTool)
            redoCommand(manager);
        }
    }

    const handleMove = () => {
        setSelectedTool("move");
        setSceneTool('position');
    }
    const handleRotate = () => {
        setSelectedTool("rotate");
        setSceneTool('rotate');
    }
    const handleScale = () => {
        setSelectedTool("scale");
        setSceneTool('scale');
    }

    const executeCommand = UseHistoryStore((state) => state.executeCommand);
    const [counter,setCounter] = useState<number>(0);

    const handleAdd = () => {
        setCounter(counter+1);
        const command = new AddMeshObjCommand(`box-${counter}`,"box", new Vector3(0,1,0), {size: 2, scale: 1})

        if (manager) executeCommand(command, manager)
    }
    const handleDelete = () => {
        if (selectedMeshId && manager) {
            const command = new RemoveMeshObjCommand(selectedMeshId);

            executeCommand(command, manager)
        }
    }

    const [loadProgress, setLoadProgress] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isChoosing, setIsChoosing] = useState<boolean>(false);
    const [models, setModels] = useState<ModelFile[]>([]);
    const r2_Bucket_Url = import.meta.env.VITE_R2_PUBLIC_URL;

    const handleLoadModel = async (url: string) => {
        if (!manager) return;

        setIsLoading(true);
        setLoadProgress(0);

        await loadModelToScene({ manager }, url, (progress) => {
            setLoadProgress(progress);
        });

        setIsLoading(false);
    }

    const fetchModels = async () => {
        if (!manager || !isChoosing) return;
        try {
            const response = await fetch("/api/fetchModel");
            const data = await response.json();

            if (data.success) {
                const modelFiles = data.files.filter((f: ModelFile) => f.key.endsWith('.gltf') || f.key.endsWith('.glb'));
                setModels(modelFiles);
                console.log("Fetched models:", modelFiles);
            }
        } catch (error) {
            console.error("Error fetching models:", error);
        }
    }

    const handleChooseModel = () => {
        setIsChoosing(true);
        fetchModels();
    }

    // const loadModeltoScene = async (modelId: string, { manager }: SceneComponentProp) => {
    //     if (manager) {
    //         const { data:model } = await supabase.from('models').select('r2_model_path').eq('id', modelId).single();

    //         const publicBaseUrl = "https://pub-f232882bab954e6db3ee91caa9a1810e.r2.dev";
    //         const fullModelUrl = `${publicBaseUrl}/${model?.r2_model_path}`;

    //         const lastSlashIndex = fullModelUrl.lastIndexOf('/');
    //         const rootUrl = fullModelUrl.substring(0, lastSlashIndex + 1);
    //         const modelName = fullModelUrl.substring(lastSlashIndex + 1);

    //         ImportMeshAsync(rootUrl, manager.scene).then((result) => {
    //             console.log("Model loaded successfully:", result);
    //             const importedMesh = result.meshes[0];
    //             importedMesh.name = modelName;
    //             importedMesh.position = new Vector3(0, 1, 0);
    //             importedMesh.scaling = new Vector3(1, 1, 1);
    //         });
    //     }
    // }

    useEffect(() => {
        // if (!manager) return;
        // manager.showGizmoMode(selectedMeshId, enabledSceneTool);
        fetchModels();

    },[])

    return (
        <>
        <div className="w-[30%] h-12 mt-auto bg-dark-gray mb-8 rounded-2xl flex content-center space-x-5 pl-3 pr-3 pt-2 pb-2 items-center">

            <button onClick={() => handleUndo()}>
                <LuUndo className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'undo' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleRedo()} >
                <LuRedo className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'redo' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleSelect()}>
                <LuMousePointerClick className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'select' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleMove()}>
                <LuMove className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'move' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleRotate()} >
                <LuRotate3D className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'rotate' ? "bg-blue-lavender" : ""}`}/>
            </button>
            
            <button  onClick={() => handleScale()}>
                <TbResize className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'resize' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleDelete()}>
                <RiDeleteBinFill className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'delete' ? "bg-blue-lavender" : ""}`}  />
            </button>
            
            <button onClick={() => handleChooseModel()}>
                <TbCubePlus className={`w-full size-full rounded-xl hover:bg-text p-2`} /> 
            </button>
        </div>

        {isChoosing && (
            <div className="grid grid-cols-2 w-[30%] mt-auto bg-white mb-12 md:grid-cols-4 gap-4">
                {models.map((model) => {
                    const fullUrl = `${r2_Bucket_Url}/${model.key}`;
                    
                    return (
                        <div key={model.name} className="p-4 border rounded-lg">
                            <p className="truncate font-bold">{model.key}</p>
                            <button 
                                onClick={() => handleLoadModel(fullUrl)}
                                className="mt-2 bg-blue-500 text-white px-4 py-2 rounded"
                            >
                                Load into Scene
                            </button>
                        </div>
                    );
                })}
            </div>
        )}
        
        {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm z-50">
                <div className="w-64 bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div 
                        className="bg-blue-500 h-4 transition-all duration-200 ease-out"
                        style={{ width: `${loadProgress}%` }}
                    />
                </div>
                <p className="text-white mt-2 font-bold">{loadProgress}% Loaded</p>
            </div>
        )}
        </>
    )
}