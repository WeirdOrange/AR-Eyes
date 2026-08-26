import { useEffect, useRef } from "react";
import { useEditorStore, UseHistoryStore, useSceneStore } from "./SceneStore";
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

  const enabledSceneTool = useSceneStore((state) => state.sceneTool);

  useEffect(() => {
    if (!manager) return;
    if (!selectedMeshId) return manager.showGizmoMode(selectedMeshId, 'none');
    const selectedMesh = manager.scene.getMeshById(selectedMeshId);
    if (!selectedMesh) return;

    // Add GizmoManager to Selected Mesh
    console.log(enabledSceneTool);
    manager.showGizmoMode(selectedMeshId, enabledSceneTool);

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
  },[manager, selectedMeshId, enabledSceneTool]);


  return (
    <>
    {selectedMeshId && (
    <div className="absolute flex flex-col z-100 w-1/3 md:w-1/5 h-[96%] right-4 top-4 bg-steel-gray overflow-hidden rounded-xl">
      <div className="flex flex-col gap-2 text-sm">
        <h2 className="pt-3 font-afacad">Properties</h2>
        <div className="bg-trendy-blue mt-2 ml-4 mr-4 h-24 rounded-md">

        </div>
        <h3 className="text-sm -mb-1 text-text font-afacad text-right pr-4">{selectedMeshId}</h3>

        <div className="w-auto h-[62vh] mb-4 overflow-auto">
          <div className="relative flex items-center pl-2 pr-2 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Properties</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={xRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Y: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("y", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Z: 
            </label>
            <input 
              type="number" 
              onChange={(e) => handlePositionChange("z", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>

            
          <div className="relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={zRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          
          <div className="relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={zRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>

          <div className="relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={zRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          
          <div className="relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={zRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          
          <div className="relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={zRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          
          <div className="relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              ref={yRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
              ref={zRef} 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
        </div>
      </div>
      
      
      <button 
          onClick={() => handleDeleteMesh()}
          className="bg-red-400 h-12 hover:bg-red-800 w-[80%] rounded-xl self-center"
        >
          Delete Mesh
      </button>
    </div>
    )}
    </>
  );
}