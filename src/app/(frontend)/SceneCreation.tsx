'use client'

import { useEffect, useRef, useState } from "react";
import { Vector3 } from "@babylonjs/core";

import { SceneManager } from "../Components/WebXRComponents/SceneManager.ts";
import { AddMeshObjCommand } from "../Components/WebXRComponents/Command.ts";
import { UseHistoryStore } from "../Components/WebXRComponents/SceneStore";

import ShowObjectProperty from "../Components/WebXRComponents/ObjectProperty.tsx";
import { Sidebar } from "../Components/SceneSidebar.tsx";
import { RotationSlider } from "../Components/WebXRComponents/RotationSlider.tsx";

export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export default function SceneCreationPage() {
  const reactCanvas = useRef(null);
  const managerRef = useRef<SceneManager|null>(null);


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

  const undoCommand = UseHistoryStore((state) => state.undo);
  const redoCommand = UseHistoryStore((state) => state.redo);

  const executeCommand = UseHistoryStore((state) => state.executeCommand);
  const [counter,setCounter] = useState<number>(0);
  
  const handleAdd = () => {
    if (!managerRef.current) return;
    
    setCounter(counter+1);
    const addMesh = new AddMeshObjCommand(`box-${counter}`,"box", new Vector3(0,1,0), {size: 2})

    executeCommand(addMesh, managerRef.current)
  }


  return (
    <>
    <div className="flex h-full overflow-hidden">
      <Sidebar />
      <div className="relative z-2">
        <div className="w-20 m-4">
          <input type="button" 
          value="add" 
          onClick={() => handleAdd()}
          className='w-full rounded-lg bg-green-500
          text-light-white px-4 py-2 mb-4' />
        </div>
        <div className="w-20 m-4">
          <input type="button" 
          value="Undo" 
          onClick={() => {
            undoCommand(managerRef.current);
            console.log("Undo List: ", [undoCommand]);
            console.log("Redo List: ", [redoCommand]);
          }}
          className='w-full rounded-lg bg-blue-500
          text-light-white px-4 py-2 mb-4' />
        </div>
        <div className="w-20 m-4">
          <input type="button" 
          value="Redo" 
          onClick={() => {
            redoCommand(managerRef.current);
            console.log("Undo List: ", [undoCommand]);
            console.log("Redo List: ", [redoCommand]);
          }}
          className='w-full rounded-lg bg-purple-500
          text-light-white px-4 py-2 mb-4' />
        </div>
      </div>
    </div>

    <ShowObjectProperty manager={managerRef.current} />
    
    <div className="absolute bottom-0 w-full h-[20%] z-20 flex justify-center">
      <div className="w-[50%] h-12 mt-auto bg-dark-gray mb-8 rounded-2xl content-center">
        aa
      </div>
    </div>
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>

    <RotationSlider manager={managerRef.current} />
    </>
  );
};