import {
    ArcRotateCamera, Color3, Engine,
    HemisphericLight, ImportMeshAsync, MeshBuilder,
    Scene, StandardMaterial, Tools, TransformNode,
    Vector3, WebXRFeatureName, WebXRState,
    type IWebXRHitResult, type WebXRDefaultExperience,
    type WebXRHitTest,
} from "@babylonjs/core";
import { frameNode, getNodeBounds } from "./FrameCamera"; 

export interface ModelSceneCallbacks {
    onModelLoaded?: () => void;
    onError?: (message: string) => void;
}

export class ModelSceneManager {
    public engine: Engine;
    public scene: Scene;
    public camera: ArcRotateCamera;
    public assetUrl: string;
    public pointCloudUrl?: string;
    public disposed = false;

    private model: TransformNode | null = null;
    private pointCloud: TransformNode | null = null;
    private callbacks: ModelSceneCallbacks;
    private handleResize = () => this.engine.resize();

    constructor(canvas: HTMLCanvasElement, assetUrl: string, pointCloudUrl?: string, callbacks: ModelSceneCallbacks = {}) {
        this.assetUrl = assetUrl;
        this.pointCloudUrl = pointCloudUrl;
        this.callbacks = callbacks;
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);

        // Camera
        this.camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 10, Vector3.Zero(), this.scene);
        this.camera.attachControl(canvas, true);
        
        // Lighting
        const light = new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
        
        if (this.assetUrl != "") {
            this.load(this.assetUrl, "modelAnchor")
                .then((anchor) => {
                    if (!anchor) return;
                    
                    this.model = anchor;
                    frameNode(this.camera, anchor);
                    this.callbacks.onModelLoaded?.();
                })
                .catch((error) => this.fail("Couldn't load the 3D model", error));
        }

        if (this.pointCloudUrl) {
             this.load(this.pointCloudUrl, "pcAnchor")
                .then((anchor) => {
                    if (!anchor) return;
                    this.pointCloud = anchor;
                    anchor.setEnabled(false);
                    // Only frame on the point cloud when there is no model to look at
                    if (!this.model) frameNode(this.camera, anchor);
                })
                .catch((error) => this.fail("Couldn't load the point cloud.", error));
        }

        this.WebXRHelper();

        window.addEventListener("resize", this.handleResize);
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }

    private fail(message: string, error: unknown) {
        if (this.disposed) return;
        console.error(message, error);
        this.callbacks.onError?.(message);
    }

    private async load (url: string, anchorName: string): Promise<TransformNode | null> {
        const result = await ImportMeshAsync(url, this.scene);

        if (this.disposed || this.scene.isDisposed) {
            result.meshes.forEach((mesh) => mesh.dispose());
            return null;
        }

        const anchor = new TransformNode(anchorName, this.scene);
        for (const mesh of result.meshes) if (!mesh.parent) mesh.parent = anchor;
        for (const node of result.transformNodes) if (!node.parent) node.parent = anchor;
        return anchor;
    }
    
    public dispose(): void {
        this.scene.dispose();
        this.engine.dispose();
    }

    public updateModelToPointCloud() {
        console.log("Switching to Point Cloud view...");
        this.model?.setEnabled(false);
        this.pointCloud?.setEnabled(true);
    }
    public updatePointCloudToModel() {
        console.log("Switching to Model view...");
        this.model?.setEnabled(true);
        this.pointCloud?.setEnabled(false);
    }

    public async captureThumbnail(size = 512): Promise<Blob> {
        const dataUrl = await Tools.CreateScreenshotAsync(this.engine, this.camera, {width: size, height: size});
        return await ((await fetch(dataUrl)).blob());
    }

    // WebXR Settings
    private async WebXRHelper(): Promise<any> {
        let xrHelper: WebXRDefaultExperience;
        console.log("Initializing WebXR AR...");
        try {
            xrHelper = await this.scene.createDefaultXRExperienceAsync({
                uiOptions: {
                    sessionMode: "immersive-ar",
                    referenceSpaceType: "local-floor"
                },
                optionalFeatures: true
            });
            console.log("WebXR AR successfully initialized.");

            const featuresManager = xrHelper.baseExperience.featuresManager;

            const reticle = MeshBuilder.CreateTorus("marker", { diameter: 0.2, thickness: 0.01, tessellation: 32 }, this.scene);
            const reticleMaterial = new StandardMaterial("markerMat", this.scene);
            reticleMaterial.diffuseColor = new Color3(0, 1, 0);
            reticle.material = reticleMaterial;
            reticle.isVisible = false;
    
            const hitTestFeature = featuresManager.enableFeature(
                WebXRFeatureName.HIT_TEST,
                "latest",
                { entityTypes: ["plane"] }
            ) as WebXRHitTest;
    
            let lastHit: IWebXRHitResult | null = null;
            hitTestFeature.onHitTestResultObservable.add((results) => {
                if (results.length > 0) {
                    lastHit = results[0];
                    reticle.isVisible = true;
                    reticle.position.copyFrom(lastHit.position);
                } else {
                    lastHit = null;
                    reticle.isVisible = false;
                }
            });
    
            this.scene.onPointerDown = () => {
                if (xrHelper.baseExperience.state !== WebXRState.IN_XR || !lastHit || !this.model) return;
    
                const bounds = getNodeBounds(this.model);
                const liftToFloor = bounds ? this.model.position.y - bounds.min.y : 0; // origin -> bottom of the model
                this.model.position.set(lastHit.position.x, lastHit.position.y + liftToFloor, lastHit.position.z);
            };

            // // Ring Marker for hit-test placement
            // const marker = MeshBuilder.CreateDisc("marker", {radius: 0.001, tessellation:12}, this.scene);
            // const markerMaterial = new StandardMaterial("markerMat", this.scene);
            // markerMaterial.diffuseColor = new Color3(0,1,0);
            // marker.material = markerMaterial;
            // marker.isVisible = false;
            
            // const hitTestFeature = featuresManager.enableFeature(
            //     WebXRFeatureName.HIT_TEST,
            //     'latest',
            //     { entityTypes: ["plane"]}
            // ) as WebXRHitTest;

            // let lastHitResult: IWebXRHitResult | null = null;
            // hitTestFeature.onHitTestResultObservable.add((results) => {
            //     if (results.length > 0) {
            //         // surface detected
            //         marker.isVisible = true;
            //         lastHitResult = results[0];

            //         marker.position.copyFrom(lastHitResult.position);
            //         if (lastHitResult.rotationQuaternion) {
            //             marker.rotationQuaternion = lastHitResult.rotationQuaternion;
            //         }
            //     } else {
            //         marker.isVisible = false;
            //         lastHitResult = null;
            //     }
            // });

            // // Drop Mesh on Mobile Screen Tap
            // xrHelper.baseExperience.sessionManager.onXRFrameObservable.add(() => {

            // });

            // On State Change Observable
            xrHelper.baseExperience.onStateChangedObservable.add((state) => {
                console.log("WebXR State Changed: ", state);
                if (state === 2) {
                    console.log("WebXR AR Session Started.");
                } else if (state === 1) {
                    console.log("WebXR AR Session Ended.");
                }
            });

            // this.scene.onPointerDown = (evt, pickInfo) => {
            //     if (xrHelper?.baseExperience.state === 2 && lastHitResult && marker.isVisible) {
            //         const box = MeshBuilder.CreateBox("droppedBox", {size:0.1}, this.scene);
            //         box.position.copyFrom(lastHitResult.position);

            //         const boxMat = new StandardMaterial("boxMat", this.scene);
            //         boxMat.diffuseColor = Color3.Random();
            //         box.material = boxMat;
            //     }
            // }
            this.scene.onPointerDown = () => {
                if (xrHelper.baseExperience.state !== WebXRState.IN_XR || !lastHit || !this.model) return;
    
                const bounds = getNodeBounds(this.model);
                const liftToFloor = bounds ? this.model.position.y - bounds.min.y : 0; // origin -> bottom of the model
                this.model.position.set(lastHit.position.x, lastHit.position.y + liftToFloor, lastHit.position.z);
            };
        } catch (error) {
            console.log("WebXR AR not supported or initialization failed: ", error)
        }
    }
}