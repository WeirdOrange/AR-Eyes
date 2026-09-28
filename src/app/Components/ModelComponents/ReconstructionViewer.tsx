import { useEffect, useRef } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, Color4, ImportMeshAsync } from '@babylonjs/core';
import "@babylonjs/loaders/SPLAT/splatFileLoader";

// TODO: START CONNECTING INPUT GALLERY TO NODEODM AND START WORKING ON HOW THEY WILL SHOWN
// At home: NodeODM
// At Inti: Output Page / Model Viewing Page

export default function PointCloudViewer({ assetUrl }: { assetUrl: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !assetUrl) return;

    const engine = new Engine(canvasRef.current, true);
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.1, 0.1, 0.1, 1); // Dark grey background

    // Camera
    const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 50, Vector3.Zero(), scene);
    camera.attachControl(canvasRef.current, true);
    camera.wheelPrecision = 50; // Slower zoom for large models

    // Loading Mesh URL
    ImportMeshAsync( assetUrl, scene)
      .then((result) => {
        const pointCloudMesh = result.meshes[0];
        
        camera.setTarget(pointCloudMesh);
        
        // Optional: Increase point size if the cloud looks too sparse
        // pointCloudMesh.material.pointSize = 3; 
      })
      .catch(console.error);

    // 5. Start Render Loop
    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
      engine.dispose();
    };
  }, [assetUrl]);

  return (
    <div className="w-full h-150 border border-gray-300 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full outline-none" />
    </div>
  );
}