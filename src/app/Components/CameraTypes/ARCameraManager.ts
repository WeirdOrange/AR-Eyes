import { 
    Engine, HemisphericLight, MeshBuilder, 
    Quaternion, Scene, StandardMaterial, 
    Texture, Tools, Vector3, WebXRDefaultExperience, WebXRSessionManager, 
    Space,
    FreeCamera, WebXRDomOverlay
} from "@babylonjs/core";

export interface CaptureProps {
    id: string;
    file: File;
    position: {x: number, y: number, z: number};
    rotation: {x: number, y: number, z: number, w: number};
}

export class ARCameraManager {
    private engine: Engine;
    private scene: Scene;
    private xr: WebXRDefaultExperience;
    
    public capturedImages: CaptureProps[] = [];
    public onCapturesUpdated?: (captured: CaptureProps[]) => void;
    public onExit?: () => void;
    public onSupportedCheck?: (supported: boolean) => void;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true, {preserveDrawingBuffer: true, stencil: true});
        this.scene = new Scene(this.engine);

        new FreeCamera("defaultCamera", new Vector3(0, 0, 0), this.scene);
        new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);

        window.addEventListener("resize", this.resize);

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }

    private resize = () => {
        this.engine.resize();
    }

    public async initializeXR() {
        try {
            const supported = await WebXRSessionManager.IsSessionSupportedAsync("immersive-ar");
            if (this.onSupportedCheck) this.onSupportedCheck(supported);
            if (!supported) return;

            this.xr = await this.scene.createDefaultXRExperienceAsync({
                uiOptions: {
                    sessionMode: "immersive-ar",
                    referenceSpaceType: "unbounded",
                    customButtons: []
                },
                optionalFeatures: true
            });

            // await this.xr.baseExperience.enterXRAsync("immersive-ar", "local-floor");
            this.xr.baseExperience.featuresManager.enableFeature(
                WebXRDomOverlay.Name,
                "latest",
                { element: '#ar-overlay-root' }
            );

            this.xr.baseExperience.onStateChangedObservable.add((state) => {
                if (state === 2 && this.onExit) {
                    this.onExit();
                }
            });
        } catch (error) {
            console.error("Failed to initialize AR: ", error);
            if (this.onSupportedCheck) this.onSupportedCheck(false);
        }
    }

    public async startARSession() {
        if (!this.xr) return;

        try {
            await this.xr.baseExperience.enterXRAsync("immersive-ar", "unbounded");
        } catch (error) {
            console.error("Browser blocked AR entry (Requires user gesture): ", error);
        }
    }

    public takeSnapshot = async () => {
        if (!this.xr) return;

        const camera = this.xr.baseExperience.camera;
        const pos = camera.position.clone();
        const rot = camera.rotationQuaternion ? camera.rotationQuaternion.clone() : Quaternion.Identity();

        return new Promise<void>((resolve) => {
            Tools.CreateScreenshot(this.engine, camera, {precision: 1}, async (imageBase64) => {
                // Convert base64 to file
                const res = await fetch(imageBase64);
                const blob = await res.blob();
                const fileName = `AR_Eyes_${Date.now()}.jpg`;
                const file = new File([blob], fileName, {type: "image/jpeg"});

                const newCapture: CaptureProps = {
                    id: fileName,
                    file,
                    position: {x: pos.x, y: pos.y, z: pos.z},
                    rotation: {x: rot.x, y: rot.y, z: rot.z, w: rot.w}
                };

                this.capturedImages.push(newCapture);
                if (this.onCapturesUpdated) this.onCapturesUpdated([...this.capturedImages]);

                this.spawnSnapshotMesh(pos, rot, imageBase64);
                resolve();
            })
        })
    }

    private spawnSnapshotMesh(position: Vector3, rotation: Quaternion, imageBase64: string) {
        const plane = MeshBuilder.CreatePlane("snapshot", {width: 0.05, height: 0.1}, this.scene);
        plane.position = position;
        plane.rotationQuaternion = rotation;

        plane.translate(new Vector3(0, 0, 1), 0.3, Space.LOCAL);

        const material = new StandardMaterial("snapshotMat", this.scene);
        const texture = Texture.CreateFromBase64String(imageBase64, "texture", this.scene);

        material.emissiveTexture = texture;
        material.disableLighting = true;
        plane.material = material;
    }

    public dispose() {
        window.removeEventListener("resize", this.resize);
        if (this.xr) this.xr.baseExperience.exitXRAsync();
        this.scene.dispose();
        this.engine.dispose();
    }
}