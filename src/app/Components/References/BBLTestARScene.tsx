'use client'

import { useEffect, useRef, useState } from "react";
import { Color3, MeshBuilder, StandardMaterial, Vector3, WebXRBackgroundRemover, WebXRDefaultExperience, WebXRFeatureName, WebXRHitTest, type IWebXRHitResult } from "@babylonjs/core";

import { ARSceneManager } from "../WebXRComponents/SceneManager.ts";
import { AddMeshObjCommand } from "../WebXRComponents/Command.ts";
import { UseHistoryStore } from "..//WebXRComponents/SceneStore";

import ShowObjectProperty from "..//WebXRComponents/ObjectProperty.tsx";
import { Sidebar } from "../SceneSidebar.tsx";
import { RotationSlider } from "../WebXRComponents/RotationSlider.tsx";

export type objectProps = {
  itemID: string;
  type: string;
  width: number;
  height: number;
  depth?: number;
};

export default function BabylonARScene() {
  const reactCanvas = useRef(null);
  const managerRef = useRef<ARSceneManager|null>(null);


  // Setup Basic Babylon Scene and Engine
  useEffect(() => {
    if (!reactCanvas.current) return;

    managerRef.current = new ARSceneManager(reactCanvas.current);

    let xrHelper: WebXRDefaultExperience;
    const initXR = async () => {
        try {
            if (managerRef.current) {
                xrHelper = await managerRef.current.scene.createDefaultXRExperienceAsync({
                    uiOptions: {
                        sessionMode: "immersive-ar",
                        referenceSpaceType: "local-floor"
                    },
                    optionalFeatures: true
                });
                const backgroundRemover = xrHelper.baseExperience.featuresManager.enableFeature(
                    WebXRBackgroundRemover, 
                    "latest"
                );

                const featuresManager = xrHelper.baseExperience.featuresManager;

                // Ring Marker for hit-test placement
                const marker = MeshBuilder.CreateDisc("marker", {radius: 0.5, tessellation:12}, managerRef.current.scene);
                const markerMaterial = new StandardMaterial("markerMat", managerRef.current.scene);
                markerMaterial.diffuseColor = new Color3(0,1,0);
                marker.material = markerMaterial;
                marker.isVisible = false;
                
                const hitTestFeature = featuresManager.enableFeature(
                    WebXRFeatureName.HIT_TEST,
                    'latest',
                    { entityTypes: ["plane"]}
                ) as WebXRHitTest;

                let lastHitResult: IWebXRHitResult | null = null;
                hitTestFeature.onHitTestResultObservable.add((results) => {
                    if (results.length > 0) {
                        // surface detected
                        marker.isVisible = true;
                        lastHitResult = results[0];

                        marker.position.copyFrom(lastHitResult.position);
                        if (lastHitResult.rotationQuaternion) {
                            marker.rotationQuaternion = lastHitResult.rotationQuaternion;
                        }
                    } else {
                        marker.isVisible = false;
                        lastHitResult = null;
                    }
                });

                // Drop Mesh on Mobile Screen Tap
                xrHelper.baseExperience.sessionManager.onXRFrameObservable.add(() => {

                });

                managerRef.current.scene.onPointerDown = (evt, pickInfo) => {
                    if (xrHelper?.baseExperience.state === 2 && lastHitResult && marker.isVisible) {
                        const box = MeshBuilder.CreateBox("droppedBox", {size:0.1}, managerRef.current?.scene);
                        box.position.copyFrom(lastHitResult.position);

                        const boxMat = new StandardMaterial("boxMat", managerRef.current?.scene);
                        boxMat.diffuseColor = Color3.Random();
                        box.material = boxMat;
                    }
                }

                console.log("WebXR AR successfully initialized.");
            }
        } catch (error) {
            console.log("WebXR AR not supported or initialization failed: ", error)
        }
    }

    initXR();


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
    
    <div className="absolute top-0 left-0 z-0 w-full h-full">
      <canvas ref={reactCanvas} className="w-full h-full block outline-none" />
    </div>

    <RotationSlider manager={managerRef.current} />
    </>
  );
};