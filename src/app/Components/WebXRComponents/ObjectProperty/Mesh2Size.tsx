import { TbLockDown, TbLockPin } from "react-icons/tb";

import { useEffect, useRef } from "react";
import type { SceneComponentProp } from "./ObjectProperty";
import { useEditorStore, UseHistoryStore } from "../SceneStore";
import { AbstractMesh } from "@babylonjs/core";
import { ResizeMeshCommand } from "../Command";

export const Mesh2AppearanceProperty = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const executeCommand = UseHistoryStore((state) => state.executeCommand);
    
    const xRef = useRef<HTMLInputElement>(null);
    const yRef = useRef<HTMLInputElement>(null);
    const zRef = useRef<HTMLInputElement>(null);

    const handleSizeChange = (axis: "x" | "y" | "z", value: number) => {
        if (!manager || !selectedMeshId) return;

        const selectedMesh = manager.scene.getMeshById(selectedMeshId)
        if (selectedMesh) {
            const boundingInfo = selectedMesh.getBoundingInfo();
            const currentSize = boundingInfo.boundingBox.maximumWorld.subtract(boundingInfo.boundingBox.minimumWorld).clone();
            
            const newSize = currentSize.clone();

            if ( axis == "x" ) newSize.x = value;
            if ( axis == "y" ) newSize.y = value;
            if ( axis == "z" ) newSize.z = value;

            if (!currentSize.equals(newSize)) {
                const command = new ResizeMeshCommand(selectedMeshId, currentSize, newSize.scale(1/2));
                executeCommand(command, manager);
            }
        };
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, axis: "x" | "y" | "z") => {
        if (e.key === "Enter") {
            handleSizeChange(axis, parseFloat(e.currentTarget.value));
            e.currentTarget.blur();  // Remove focus
        }
    }
    
    useEffect(() => {
        if (!manager) return;
        if (!selectedMeshId) return manager.showGizmoMode(selectedMeshId, 'none');
        const selectedMesh = manager.scene.getMeshById(selectedMeshId);
        if (!selectedMesh) return;

        const syncInputsToMesh = (mesh: AbstractMesh) => {
            const boundingInfo = mesh.getBoundingInfo();
            const size = boundingInfo.boundingBox.maximumWorld.subtract(boundingInfo.boundingBox.minimumWorld);

            if (xRef.current && document.activeElement !== xRef.current) {
                xRef.current.value = size.x.toFixed(2);
            }
            if (yRef.current && document.activeElement !== yRef.current) {
                yRef.current.value = size.y.toFixed(2);
            }
            if (zRef.current && document.activeElement !== zRef.current) {
                zRef.current.value = size.z.toFixed(2);
            }
        }

        syncInputsToMesh(selectedMesh);

        const observer = selectedMesh.onAfterWorldMatrixUpdateObservable.add(() => {
            syncInputsToMesh(selectedMesh);
        })

        return () => {
            selectedMesh.onAfterWorldMatrixUpdateObservable.remove(observer);
        }
    },[manager, selectedMeshId]);

    return (
        <div className="property-content-2 grid grid-cols-3">
            <label className="meshWidth w-full pl-4 pr-4 mt-2 flex gap-2 font-afacad text-left text-sm">
                Width: 
            </label>
            
            <label className="meshLength w-full pl-4 pr-4 mt-2 flex gap-2 font-afacad text-left text-sm">
                Length: 
            </label>

            <label className="meshHeight w-full pl-4 pr-4 mt-2 flex gap-2 font-afacad text-left text-sm">
                Height: 
            </label>
            
            <input 
                type="number" 
                ref={xRef}
                onBlur={(e) => handleSizeChange("x", parseFloat(e.target.value))}
                onKeyDown={(e) => handleKeyDown(e, "x")} 
                className="meshWidth w-auto text-purple-gray border border-text m-2 text-center"
            />
            <input 
                type="number" 
                ref={zRef}
                onBlur={(e) => handleSizeChange("y", parseFloat(e.target.value))}
                onKeyDown={(e) => handleKeyDown(e, "y")} 
                className="meshLength w-auto text-purple-gray border border-text m-2 text-center"
            />
            <input 
                type="number" 
                ref={yRef}
                onBlur={(e) => handleSizeChange("z", parseFloat(e.target.value))}
                onKeyDown={(e) => handleKeyDown(e, "z")} 
                className="meshHeight w-auto text-purple-gray border border-text m-2 text-center"
            />

            <div></div>
            <div></div>
            <div className="grid grid-cols-3">
                <div></div>
                <TbLockDown />
                <TbLockPin />
            </div>
        </div>
    )
}