import { useEffect, useRef } from "react";
import { useEditorStore, UseHistoryStore } from "./SceneStore";
import { SceneManager } from "./SceneManager";
import { RemoveMeshObjCommand } from "./Command";

export type SceneComponentProp = {
  manager: SceneManager | null;
};

export default function ShowObjectProperty({ manager }: SceneComponentProp) {
  // If no mesh is selected, don't render the box at all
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

  const executeCommand = UseHistoryStore((state) => state.executeCommand);
  const handleDeleteMesh = () => {
    if (selectedMeshId && manager) {
      const delMesh = new RemoveMeshObjCommand(selectedMeshId);
  
      executeCommand(delMesh, manager);
    }
  }


  useEffect(() => {
    if (!manager) return;
    if (!selectedMeshId) return manager.showGizmoAttachment(selectedMeshId);
    const selectedMesh = manager.scene.getMeshById(selectedMeshId);
    if (!selectedMesh) return;

    // Add GizmoManager to Selected Mesh
    manager.showGizmoAttachment(selectedMeshId);

    let animationFrameId: number;

    const updateUI = () => {
      if (xRef.current && yRef.current && zRef.current) {
        if (document.activeElement !== xRef.current) {
          xRef.current.value = selectedMesh.position.x.toFixed(2);
        }
        if (document.activeElement !== yRef.current) {
          yRef.current.value = selectedMesh.position.y.toFixed(2);
        }
        if (document.activeElement !== zRef.current) {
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
    {selectedMeshId && (
    <div className="absolute z-100 w-1/6 h-[96%] right-4 top-4 bg-dark-gray overflow-hidden">
      <div className="flex flex-col gap-2 text-sm">
        <h2>Properties</h2>
        <h3 className="text-xs font-barlow">{selectedMeshId}</h3>

        <label>
          X: 
          <input 
            type="number" 
            ref={xRef} 
            onChange={(e) => handlePositionChange("x", e.target.value)} 
          />
        </label>
        <label>
          Y: 
          <input 
            type="number" 
            ref={yRef} 
            onChange={(e) => handlePositionChange("y", e.target.value)} 
          />
        </label>
        <label>
          Z: 
          <input 
            type="number" 
            ref={zRef} 
            onChange={(e) => handlePositionChange("z", e.target.value)} 
          />
        </label>
        <button 
            onClick={() => handleDeleteMesh()}
            className="bg-red-400 m-4 h-12 hover:bg-red-800"
          >
            Delete Mesh
        </button>
      </div>
    </div>
    )}
    </>
  );
}