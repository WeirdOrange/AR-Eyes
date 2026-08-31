import { useEffect, useRef } from "react";
import { useEditorStore, UseHistoryStore, useSceneStore } from "../SceneStore";
import { SceneManager } from "../SceneManager";
import { RemoveMeshObjCommand } from "../Command";

import { Mesh1LayoutProperty } from "./Mesh1Layout";
import { Mesh2AppearanceProperty } from "./Mesh2Size";

export type SceneComponentProp = {
  manager: SceneManager | null;
};

export default function ShowObjectProperty({ manager }: SceneComponentProp) {
  // If no mesh is selected, don't render the box at all
  const selectedMeshId = useEditorStore((state) => state.selectedMeshId);

  const opacRef = useRef<HTMLInputElement>(null);

  const handlePositionChange = (axis: "x" | "y" | "z", value: string) => {
    if (!manager || !selectedMeshId) return;

    const selectedMesh = manager.scene.getMeshById(selectedMeshId)
    const parsedValue = parseFloat(value);
    if (!isNaN(parsedValue) && selectedMesh) {
      selectedMesh.position[axis] = parsedValue;
    }
  };

  // const handleSizeChange = (axis: "x" | "y" | "z", value: string) => {
  //   if (!manager || !selectedMeshId) return;

  //   const selectedMesh = manager.scene.getMeshById(selectedMeshId)
  //   const parsedValue = parseFloat(value);
  //   if (!isNaN(parsedValue) && selectedMesh) {
  //     selectedMesh.scaling[axis] = parsedValue;
  //   }
  // }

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
    manager.showGizmoMode(selectedMeshId, enabledSceneTool);

  },[manager, selectedMeshId, enabledSceneTool]);


  return (
    <>
    {selectedMeshId && (
    <div className="absolute flex flex-col z-100 w-1/3 md:w-1/5 h-[96%] right-4 top-4 bg-steel-gray overflow-hidden rounded-xl">
      <h2 className="pt-3 font-afacad">Properties</h2>
      <div className="flex flex-col gap-2 text-sm overflow-y-auto overflow-x-hidden
        [&::-webkit-scrollbar]:w-1
        [&::-webkit-scrollbar-track]:rounded-full
        [&::-webkit-scrollbar-track]:bg-transparent
        [&::-webkit-scrollbar-thumb]:rounded-full
        [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb">

        <div className="bg-trendy-blue mt-2 ml-4 mr-4 h-24 rounded-md">

        </div>
        <h3 className="text-sm -mb-1 text-text font-afacad text-right pr-4">{selectedMeshId}</h3>

        <div className="w-auto h-[62vh] mb-4">
          <Mesh1LayoutProperty manager={manager} />
          <Mesh2AppearanceProperty manager={manager} />
            
          <div className="appearance relative flex items-center pl-2 pr-2 mt-4 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Appearance</span>
            <div className="grow border-t text-text"></div>
          </div>

          <div className="opacity w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              Opacity: 
            </label>
            <input 
              type="number" 
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>
          <div className="something w-full pl-4 pr-4 mt-2 flex gap-2">
            <label className="w-full font-afacad text-left text-sm">
              X: 
            </label>
            <input 
              type="number" 
               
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
               
              onChange={(e) => handlePositionChange("x", e.target.value)} 
              className="w-auto text-purple-gray"
            />
          </div>


          <div className="whitespace h-16"></div>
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