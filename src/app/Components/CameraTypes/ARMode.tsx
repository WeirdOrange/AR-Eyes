import { Engine, Scene, Vector3, HemisphericLight, WebXRDefaultExperience, WebXRSessionManager, WebXRHitTest, MeshBuilder, StandardMaterial } from "@babylonjs/core";
import { useEffect, useRef, useState } from "react";

interface ARCameraProps {
    onExit: () => void;
}

export function ARCameraMode ({onExit}: ARCameraProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [arSupported, setARSupported] = useState<boolean | null>(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        const engine = new Engine(canvasRef.current, true, {preserveDrawingBuffer: true, stencil: true});
        const scene = new Scene(engine);

        new HemisphericLight("light", new Vector3(0, 1, 0), scene);

        let xr: WebXRDefaultExperience;

        const initAR = async () => {
            try {
                const supported = await WebXRSessionManager.IsSessionSupportedAsync("immersive-ar")

                if (!supported) {
                    setARSupported(false);
                    return;
                }
                setARSupported(true);

                xr = await scene.createDefaultXRExperienceAsync({
                    uiOptions: {
                        sessionMode: "immersive-ar",
                        referenceSpaceType: "local-floor",
                        customButtons: []
                    }
                });

                const hitTest = xr.baseExperience.featuresManager.enableFeature(
                    WebXRHitTest.Name,
                    "latest"
                ) as WebXRHitTest;

                const marker = MeshBuilder.CreateTorus("marker", {diameter: 0.15, thickness: 0.02}, scene);
                marker.isVisible = false;
                const markerMat = new StandardMaterial("markerMat", scene);
                marker.material = markerMat;

                hitTest.onHitTestResultObservable.add((results) => {
                    if (results.length > 0 && marker.rotationQuaternion) {
                        marker.isVisible = true;
                        results[0].transformationMatrix.decompose(marker.scaling, marker.rotationQuaternion, marker.position);

                    } else {
                        marker.isVisible = false;
                    }
                });

                await xr.baseExperience.enterXRAsync("immersive-ar", "local-floor");

                xr.baseExperience.onStateChangedObservable.add((state) => {
                    if (state === 2) {
                        onExit();
                    }
                })
            } catch (error) {
                console.error("Failed to initialize AR: ", error);
                setARSupported(false);
            }
        };

        initAR();
        engine.runRenderLoop(() => {
            scene.render();
        });

        return () => {
            if (xr) xr.baseExperience.exitXRAsync();
            scene.dispose();
            engine.dispose();
        };

    }, [onExit]);

    if (arSupported === false) {
        return (
            <div className="flex flex-col items-center justify-center w-full h-full bg-black text-white">
                <p className="mb-4">AR is not supported on this device/browser.</p>
                <button onClick={onExit} className="px-4 py-2 bg-blue-600 rounded">Go Back</button>
            </div>
        )
    }

    return (
        <div className="relative w-full h-full bg-black">
            <canvas ref={canvasRef} className="w-full h-full outline-none touch-none" />
            
            <div className="absolute bottom-10 w-full flex justify-center pointer-events-none z-50">
                <p className="bg-black/50 text-white px-4 py-2 rounded-full pointer-events-auto">
                    Point camera at a surface
                </p>
            </div>
        </div>
    );

}