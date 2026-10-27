/* eslint-disable react-hooks/refs */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { startTour } from "../Components/Tours/Tours";
import { FiHelpCircle } from "react-icons/fi";
import { FiSettings } from "react-icons/fi";
import { WebXRSessionManager } from "@babylonjs/core";
import { v4 as uuidv4 } from 'uuid';
 
import { supabase } from "../../api/Supabase.ts";
import type { Session } from "@supabase/supabase-js";

import { SceneManager } from "../Components/WebXRComponents/SceneManager.ts";
import type { SceneMode } from "../Components/WebXRComponents/SceneObject.ts";

import {
  useEditorStore, UseHistoryStore,
  useSceneMetaStore, useViewPointStore,
  type Visibility,
} from "../Components/WebXRComponents/SceneStore.ts";
import { useAutoSave } from "../Components/WebXRComponents/AutoSaving.ts";
import { deserializeSceneData } from "../Components/WebXRComponents/DeserealizeScene.ts";
import { useFloorPlanStore } from "../Components/FloorPlanner/FloorPlanStore.ts";
 
import { Sidebar } from "../Components/WebXRComponents/SceneSidebar.tsx";
import { ToolsTab } from "../Components/WebXRComponents/ToolTab.tsx";
import FloorPlanEditor from "../Components/FloorPlanner/FloorPlanCanvas.tsx";
import { useSceneShortcuts } from "../Components/WebXRComponents/UseSceneShortcuts.ts";
import { SettingsDialog } from "../Components/WebXRComponents/SettingsDialog.tsx";
import { QuickColorBar } from "../Components/WebXRComponents/ObjectProperty/QuickColorBar.tsx";

import ShowObjectProperty from "../Components/WebXRComponents/ObjectProperty/ObjectProperty.tsx";
import { ShareDialog, editorPath } from "../Components/WebXRComponents/ShareDialog.tsx";
import { ViewerBar } from "../Components/WebXRComponents/Viewbar.tsx";
import { ViewpointBar } from "../Components/WebXRComponents/ViewPointPanel.tsx";


export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export interface SceneBuilderPageProps {
  selectedSceneId?: string;
  mode?: SceneMode;
}

const toVisibility = (raw: unknown): Visibility => raw === "public" || raw === "link" || raw === "whitelist" ? raw: "private";

interface Notice {
  text: string;
  signIn?: boolean;
}

