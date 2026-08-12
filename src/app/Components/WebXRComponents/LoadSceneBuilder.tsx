'use client'

import { useEffect, useRef } from "react";
import { SceneManager } from "./SceneManager.ts";
import { useEditorStore } from "./SceneStore.ts";
import ShowObjectProperty from "./ObjectProperty.tsx";

export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export default function BabylonScene() {
  const reactCanvas = useRef(null);
  const managerRef = useRef<SceneManager|null>(null);

  const selectedId = useEditorStore((state) => state.selectedMeshId);

  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;

    managerRef.current = new SceneManager(reactCanvas.current);

    const handleResize = () => managerRef.current?.engine.resize();
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize);
      managerRef.current?.dispose();
    };
  }, []); // Note to self: DO NOT ADD ANYTHING HERE TO MAKE IT LOAD AGAIN

  return (
    <>
    <div className="relative z-2">
      <div className="w-20 m-4">
        <input type="button" 
        value="add" 
        onClick={() => managerRef.current?.addCube()}
        className='w-full rounded-lg bg-green-500
        text-light-white px-4 py-2 mb-4' />
      </div>
    </div>

    <ShowObjectProperty manager={managerRef.current} />
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>

    </>
  );
};