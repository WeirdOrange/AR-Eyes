import { LuUndo, LuRedo, LuMousePointerClick, LuMove, LuRotate3D } from "react-icons/lu";
import { TbResize, TbCubePlus } from "react-icons/tb";
import { RiDeleteBinFill, RiLockFill, RiLockUnlockFill } from "react-icons/ri";

import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty";
import { useEffect, useMemo, useState } from "react";
import { AddMeshObjCommand, LockMeshCommand, RemoveMeshObjCommand } from "./Command";
import { useEditorStore, UseHistoryStore, useSceneStore } from "./SceneStore";
import { getMeta, listSceneObjects } from "./SceneObject";
import { v4 as uuidv4 } from 'uuid';

type ActiveTool = 'select' | 'position' | 'rotate' | 'scale';
type ToolsTabProps = SceneComponentProp & {userId?: string | null};

const iconClass = (active: boolean, disabled = false) => `size-full rounded-xl hover:bg-text p-1 ${active ? "bg-blue-lavender" : ""} ${disabled ? "opacity-40" : ""}`;

export const ToolsTab = ({ manager, userId }: ToolsTabProps) => {
    const [selectedTool, setSelectedTool] = useState<ActiveTool>("select");
    const setSceneTool = useSceneStore((state) => state.setSelectedTool);
    const enabledSceneTool = useSceneStore((state) => state.sceneTool);

    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const revision = useEditorStore((state) => state.revision);
    const undoCommand = UseHistoryStore((state) => state.undo);
    const redoCommand = UseHistoryStore((state) => state.redo);
    const executeCommand = UseHistoryStore((state) => state.executeCommand);

    const isLocked = useMemo(() => {
        if (!manager || !selectedMeshId) return false;
        return !!getMeta(manager.getObject(selectedMeshId))?.locked;
    }, [manager, selectedMeshId, revision]);

    const hasSelection = !!selectedMeshId;

    const handleSelect = () => {
        setSelectedTool("select");
        setSceneTool('none');
    }

    const handleUndo = () => {
        if (!manager) return;
        setSelectedTool("select");
        setSceneTool("none");
        undoCommand(manager);
    }
    const handleRedo = () => {
        if (!manager) return;
        setSelectedTool("select");
        setSceneTool("none");
        redoCommand(manager);
    }

    const handleMove = () => {
        setSelectedTool("position");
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

    const handleAdd = () => {
        if (!manager) return;
 
        const size = 1; // 1 unit = 1 m
        const count = listSceneObjects(manager.scene).length + 1;
        const spawn = manager.getSpawnPoint();
        spawn.y = size / 2;
        const command = new AddMeshObjCommand(
            uuidv4(),
            "box",
            spawn,
            { size },
            userId,
            `Box ${count}`
        );
        executeCommand(command, manager);
    }

    const handleDelete = () => {
        if (!manager || !selectedMeshId || isLocked) return;
        executeCommand(new RemoveMeshObjCommand(selectedMeshId), manager);
    }

    const handleToggleLock = () => {
        if (!manager || !selectedMeshId) return;
        executeCommand(new LockMeshCommand(selectedMeshId, !isLocked), manager);
    }

    useEffect(() => {
        if (!manager) return;
        manager.showGizmoMode(selectedMeshId, enabledSceneTool);
    },[manager, selectedMeshId, enabledSceneTool, isLocked]);

    return (
        <>
        <div data-tour="scene-tools" className="absolute bottom-0 w-fit h-12 bg-dark-gray rounded-2xl mb-8 z-20 flex justify-self-center content-center space-x-5 pl-3 pr-3 pt-2 pb-2 items-center overflow-hidden">

            <div data-tour="tool-history" className="flex space-x-5">
                <button onClick={handleUndo} aria-label="Undo" title="Undo">
                    <LuUndo className={iconClass(false)} />
                </button>
                <button onClick={handleRedo} aria-label="Redo" title="Redo">
                    <LuRedo className={iconClass(false)} />
                </button>
            </div>

            <div data-tour="tool-transform" className="flex space-x-5">
                <button onClick={handleSelect} aria-label="Select" title="Select">
                    <LuMousePointerClick className={iconClass(selectedTool === "select")} />
                </button>
                <button onClick={handleMove} disabled={isLocked} aria-label="Move" title="Move">
                    <LuMove className={iconClass(selectedTool === "position", isLocked)} />
                </button>
                <button onClick={handleRotate} disabled={isLocked} aria-label="Rotate" title="Rotate">
                    <LuRotate3D className={iconClass(selectedTool === "rotate", isLocked)} />
                </button>
                <button onClick={handleScale} disabled={isLocked} aria-label="Resize" title="Resize">
                    <TbResize className={iconClass(selectedTool === "scale", isLocked)} />
                </button>
            </div>

            <div data-tour="tool-actions" className="flex space-x-5">
                <button
                    onClick={handleToggleLock}
                    disabled={!hasSelection}
                    aria-label={isLocked ? "Unlock object" : "Lock object"}
                    title={isLocked ? "Unlock object" : "Lock object"}
                >
                    {isLocked
                        ? <RiLockFill className={iconClass(true)} />
                        : <RiLockUnlockFill className={iconClass(false, !hasSelection)} />}
                </button>
                <button onClick={handleDelete} disabled={!hasSelection || isLocked} aria-label="Delete" title="Delete">
                    <RiDeleteBinFill className={iconClass(false, !hasSelection || isLocked)} />
                </button>
            </div>

            <button data-tour="tool-add" onClick={handleAdd} aria-label="Add box" title="Add box">
                <TbCubePlus className={`w-full ${iconClass(false)}`} />
            </button>
        </div>
    </>
    )
}