export default function SceneBuilderPage({ selectedSceneId, mode = "edit" }: SceneBuilderPageProps) {
  const isEditor = mode === 'edit';
  const reactCanvas = useRef(null);

  const [manager, setManager] = useState<SceneManager | null>(null);
  const [activeSceneId] = useState<string>(() => selectedSceneId || uuidv4());
  const [isSceneReady, setIsSceneReady] = useState<boolean>(false);
  const location = useLocation();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [shareOpen, setShareOpen] = useState<boolean>(false);
 
  const [isDrawing, setisDrawing] = useState<boolean>(false);
  
  const [initialViewpointId, setInitialViewpointId] = useState<string | null>(null);
  const [arSupported, setArSupported] = useState(false);
  useEffect(() => {
      WebXRSessionManager.IsSessionSupportedAsync("immersive-ar").then(setArSupported).catch(() => {});
  }, []);

  const [session, setSession] = useState<Session | null>(null);
  const handleAuth = async (): Promise<Session | null> => {
    const {data: {session}, error: sessionError} = await supabase.auth.getSession();

    if (sessionError) {
      console.error("Could not read your session", sessionError);
      return null;
    }
    setSession(session);
    return session;
  }

  const userId = session?.user.id ?? null;
  const {saveNow} = useAutoSave(
    manager, 
    activeSceneId, 
    isEditor ? userId : null, 
    {accessToken: session?.access_token}
  );

  const saveStatus = useSceneMetaStore((s) => s.saveStatus);
  const canSave = useSceneMetaStore((s) => s.canSave);
  const ownerId = useSceneMetaStore((s) => s.ownerId);

  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;
    let isMounted = true;
    useFloorPlanStore.getState().reset();
    const meta = useSceneMetaStore.getState();
    meta.reset();
    
    const sceneManager = new SceneManager(reactCanvas.current, mode);
    setManager(sceneManager);

    const initializeAndLoadScene = async () => {
      const authSession = await handleAuth();
      if (!isMounted) return;

      let loadedOk = true;
      let sceneOwnerId: string | null = authSession?.user.id ?? null;

      if (selectedSceneId) {
        try {
          const { data, error } = isEditor
            ? await supabase.from("scenes").select("*").eq("id", selectedSceneId).single()
            : await supabase.rpc("get_shared_scene", { p_id: selectedSceneId }).single();

          if (error) throw error;
          if (!isMounted) return;

          sceneOwnerId = (data).user_id ?? null;
          useSceneMetaStore.getState().setMeta({
            title: (data).name ?? "Untitled Scene",
            description: (data).description ?? "",
            visibility: toVisibility((data).visibility),
            ownerId: sceneOwnerId,
          })

          if (data?.scene_data) {
            await deserializeSceneData(sceneManager, data.scene_data);
            if (!isMounted) return;

            const { viewpoints, startId } = useViewPointStore.getState();
            const wantedId = new URLSearchParams(window.location.search).get("vp");
            const start = viewpoints.find((v) => v.id === wantedId) ?? viewpoints.find((v) => v.id === startId);
            if (start) {
                sceneManager.applyViewpoint(start, false);
                setInitialViewpointId(start.id);
            }
          }
        } catch (error) {
          loadedOk = false;
          console.error("Failed to load existing scene: ", error);
          if (isMounted) {
            setNotice(isEditor
              ? { text: "Couldn't load this scene, so saving is turned off to protect it." }
              : {
                  text: authSession
                    ? "This scene isn't available. It may have been deleted, or it isn't shared with your account."
                    : "This scene isn't available. If it was shared with you, sign in with the email it was shared to.",
                  signIn: !authSession,
                });
          }
        }
      } else {
        useSceneMetaStore.getState().setMeta({ ownerId: sceneOwnerId });
      }
      if (!isMounted) return;

      if (sceneOwnerId) {
        supabase.from("public_profiles")
          .select("id, name, avatar_url")
          .eq("id", sceneOwnerId)
          .maybeSingle()
          .then(({data: p}) => {
            if (!isMounted || !p) return;
            useSceneMetaStore.getState().setMeta({
              owner: {
                name: p.name ?? "Unknown",
                avatarUrl: p.avatar_url ?? null,
              }
            })
          })
      }

      const isOwner = !!authSession && sceneOwnerId === authSession.user.id;
      useSceneMetaStore.getState().setMeta({ canSave: isEditor && loadedOk && isOwner });

      if (isEditor && loadedOk) {
        if (!authSession) setNotice({ text: "Sign in to save your scene. Changes are only kept in this tab.", signIn: true });
        else if (!isOwner) setNotice({ text: "You don't own this scene, your changes would not be saved." });
      }

      sceneManager.scene.executeWhenReady(() => {
        if (isMounted) setIsSceneReady(true);
      });
    }

    initializeAndLoadScene();

    const handleResize = () => sceneManager.engine.resize();
    window.addEventListener("resize", handleResize)
    
    startTour(isEditor ? "scene-editor" : "scene-viewer", {force: isSceneReady});

    return () => {
      isMounted = false;
      window.removeEventListener("resize", handleResize);
      sceneManager.dispose();
      setManager(null);
      setIsSceneReady(false);
 
      UseHistoryStore.getState().clearHistory();
      useEditorStore.getState().setSelectedMeshId(null);
      useSceneMetaStore.getState().reset();
      useViewPointStore.getState().reset();
      useFloorPlanStore.getState().reset();
    };
  }, []); // Note to self: DO NOT ADD ANYTHING HERE TO MAKE IT LOAD AGAIN


  useEffect(() => {
    if (isEditor && !selectedSceneId && saveStatus === "saved") {
      window.history.replaceState(window.history.state, "", editorPath(activeSceneId))
    }
  }, [isEditor, selectedSceneId, saveStatus, activeSceneId]);

  const saveLabel =
    saveStatus === "saving" ? "Saving…" :
    saveStatus === "saved" ? "Saved" :
    saveStatus === "error" ? "Not saved" : "";

    const [settingsOpen, setSettingsOpen] = useState(false);
    const closeSettings = useCallback(() => setSettingsOpen(false), []);

    useSceneShortcuts({
      manager,
      userId: isEditor ? userId : null,
      enabled: !shareOpen && !settingsOpen,            // typing in a dialog must not trigger scene actions
      sceneActionsEnabled: isSceneReady && !isDrawing, // the floor plan editor owns the keyboard while open
      onToggleFloorPlan: () => { if (isEditor) setisDrawing((p) => !p); },
      onOpenSettings: () => setSettingsOpen(true),
    });

  return (
    <>
    {isEditor && <Sidebar manager={manager} userId={userId} ready={isSceneReady} />}
 
    {!isEditor && (
      <div data-tour="viewer-bar" id="xr-overlay" className="pointer-events-none absolute inset-0 z-20 [&>*]:pointer-events-auto">
        <ViewerBar editHref={userId && userId === ownerId ? editorPath(activeSceneId) : undefined} />
        <ViewpointBar manager={manager} initialId={initialViewpointId} />
        {arSupported && isSceneReady && (
            <button
                onClick={() => void manager?.enterAR()}
                className="absolute bottom-24 w-full h-full left-1/2 -translate-x-1/2 rounded-full bg-dark-gray px-5 py-2 text-sm text-light-white shadow"
            >
                View in AR
            </button>
        )}
    </div>
    )}
    {!isEditor && <div data-tour="viewpoint-bar"><ViewpointBar manager={manager} /></div>}
 
    {/* Editor: properties panel. Viewer: read-only info sheet. */}
    <ShowObjectProperty manager={manager} />
    {isEditor && isSceneReady && <QuickColorBar manager={manager} />}
 
    {isEditor && (
      <>
        <div className="absolute right-12 top-2 z-101 flex items-center gap-4 font-barlow border-">
          <div data-tour="save-status">
            {saveLabel && <span className="text-sm font-dm text-dark-gray" role="status">{saveLabel}</span>}
            <button
              onClick={() => setShareOpen(true)}
              disabled={!canSave}
              title={canSave ? "Share this scene" : "Sign in as the owner to share"}
              className="rounded-md bg-dark-gray text-light-white px-3 py-1 text-xs disabled:opacity-40 border-2 border-gray"
            >
              Share
            </button>
          </div>
          
          <ShareDialog
            data-tour="share-btn"
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            sceneId={activeSceneId}
            saveNow={saveNow}
          />
          <button
            data-tour="settings-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            title="Settings (Ctrl+,)"
            className={`rounded-md bg-dark-gray p-1.5 text-light-white border-2 border-gray`}
          >
            <FiSettings />
          </button>

          <SettingsDialog open={settingsOpen} onClose={closeSettings} showShortcuts={isEditor} />
          
          <div data-tour="toggle-2d" className="rounded-md px-3 py-1 bg-dark-gray text-sm border-2 border-gray">
            <button onClick={() => setisDrawing((prev) => !prev)}>{isDrawing ? (<p>Back to 3D</p>) : (<p>Floor Plan Canvas</p>) }</button>
            {isDrawing && isSceneReady && (
              <FloorPlanEditor manager={manager} userId={userId} onClose={() => setisDrawing(false)} />
            )}
          </div>
        </div>
      </>
    )}
    
    <div className="absolute left-4 bottom-4 z-101 flex items-center">
      <button
        onClick={() => startTour(isEditor ? "scene-editor" : "scene-viewer", { force: true })}
        aria-label="Show tutorial"
        title="Show tutorial"
        className="rounded-md bg-dark-gray p-1.5 text-light-white"
      >
        <FiHelpCircle />
      </button>
    </div>
    
 
    {isEditor && isSceneReady && (
      <ToolsTab manager={manager} userId={userId} />
    )}
 
    {notice && (
      <div
        role="status"
        className="absolute top-2 left-1/2 -translate-x-1/2 z-102 max-w-[90vw] rounded-md bg-light-white text-dark-gray font-dm text-xs px-3 py-2 shadow flex items-center gap-3"
      >
        <span>{notice.text}</span>
        {notice.signIn && (
          <Link to="/auth" state={{ from: location }} className="shrink-0 underline font-bold">Sign in</Link>
        )}
        <button onClick={() => setNotice(null)} aria-label="Dismiss" className="text-base leading-none">×</button>
      </div>
    )}
 
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>
    </>
  );
};