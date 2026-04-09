'use client'
import "./App.css";
import React, { useEffect, useRef } from "react";
import { FreeCamera, Vector3, HemisphericLight, MeshBuilder, Engine, Scene } from "@babylonjs/core";
import SceneComponent from 'babylonjs-hook';

let box: any = null;

export default function App() {
  const reactCanvas = useRef(null);
  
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

    box = MeshBuilder.CreateBox("box", { size: 2 }, scene);
    box.position.y = 1;

    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
      engine.dispose();
    };
  }, []);

  return (
    <canvas ref={reactCanvas} style={{ width: "100%", height: "100vh" }} />
  );
};