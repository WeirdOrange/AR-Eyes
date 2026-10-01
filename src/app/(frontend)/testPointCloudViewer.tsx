import { useEffect, useRef } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, Color4, ImportMeshAsync, HemisphericLight, TransformNode } from '@babylonjs/core';
import "@babylonjs/loaders/SPLAT/splatFileLoader";
import { randomUUID } from 'crypto';


export default function PointCloudViewer({ assetUrl }: { assetUrl: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !assetUrl) return;

    const engine = new Engine(canvasRef.current, true);
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.1, 0.1, 0.1, 1); // Dark grey background

    // Camera
    const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 10, Vector3.Zero(), scene);
    camera.attachControl(canvasRef.current, true);
    camera.wheelPrecision = 50; // Slower zoom for large models
    
    // Lighting
    const light = new HemisphericLight("light1", new Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    // Loading Mesh URL
    ImportMeshAsync( assetUrl, scene)
      .then((result) => {
        const masterAnchor = new TransformNode(`{model_${result.meshes[0].name}_${randomUUID()}}`, scene);

        result.meshes.forEach((mesh) => {
            if (!mesh.parent) {
                mesh.parent = masterAnchor;
            }
        });
        
        camera.setTarget(result.meshes[0]);
        console.log("Model loaded:", masterAnchor);
        
        // Optional: Increase point size if the cloud looks too sparse
        // pointCloudMesh.material.pointSize = 3; 
      })
      .catch(console.error);

    const handleResize = () => engine.resize();
    window.addEventListener("resize", handleResize)

    engine.runRenderLoop(() => {
      scene.render();
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      engine.dispose();
    };
  }, [assetUrl]);

  return (
    <div className="w-[95%] h-[80%] border border-gray-300 rounded-lg overflow-hidden justify-self-center">
      <canvas ref={canvasRef} className="w-full h-full outline-none" />
    </div>
  );
}