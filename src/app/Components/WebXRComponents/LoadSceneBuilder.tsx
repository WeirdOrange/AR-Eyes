'use client'

import { useEffect, useRef } from "react";
import { SceneManager } from "./SceneManager.ts";
import { useEditorStore } from "./SceneStore.ts";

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

  const selectedId = useEditorStore((state) => state.selectedMesh);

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

    <div className="absolute top-4 right-4 z-100 bg-white p-4 rounded-lg shadow-lg min-w-64 text-black border-2 border-gray-200">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h2 className="text-xl font-bold">Properties</h2>
        <button className="text-red-500 hover:text-red-700 font-bold px-2">
          X
        </button>
      </div>

      {selectedId && (
        <div className="flex flex-col gap-2 text-sm">
          <p><span className="font-semibold text-gray-600">Name:</span> {selectedId.id}</p>
          <p><span className="font-semibold text-gray-600">X Coordinate:</span> {selectedId.position.x}</p>
          <p><span className="font-semibold text-gray-600">Y Coordinate:</span> {selectedId.position.y}</p>
          <button 
              onClick={() => managerRef.current?.deleteSelectedMesh()}
              style={{ color: "red" }}
            >
              Delete Mesh
          </button>
        </div>
      )}
    </div>
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>

    </>
  );
};