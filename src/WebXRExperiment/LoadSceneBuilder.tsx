'use client'

import { useEffect, useRef, useState } from "react";
import { FreeCamera, Vector3, HemisphericLight, MeshBuilder, Engine, Scene } from "@babylonjs/core";

export default function App() {
  const reactCanvas = useRef(null);

  const value = "2.00";
  const [widthValue, setWidthValue] = useState(String(value));
  const [heightValue, setHeightValue] = useState(String(value));
  const [depthValue, setDepthValue] = useState(String(value));

  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    const { current: canvas } = reactCanvas;

    const engine = new Engine(canvas, true);
    const scene = new Scene(engine);

    const camera = new FreeCamera("camera1", new Vector3(0, 5, -10), scene);
    camera.setTarget(Vector3.Zero());
    camera.attachControl(canvas, true);

    const light = new HemisphericLight("light1", new Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    const box = MeshBuilder.CreateBox("box", { width: parseFloat(widthValue), height: parseFloat(heightValue), depth: parseFloat(depthValue) }, scene);
    console.log("Created box with size:", { width: parseFloat(widthValue), height: parseFloat(heightValue), depth: parseFloat(depthValue) });
    box.position.y = 1;

    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
      engine.dispose();
    };
  }, [widthValue, heightValue, depthValue]);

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
      </div>
    </div>

    <div className="absolute top-0 left-0 z-0">
      <canvas ref={reactCanvas} className="w-svw h-svh" />
    </div>
    </>
  );
};