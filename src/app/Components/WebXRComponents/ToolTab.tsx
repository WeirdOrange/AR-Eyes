import { LuUndo, LuRedo, LuMousePointerClick, LuMove, LuRotate3D } from "react-icons/lu";
import { TbResize, TbCubePlus } from "react-icons/tb";
import { RiDeleteBinFill } from "react-icons/ri";

import type { SceneComponentProp } from "./ObjectProperty";
import { Vector3 } from "@babylonjs/core";
import { useEffect, useState } from "react";
import { AddMeshObjCommand } from "./Command";
import { useEditorStore, UseHistoryStore, useSceneStore } from "./SceneStore";

export const ToolsTab = ({ manager }: SceneComponentProp) => {
    const [selectedTool, setSelectedTool] = useState("select");
    const setSceneTool = useSceneStore((state) => state.setSelectedTool);
    const enabledSceneTool = useSceneStore((state) => state.sceneTool);

    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const undoCommand = UseHistoryStore((state) => state.undo);
    const redoCommand = UseHistoryStore((state) => state.redo);

    const handleUndo = () => {
        setSelectedTool("undo");
        manager.showGizmoMode(selectedMeshId, enabledSceneTool)
        undoCommand(manager);
    }
    const handleRedo = () => {
        setSelectedTool("redo");
        manager.showGizmoMode(selectedMeshId, enabledSceneTool)
        redoCommand(manager);
    }

    const handleMove = () => {
        setSelectedTool("move");
        setSceneTool('position')
    }
    const handleRotate = () => {
        setSelectedTool("rotate");
        setSceneTool('rotate');
    }

    const executeCommand = UseHistoryStore((state) => state.executeCommand);
    const [counter,setCounter] = useState<number>(0);

    const handleAdd = () => {
        setCounter(counter+1);
        const addMesh = new AddMeshObjCommand(`box-${counter}`,"box", new Vector3(0,1,0), {size: 2})

        executeCommand(addMesh, manager)
    }

    useEffect(() => {
        if (!manager) return;
        manager.showGizmoMode(selectedMeshId, enabledSceneTool)

    },[manager, selectedMeshId, enabledSceneTool])

    return (
        <div className="w-[30%] h-12 mt-auto bg-dark-gray mb-8 rounded-2xl flex content-center gap-4 pl-3 pr-3 pt-2 pb-2">

            <button onClick={() => handleUndo()}>
                <LuUndo className={`size-full rounded-xl hover:bg-text p-2 -mr-6 ${selectedTool == 'undo' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleRedo()} >
                <LuRedo className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'redo' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => setSelectedTool("select")}>
                <LuMousePointerClick className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'select' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleMove()}>
                <LuMove className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'move' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleRotate()} >
                <LuRotate3D className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'rotate' ? "bg-blue-lavender" : ""}`}/>
            </button>
            
            <button  onClick={() => handleAdd()}>
                <TbResize className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'resize' ? "bg-blue-lavender" : ""}`} />
            </button>
            
            <button onClick={() => handleAdd()}>
                <RiDeleteBinFill className={`size-full rounded-xl hover:bg-text p-2 ${selectedTool == 'delete' ? "bg-blue-lavender" : ""}`}  />
            </button>
            
            <button onClick={() => handleAdd()}>
                <TbCubePlus className={`size-full rounded-xl hover:bg-text p-2`} /> 
            </button>
        </div>
    )
}