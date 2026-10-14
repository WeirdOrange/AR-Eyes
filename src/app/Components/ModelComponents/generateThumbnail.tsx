import { Engine, Scene, Color4, HemisphericLight, Vector3, ArcRotateCamera, SceneLoader, Tools } from "@babylonjs/core";

export async function generateThumbnail (file: File): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        canvas.style.display = "none";
        document.body.appendChild(canvas);

        const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
        const scene = new Scene(engine);
        scene.clearColor = new Color4(0, 0, 0, 0);

        const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
        light.intensity = 1.0;

        const camera = new ArcRotateCamera("camera", Math.PI / 4, Math.PI / 3, 10, Vector3.Zero(), scene);

        const objectUrl = URL.createObjectURL(file);

        SceneLoader.ImportMeshAsync("", objectUrl, "", scene, undefined, ".glb")
            .then((result) => {
                const meshes = result.meshes;
                camera.setTarget(meshes[0]);

                camera.useFramingBehavior = true;
                const framingBehavior = camera.getBehaviorByName("Framing");

                let frameCount = 0;
                const observer = scene.onBeforeRenderObservable.add(() => {
                    frameCount++;
                    if (frameCount === 5) {
                        scene.onBeforeRenderObservable.remove(observer);
                        
                        Tools.CreateScreenshotAsync(engine, camera, { width: 512, height: 512 })
                            .then((base64Image) => {
                                // Clean up everything
                                URL.revokeObjectURL(objectUrl);
                                scene.dispose();
                                engine.dispose();
                                document.body.removeChild(canvas);
                                fetch(base64Image)
                                    .then(res => res.blob())
                                    .then(blob => resolve(blob));
                            })
                            .catch(reject);
                    }
                });

                engine.runRenderLoop(() => {
                    scene.render();
                });
            })
            .catch((err) => {
                URL.revokeObjectURL(objectUrl);
                scene.dispose();
                engine.dispose();
                document.body.removeChild(canvas);
                reject(err);
            })
    })
}