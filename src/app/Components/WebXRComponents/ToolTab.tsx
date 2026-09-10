import { LuUndo, LuRedo, LuMousePointerClick, LuMove, LuRotate3D } from "react-icons/lu";
import { TbResize, TbCubePlus } from "react-icons/tb";
import { RiDeleteBinFill } from "react-icons/ri";

import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";
import { Vector3 } from "@babylonjs/core";
import { useEffect, useState } from "react";
import { AddMeshObjCommand, RemoveMeshObjCommand } from "./Command";
import { useEditorStore, UseHistoryStore, useSceneStore } from "./SceneStore";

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
        console.log("Scene Total Meshes:", manager?.scene.meshes);
    }
    const handleDelete = () => {
        if (selectedMeshId && manager) {
            const command = new RemoveMeshObjCommand(selectedMeshId);

            executeCommand(command, manager)
        }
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
        if (!manager) return;
        manager.showGizmoMode(selectedMeshId, enabledSceneTool);
    },[manager, selectedMeshId, enabledSceneTool]);

    return (
        <>
        <div className="absolute bottom-0 w-fit h-12 bg-dark-gray rounded-2xl mb-8 z-20 flex justify-self-center content-center space-x-5 pl-3 pr-3 pt-2 pb-2 items-center overflow-hidden">
            <button onClick={() => handleUndo()}>
                <LuUndo className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'undo' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleRedo()} >
                <LuRedo className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'redo' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleSelect()}>
                <LuMousePointerClick className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'select' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleMove()}>
                <LuMove className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'move' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleRotate()} >
                <LuRotate3D className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'rotate' ? "bg-blue-lavender" : ""}`}/>
            </button>
            
            <button  onClick={() => handleScale()}>
                <TbResize className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'resize' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleDelete()}>
                <RiDeleteBinFill className={`size-full rounded-xl hover:bg-text p-1 ${selectedTool == 'delete' ? "bg-blue-lavender" : ""}`}  />
            </button>
            
            <button onClick={() => handleAdd()}>
                <TbCubePlus className={`w-full size-full rounded-xl hover:bg-text p-1`} /> 
            </button>
        </div>
    </>
    )
}