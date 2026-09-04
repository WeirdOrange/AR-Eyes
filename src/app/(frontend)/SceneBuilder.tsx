/* eslint-disable react-hooks/refs */
import { useEffect, useRef, useState } from "react";

import { SceneManager } from "../Components/WebXRComponents/SceneManager.ts";

import ShowObjectProperty from "../Components/WebXRComponents/ObjectProperty/ObjectProperty.tsx";
import { Sidebar } from "../Components/WebXRComponents/SceneSidebar.tsx";
import { ToolsTab } from "../Components/WebXRComponents/ToolTab.tsx";

export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export default function SceneBuilderPage() {
  const reactCanvas = useRef(null);
  const managerRef = useRef<SceneManager|null>(null);
  const [isSceneReady, setIsSceneReady] = useState<boolean>(false);

  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;

    managerRef.current = new SceneManager(reactCanvas.current);
    managerRef.current.WebXRHelper().then(() => {
      console.log("WebXR AR successfully initialized.");
    }).catch((error) => {
      console.error("Error initializing WebXR AR:", error);
    });

    managerRef.current.scene.executeWhenReady(() => {
      setIsSceneReady(true);
    });

    const handleResize = () => managerRef.current?.engine.resize();
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize);
      managerRef.current?.dispose();
    };
  }, []); // Note to self: DO NOT ADD ANYTHING HERE TO MAKE IT LOAD AGAIN

  return (
    <>
    <Sidebar manager={managerRef.current} />

    <ShowObjectProperty manager={managerRef.current} />
    
    {isSceneReady && (
      <div className="absolute bottom-0 w-full h-[20%] z-20 flex justify-center">
        <ToolsTab manager={managerRef.current}/>
      </div>
    )}
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>
    </>
  );
};