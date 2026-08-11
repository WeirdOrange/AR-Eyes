'use client'

import { useEffect, useRef, useState } from "react";
import { 
  Vector3,
  HemisphericLight, 
  MeshBuilder,
  Engine, Scene, 
  AbstractMesh,
  UniversalCamera,
  GizmoManager,
  ArcRotateCamera,
  PointerDragBehavior,
} from "@babylonjs/core";
import type { Nullable } from "@babylonjs/core/types";
import { behaviorClick, behaviorDrag, behaviorDoubleClick, SceneBuilderInput } from "./SceneBehaviors";
import ShowObjectProperty from "./ObjectProperty";
import { setupCameraControls } from "./BBLCamera";

export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export default function SceneBuilderLoader() {
  const reactCanvas = useRef(null);
  const sceneRef = useRef<Nullable<Scene>>(null);

  // Temp Mesh Settings
  const value = "2.00";
  const [widthValue, setWidthValue] = useState(String(value));
  const [heightValue, setHeightValue] = useState(String(value));
  const [depthValue, setDepthValue] = useState(String(value));
  const [positionValue, setPositionValue] = useState(1);

  // List of Objects created in scene
  const [objectCount, setObjectCount] = useState(1);
  const [selectedMesh, setSelectedMesh] = useState<Nullable<AbstractMesh>>(null);
  
  const handleAddObject = () => {
    if (sceneRef.current) {
      const newID = (objectCount + 1).toString();

      // Create new objects
      const newObject = MeshBuilder.CreateBox(
        `box-${newID}`,
        {
          width: parseFloat(widthValue), 
          height: parseFloat(heightValue), 
          depth: parseFloat(depthValue) 
        }, sceneRef.current
      );

      setPositionValue(positionValue * 2);
      newObject.position.x = positionValue;
      newObject.position.y = 1;

      const pointerDragBehavior = new PointerDragBehavior({
          dragPlaneNormal: new Vector3(0,1,0)
      })
      newObject.addBehavior(pointerDragBehavior)

      setObjectCount(objectCount + 1);
      console.log(`Created Object: box-${newID}`, newObject);
    };
  };


  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;

    const engine = new Engine(reactCanvas.current, true);
    const scene = new Scene(engine);
    // Store scene in ref for access in other functions
    sceneRef.current = scene;
    const inputManager = new SceneBuilderInput(scene);
    inputManager.attachControl();
    setSelectedMesh(inputManager._selectedMesh)

    const universalCamera = new UniversalCamera("camera", new Vector3(0, 5, -10), scene);
    universalCamera.attachControl(reactCanvas.current);
    setupCameraControls(universalCamera)

    const light = new HemisphericLight("light1", new Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    const ground1 = MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
    ground1.position.y = -0;


    // Scene Settings
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === reactCanvas.current) {
          engine.resize();
        }
      }
    })
    resizeObserver.observe(reactCanvas.current);

    scene.onDisposeObservable.add(() => {
      inputManager.detachControl();
    });

    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
      resizeObserver.disconnect();
      engine.dispose();
    };
  }, []);

  return (
    <>
    <div className="relative z-2">
      <div className="w-20 m-4">
        <input 
        type="text" inputMode='decimal'
        placeholder='e.g 0, 10, 12...' 
        value={widthValue}
        onChange={(e) => setWidthValue(e.target.value || "0.00")}
        className='w-full rounded-lg border-2 border-blue-periwinkle bg-titan-white text-text px-4 py-2 mb-4' />
        <input 
        type="text" inputMode='decimal'
        pattern='[0-9]*?[.]?[0-9]+'
        step={"0.01"}
        placeholder='e.g 0, 10, 12...' 
        value={heightValue}
        onChange={(e) => setHeightValue(e.target.value || "0.00")}
        className='w-full rounded-lg border-2 border-blue-periwinkle bg-titan-white text-text px-4 py-2 mb-4' />
        <input 
        type="text" 
        inputMode='decimal'
        pattern='[0-9]*?[.]?[0-9]+'
        step={"0.01"}
        placeholder='e.g 0, 10, 12...' 
        value={depthValue}
        onChange={(e) => setDepthValue(e.target.value || "0.00")}
        className='w-full rounded-lg border-2 border-blue-periwinkle bg-titan-white text-text px-4 py-2 mb-4' />
        
        <input type="button" 
        value="add" 
        onClick={handleAddObject}
        className='w-full rounded-lg bg-green-500
        text-light-white px-4 py-2 mb-4' />
      </div>
    </div>

    <div className="absolute top-4 right-4 z-100 bg-white p-4 rounded-lg shadow-lg min-w-64 text-black border-2 border-gray-200">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h2 className="text-xl font-bold">Properties</h2>
        <button className="text-red-500 hover:text-red-700 font-bold px-2">
          X
        </button>
      </div>

      {selectedMesh && (
        <div className="flex flex-col gap-2 text-sm">
          <p><span className="font-semibold text-gray-600">Name:</span> {selectedMesh.name}</p>
          <p><span className="font-semibold text-gray-600">Pos X:</span> {selectedMesh.position.x.toFixed(2)}</p>
          <p><span className="font-semibold text-gray-600">Pos Y:</span> {selectedMesh.position.y.toFixed(2)}</p>
          <p><span className="font-semibold text-gray-600">Pos Z:</span> {selectedMesh.position.z.toFixed(2)}</p>
        </div>
      )}
    </div>
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      
      {/* {selectedMesh && (
        <>
        hello?
          <div className="w-120 h-60 absolute z-100"> pen pineapple apple pen</div>
          <ShowObjectProperty 
            selectedMesh={selectedMesh} 
            onClose={handleCloseProperties} 
          /> 
        </>
      )} */}
      <canvas ref={reactCanvas} className="w-full h-full block" />
    </div>

    </>
  );
};