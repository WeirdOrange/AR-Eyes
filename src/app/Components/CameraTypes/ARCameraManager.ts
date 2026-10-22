import { 
    Engine, HemisphericLight, MeshBuilder, 
    Quaternion, Scene, StandardMaterial, 
    Texture, Tools, Vector3, WebXRDefaultExperience, 
    WebXRSessionManager, Space, FreeCamera, 
    WebXRDomOverlay, Mesh,
    Color3,
    Color4,
} from "@babylonjs/core";

export interface CaptureProps {
    id: string;
    file: File;
    position: {x: number, y: number, z: number};
    rotation: {x: number, y: number, z: number, w: number};
}

export type OverlapStatus = "TOO_CLOSE" | "OPTIMAL" | "TOO_FAR" | "FIRST_SHOT"

export class ARCameraManager {
    private engine: Engine;
    private scene: Scene;
    private xr: WebXRDefaultExperience | null = null;

    private targetPosition: Vector3 | null = null;
    private lastCapturePosition: Vector3 | null = null;
    private targetMesh: Mesh | null = null;
    private reticleMaterial: StandardMaterial | null = null;
    
    public capturedImages: CaptureProps[] = [];
    public onCapturesUpdated?: (captured: CaptureProps[]) => void;
    public onOverlapStatusChange?: (status: OverlapStatus, angleDelta: number) => void;
    public onExit?: () => void;
    public onSupportedCheck?: (supported: boolean) => void;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true, { 
            stencil: true,
            alpha: true,
            premultipliedAlpha: false
        });
        this.scene = new Scene(this.engine);

        this.scene.clearColor = new Color4(0,0,0,0);
        new FreeCamera("defaultCamera", new Vector3(0, 0, 0), this.scene);
        new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);

        this.reticleMaterial = new StandardMaterial("reticleMat", this.scene);
        this.reticleMaterial.emissiveColor = Color3.Yellow();
        this.reticleMaterial.disableLighting = true;

        window.addEventListener("resize", this.resize);

        // this.initializeXR();
        // this.WebXRHelper();

        // this.engine.runRenderLoop(() => {
        //     this.updateOverlapLogic();
        //     this.scene.render();
        // });
    }

    private resize = () => {
        this.engine.resize();
    }

    public async startARSession () {
        if (!this.xr) return;

        try {
            this.engine.runRenderLoop(() => {
                this.updateOverlapLogic();
                this.scene.render();
            });

            await this.xr.baseExperience.enterXRAsync("immersive-ar", "unbounded");
            
            console.log("Finished Initializing AR")
        } catch (error) {
            console.error("Browser blocked AR Entry: ", error);
            this.engine.stopRenderLoop();
        }
    }

    public stopEngine() {
        this.engine.stopRenderLoop();
    }

    public async initializeXR() {
        try {
            const supported = await WebXRSessionManager.IsSessionSupportedAsync("immersive-ar");
            if (this.onSupportedCheck) this.onSupportedCheck(supported);
            if (!supported) return false;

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
            console.log("Finished Starting Babylon")
        } catch (error) {
            console.error("Failed to initialize AR: ", error);
            if (this.onSupportedCheck) this.onSupportedCheck(false);
        }
    }

    public exitAR() {
        if (this.xr) {
            this.xr.baseExperience.exitXRAsync();
        }
    }

    private setTargetAnchor(cameraPosition: Vector3, cameraForward: Vector3) {
        // Assume object is ~0.8m in front of camera
        this.targetPosition = cameraPosition.add(cameraForward.scale(0.8));

        if (!this.targetMesh) {
            this.targetMesh = MeshBuilder.CreateTorus("targetMarker", {diameter: 0.15, thickness: 0.01}, this.scene);
            this.targetMesh.material = this.reticleMaterial;
        }
        this.targetMesh.position.copyFrom(this.targetPosition);
    }

    private updateOverlapLogic() {
        if (!this.xr || !this.lastCapturePosition || !this.targetPosition) return;

        const currentCameraPos = this.xr.baseExperience.camera.position;

        const vectA = this.lastCapturePosition.subtract(this.targetPosition).normalize();
        const vectB = currentCameraPos.subtract(this.targetPosition).normalize();

        const dot = Vector3.Dot(vectA, vectB);
        const angleRads = Math.acos(Math.min(Math.max(dot, -1), 1));
        const angleDeg = angleRads * (180 / Math.PI);

        let status: OverlapStatus = "OPTIMAL";

        if (angleDeg < 8) {
            status = "TOO_CLOSE"
            this.reticleMaterial!.emissiveColor = Color3.FromHexString("#FBBF24"); // Amber
        } else if (angleDeg >= 8 && angleDeg <= 20) {
            status = "OPTIMAL"; // (~60-75% overlap)
            this.reticleMaterial!.emissiveColor = Color3.FromHexString("#10B981"); // Emerald Green
        } else {
            status = "TOO_FAR";
            this.reticleMaterial!.emissiveColor = Color3.FromHexString("#EF4444"); // Red
        }

        if (this.onOverlapStatusChange) {
            this.onOverlapStatusChange(status, angleDeg);
        }
    }

    public takeSnapshot = async (): Promise<CaptureProps | null> => {
        if (!this.xr) return null;

        const camera = this.xr.baseExperience.camera;
        const pos = camera.position.clone();
        const rot = camera.rotationQuaternion ? camera.rotationQuaternion.clone() : Quaternion.Identity();
        const forward = camera.getForwardRay().direction;

        if (!this.targetPosition) {
            this.setTargetAnchor(pos, forward);
        }

        this.lastCapturePosition = pos.clone();
        this.spawnCameraFrustum(pos, rot);

        return new Promise<CaptureProps>((resolve) => {
            Tools.CreateScreenshotUsingRenderTarget(this.engine, camera, {precision: 1}, async (imageBase64) => {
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
                resolve(newCapture);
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

    private spawnCameraFrustum (pos: Vector3, rot: Quaternion) {
        const pin = MeshBuilder.CreateCylinder("pin", {diameterTop: 0, diameterBottom: 0.06, height: 0.08, tessellation: 4}, this.scene);
        pin.position = pos;
        pin.rotationQuaternion = rot;

        const mat = new StandardMaterial("pinMat", this.scene);
        mat.emissiveColor = Color3.FromHexString("#10B981");
        mat.disableLighting = true;
        pin.material = mat;
    }

    public dispose() {
        window.removeEventListener("resize", this.resize);
        if (this.xr) this.xr.baseExperience.exitXRAsync();
        this.scene.dispose();
        this.engine.dispose();
    }
}