import { useEffect, useRef } from "react";
import type { SceneComponentProp } from "./ObjectProperty";
import { useEditorStore } from "../SceneStore";

export const Mesh1LayoutProperty = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    
    const xRef = useRef<HTMLInputElement>(null);
    const yRef = useRef<HTMLInputElement>(null);
    const zRef = useRef<HTMLInputElement>(null);
    
    const handlePositionChange = (axis: "x" | "y" | "z", value: string) => {
        if (!manager || !selectedMeshId) return;

        const selectedMesh = manager.scene.getMeshById(selectedMeshId)
        const parsedValue = parseFloat(value);
        if (!isNaN(parsedValue) && selectedMesh) {
            selectedMesh.position[axis] = parsedValue;
        }
    };
    
    useEffect(() => {
        if (!manager) return;
        if (!selectedMeshId) return manager.showGizmoMode(selectedMeshId, 'none');
        const selectedMesh = manager.scene.getMeshById(selectedMeshId);
        if (!selectedMesh) return;

        let animationFrameId: number;
        const updateUI = () => {
            if (xRef.current && yRef.current && zRef.current) {
            if (document.activeElement !== xRef.current && xRef.current.value !== selectedMesh.position.x.toFixed(2)) {
                xRef.current.value = selectedMesh.position.x.toFixed(2);
            }
            if (document.activeElement !== yRef.current && yRef.current.value !== selectedMesh.position.y.toFixed(2)) {
                yRef.current.value = selectedMesh.position.y.toFixed(2);
            }
            if (document.activeElement !== zRef.current && zRef.current.value !== selectedMesh.position.z.toFixed(2)) {
                zRef.current.value = selectedMesh.position.z.toFixed(2);
            }
        }

            // Request next frame
            animationFrameId = requestAnimationFrame(updateUI);
        }

        updateUI();

        return () => {
            cancelAnimationFrame(animationFrameId);
        }
    },[manager, selectedMeshId]);

    return (
        <>
        <div className="properties relative flex items-center pl-2 pr-2 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Layout</span>
            <div className="grow border-t text-text"></div>
        </div>

        
        <div className="property-content grid grid-cols-3">
            <div className="x w-full pl-4 pr-4 mt-2 flex gap-2">
                <label className="w-fit font-afacad text-left text-sm">
                X: 
                </label>
                <input 
                type="number" 
                ref={xRef} 
                onChange={(e) => handlePositionChange("x", e.target.value)} 
                className="w-full text-purple-gray -mr-2"
                />
            </div>
            <div className="y w-full pl-4 pr-4 mt-2 flex gap-2">
                <label className="w-fit font-afacad text-left text-sm">
                Y: 
                </label>
                <input 
                type="number" 
                ref={yRef}
                onChange={(e) => handlePositionChange("y", e.target.value)} 
                className="w-full text-purple-gray -mr-2"
                />
            </div>
            <div className="z w-full pl-4 pr-4 mt-2 flex gap-2">
                <label className="w-fit font-afacad text-left text-sm">
                Z: 
                </label>
                <input 
                type="number"
                ref={zRef}
                onChange={(e) => handlePositionChange("z", e.target.value)} 
                className="w-full text-purple-gray -mr-2"
                />
            </div>
        </div>
        </>
    )
}