'use client'

import { useEffect, useRef, useState } from "react";
import { 
  Vector3,
  HemisphericLight, 
  MeshBuilder,
  Engine, Scene, 
  AbstractMesh,
  UniversalCamera,
} from "@babylonjs/core";
import type { Nullable } from "@babylonjs/core/types";
import { behaviorClick, behaviorDrag, behaviorDoubleClick } from "./SceneBehaviors";
import ShowObjectProperty from "./ObjectProperty";
import { setupCameraControls, CustomCameraKeyboard } from "./BBLCamera";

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

      behaviorClick(newObject, () => setSelectedMesh(newObject));
      behaviorDrag(newObject);
      behaviorDoubleClick(newObject);

      setObjectCount(objectCount + 1);
      console.log(`Created Object: box-${newID}`, newObject);
    };
  };

  const handleCloseProperties = () => {
    if (selectedMesh) {
      selectedMesh.renderOutline = false; // Turn off the outline
      setSelectedMesh(null);
    }
  };


  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;

    const engine = new Engine(reactCanvas.current, true);
    const scene = new Scene(engine);
    // Store scene in ref for access in other functions
    sceneRef.current = scene;

    const universalCamera = new UniversalCamera("camera1", new Vector3(0, 5, -10), scene);
    universalCamera.attachControl(reactCanvas.current);
    setupCameraControls(universalCamera)

    const light = new HemisphericLight("light1", new Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    const ground1 = MeshBuilder.CreateGround("ground1", { width: 20, height: 20 }, scene);
    ground1.position.y = -0.5;

    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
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

    <ShowObjectProperty 
      selectedMesh={selectedMesh} 
      onClose={handleCloseProperties} 
    />

    <div className="absolute top-0 left-0 z-0">
      <canvas ref={reactCanvas} className="w-svw h-svh" />
    </div>

    </>
  );
};