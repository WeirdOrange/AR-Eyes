'use client'

import { useEffect, useRef, useState } from "react";
import { FreeCamera, FlyCamera, ArcRotateCamera,
  Vector3,
  HemisphericLight, 
  MeshBuilder, Mesh, 
  Engine, Scene, 
  ActionManager,
  ExecuteCodeAction} from "@babylonjs/core";
import type { Nullable } from "@babylonjs/core/types";

export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export default function App() {
  const reactCanvas = useRef(null);
  const sceneRef = useRef<Nullable<Scene>>(null);

  const value = "2.00";
  const [widthValue, setWidthValue] = useState(String(value));
  const [heightValue, setHeightValue] = useState(String(value));
  const [depthValue, setDepthValue] = useState(String(value));
  const [positionValue, setPositionValue] = useState(1);

  const selectedObject = useRef<Nullable<Mesh>>(null);

  // List of Objects created in scene
  const [objectCount, setObjectCount] = useState(1);
  const [allSceneObjects, setAllSceneObjects] = useState<Nullable<Mesh>[]>([]);
    
  // Setup click behavior for meshes
  const behaviorClick = (object: Mesh) => {
    object.actionManager = new ActionManager(object.getScene());
    object.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPickTrigger, function () {
        console.log("Mesh clicked:", object.name);
        selectedObject.current = object;
      })
    );
    
    // Example: Change color on click
    object.material?.dispose();
  };

  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;

    const engine = new Engine(reactCanvas.current, true);
    const scene = new Scene(engine);
    // Store scene in ref for access in other functions
    sceneRef.current = scene;

    const camera = new FlyCamera("camera1", new Vector3(0, 5, -10), scene);
    camera.setTarget(Vector3.Zero());
    camera.attachControl(reactCanvas.current);

    const light = new HemisphericLight("light1", new Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    const ground = MeshBuilder.CreateGround("ground1", { width: 20, height: 20 }, scene);
    ground.position.y = -0.5;

    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
      engine.dispose();
    };
  }, []);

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
      newObject.position.y = positionValue;

      behaviorClick(newObject);

      setAllSceneObjects([...allSceneObjects, newObject]);
      setObjectCount(objectCount + 1);
      console.log(`Created Object: box-${newID}`, newObject);
    };
  };

  return (
    <>
    <div className="relative z-2">
      <div className="w-20 m-4">
        <input 
        type="text" 
        inputMode='decimal'
        placeholder='e.g 0, 10, 12...' 
        value={widthValue}
        onChange={(e) => setWidthValue(e.target.value || "0.00")}
        className='w-full rounded-lg border-2 border-border bg-container-bg 
        text-text px-4 py-2 mb-4' />
        <input 
        type="text" 
        inputMode='decimal'
        pattern='[0-9]*?[.]?[0-9]+'
        step={"0.01"}
        placeholder='e.g 0, 10, 12...' 
        value={heightValue}
        onChange={(e) => setHeightValue(e.target.value || "0.00")}
        className='w-full rounded-lg border-2 border-border bg-container-bg 
        text-text px-4 py-2 mb-4' />
        <input 
        type="text" 
        inputMode='decimal'
        pattern='[0-9]*?[.]?[0-9]+'
        step={"0.01"}
        placeholder='e.g 0, 10, 12...' 
        value={depthValue}
        onChange={(e) => setDepthValue(e.target.value || "0.00")}
        className='w-full rounded-lg border-2 border-border bg-container-bg 
        text-text px-4 py-2 mb-4' />
        
        <input type="button" value="add" 
        onClick={() => {
          console.log("add button clicked");
          handleAddObject();
        }}
        className='w-full rounded-lg bg-green-500
        text-accent px-4 py-2 mb-4' />
      </div>
    </div>

    <div className="absolute top-0 left-0 z-0">
      <canvas ref={reactCanvas} className="w-svw h-svh" />
    </div>
    </>
  );
};