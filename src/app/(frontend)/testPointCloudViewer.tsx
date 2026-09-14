import { useEffect, useRef } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, Color4, ImportMeshAsync } from '@babylonjs/core';
import "@babylonjs/loaders/SPLAT/splatFileLoader";


export default function PointCloudViewer({ taskId }: { taskId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !taskId) return;

    // 1. Initialize Engine and Scene
    const engine = new Engine(canvasRef.current, true);
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.1, 0.1, 0.1, 1); // Dark grey background

    // 2. Setup Camera
    const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 50, Vector3.Zero(), scene);
    camera.attachControl(canvasRef.current, true);
    camera.wheelPrecision = 50; // Slower zoom for large models

    // 3. Construct the NodeODM Asset URL
    // NodeODM usually stores the final point cloud here. 
    // If it fails to load, check 'odm_filterpoints/point_cloud.ply' instead.
    const odmUrl = import.meta.env.VITE_NODEODM_URL;
    const assetPath = `/task/${taskId}/download/odm_georeferencing/odm_georeferenced_model.ply`;
    const fullAssetUrl = `${odmUrl}${assetPath}`;

    // 4. Fetch and Render the PLY file
    // SceneLoader takes (rootUrl, fileName, scene). Passing the full URL as root and "" as filename works perfectly.
    ImportMeshAsync( fullAssetUrl, scene)
      .then((result) => {
        const pointCloudMesh = result.meshes[0];
        
        // Re-center the camera on the newly loaded point cloud
        camera.setTarget(pointCloudMesh);
        
        // Optional: Increase point size if the cloud looks too sparse
        // pointCloudMesh.material.pointSize = 3; 
      })
      .catch(console.error);

    // 5. Start Render Loop
    engine.runRenderLoop(() => {
      scene.render();
    });

    // 6. Cleanup on unmount
    return () => {
      engine.dispose();
    };
  }, [taskId]);

  return (
    <div className="w-full h-[600px] border border-gray-300 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full outline-none" />
    </div>
  );
}