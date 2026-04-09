// import React from "react";
// import { FreeCamera, Vector3, HemisphericLight, MeshBuilder } from "@babylonjs/core";
// // import SceneComponent from "./SceneComponent"; // uses above component in same directory
// import SceneComponent from 'babylonjs-hook'; // if you install 'babylonjs-hook' NPM.
// import "../App.css";

// export default function LoadSceneBuilder() {
    
//     const xr = scene.createDefaultXRExperienceAsync();
//     var createScene = async function () {
//     var scene = new BABYLON.Scene(engine);
//     var camera = new BABYLON.FreeCamera("camera1", new BABYLON.Vector3(0, 5, -10), scene);
//     camera.setTarget(BABYLON.Vector3.Zero());
//     camera.attachControl(canvas, true);
//     var light = new BABYLON.HemisphericLight("light1", new BABYLON.Vector3(0, 1, 0), scene);
//     light.intensity = 0.7;
//     var sphere = BABYLON.MeshBuilder.CreateSphere("sphere1", { segments: 16, diameter: 2 }, scene);
//     sphere.position.y = 1;

//     const env = scene.createDefaultEnvironment();

//     // here we add XR support
//     const xr = await scene.createDefaultXRExperienceAsync({
//         floorMeshes: [env.ground],
//     });

//     return scene;
//     };