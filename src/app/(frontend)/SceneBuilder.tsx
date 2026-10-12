/* eslint-disable react-hooks/refs */
import { useEffect, useRef, useState } from "react";

import { SceneManager } from "../Components/WebXRComponents/SceneManager.ts";

import ShowObjectProperty from "../Components/WebXRComponents/ObjectProperty/ObjectProperty.tsx";
import { Sidebar } from "../Components/WebXRComponents/SceneSidebar.tsx";
import { ToolsTab } from "../Components/WebXRComponents/ToolTab.tsx";
import FloorPlanEditor from "../Components/FloorPlanner/FloorPlanCanvas.tsx";
import { v4 as uuidv4 } from 'uuid';
import { supabase } from "../../api/Supabase.ts";
import { useAutoSave } from "../Components/WebXRComponents/AutoSaving.ts";
import type { Session } from "@supabase/supabase-js";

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
  const [activeSceneId, setActiveSceneId] = useState<SceneManager | null>(null);
  const [isSceneReady, setIsSceneReady] = useState<boolean>(false);

  const [isDrawing, setisDrawing] = useState<boolean>(false);
  const handle2DCanvas = (val: boolean) => {
    setisDrawing(val);
    console.log(managerRef.current?.scene.meshes)
  }
  const handleisDrawing = () => {
    setisDrawing(!isDrawing)
    console.log("isDrawing? ", isDrawing)
  }
  
  const [session, setSession] = useState<Session | null>(null);
  const handleAuth = async () => {
    const {data: {session}, error: sessionError} = await supabase.auth.getSession();
    if (sessionError) return console.error("You must sign in to make your own scene", sessionError);
    setSession(session);
  }

  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;
    handleAuth();

    managerRef.current = new SceneManager(reactCanvas.current);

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

  const sceneId = uuidv4();
  const userId = session?.user.id || null;

  useAutoSave(
    managerRef.current, 
    sceneId, 
    userId, 
    (newSceneId) => {
      setActiveSceneId(newSceneId);
      window.history.replaceState(null, "", `/editor/${newSceneId}`);
    }, 
    30000,
    session?.access_token
  )

  return (
    <>
    <Sidebar manager={managerRef.current} />

    <ShowObjectProperty manager={managerRef.current} />

    <div className="absolute right-8 top-2 z-101">
      <button onClick={() => handleisDrawing()}>{isDrawing ? (<p>3D</p>) : (<p>2D</p>) }</button>
      {isDrawing && isSceneReady && (
        <FloorPlanEditor manager={managerRef.current} isDrawingRef={isDrawing} setisDrawingRef={handle2DCanvas}/>
      )}
    </div>
    
    {isSceneReady && (
      <ToolsTab manager={managerRef.current}/>
    )}
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>
    </>
  );
};