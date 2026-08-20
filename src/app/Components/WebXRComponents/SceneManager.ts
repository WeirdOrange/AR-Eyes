import { 
    Engine, Scene,
    HemisphericLight, UniversalCamera, 
    Vector3, Color3,
    MeshBuilder, StandardMaterial,
    Color4,
    WebXRDefaultExperience,
    type IWebXRHitResult,
    WebXRFeatureName,
    WebXRHitTest,
    } from "@babylonjs/core";
import { GridMaterial } from "@babylonjs/materials/grid";

import { SceneBuilderInput } from "./SceneBehaviors";
import { useEditorStore } from "./SceneStore";
import { setupCameraControls } from "./BBLCamera";

export class SceneManager {
    public engine: Engine;
    public scene: Scene;
    private inputManager: SceneBuilderInput;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);
        this.scene.fogMode = 3;

        this.inputManager = new SceneBuilderInput(this.scene);
        this.inputManager._onMeshSelected = (mesh) => {
            useEditorStore.getState().setSelectedMeshId(mesh ? mesh.id : null);
        }
        this.inputManager.attachControl();

        // Camera
        const camera = new UniversalCamera("camera", new Vector3(0, 5, -15), this.scene);
        camera.setTarget(new Vector3(0, 0, 0));
        camera.attachControl(canvas, true);
        setupCameraControls(camera)  
        
        // Lighting
        const light = new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        // Ground Plane
        const gridPlane = MeshBuilder.CreateGround("plane", {width:1000,height:1000, subdivisions:1}, this.scene);
        const gridMat = new GridMaterial("gridMaterial", this.scene);
            gridMat.mainColor = new Color3(0.53, 0.53, 0.53);
            gridMat.lineColor = new Color3(0.59, 0.59, 0.59);
            gridMat.opacity = 0.8;
            gridMat.majorUnitFrequency = 10;
            gridMat.minorUnitVisibility = 0.7;
            gridMat.backFaceCulling = false;

        gridPlane.material = gridMat;

        const centerWorld: Vector3 = gridPlane.getBoundingInfo().boundingSphere.centerWorld;
        const marker = MeshBuilder.CreateGeodesic("center",{size: 0.2 }, this.scene);
        marker.position.copyFrom(centerWorld);
        
        const markerMat = new StandardMaterial("markerMat", this.scene);
        markerMat.diffuseColor = new Color3(1,1,0);
        markerMat.disableLighting = true;

        marker.material = markerMat;
        marker.setParent(gridPlane);

        this.WebXRHelper();

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }
    
    public dispose(): void {
        this.inputManager.detachControl();
        this.scene.dispose();
        this.engine.dispose();
    }

    // WebXR Settings
    private async WebXRHelper(): Promise<any> {
        let xrHelper: WebXRDefaultExperience;
        try {
            xrHelper = await this.scene.createDefaultXRExperienceAsync({
                uiOptions: {
                    sessionMode: "immersive-ar",
                    referenceSpaceType: "local-floor"
                },
                optionalFeatures: true
            });

            const featuresManager = xrHelper.baseExperience.featuresManager;

            // Ring Marker for hit-test placement
            const marker = MeshBuilder.CreateDisc("marker", {radius: 0.5, tessellation:12}, managerRef.current.scene);
            const markerMaterial = new StandardMaterial("markerMat", this.scene);
            markerMaterial.diffuseColor = new Color3(0,1,0);
            marker.material = markerMaterial;
            marker.isVisible = false;
            
            const hitTestFeature = featuresManager.enableFeature(
                WebXRFeatureName.HIT_TEST,
                'latest',
                { entityTypes: ["plane"]}
            ) as WebXRHitTest;

            let lastHitResult: IWebXRHitResult | null = null;
            hitTestFeature.onHitTestResultObservable.add((results) => {
                if (results.length > 0) {
                    // surface detected
                    marker.isVisible = true;
                    lastHitResult = results[0];

                    marker.position.copyFrom(lastHitResult.position);
                    if (lastHitResult.rotationQuaternion) {
                        marker.rotationQuaternion = lastHitResult.rotationQuaternion;
                    }
                } else {
                    marker.isVisible = false;
                    lastHitResult = null;
                }
            });

            // Drop Mesh on Mobile Screen Tap
            xrHelper.baseExperience.sessionManager.onXRFrameObservable.add(() => {

            });

            this.scene.onPointerDown = (evt, pickInfo) => {
                if (xrHelper?.baseExperience.state === 2 && lastHitResult && marker.isVisible) {
                    const box = MeshBuilder.CreateBox("droppedBox", {size:0.1}, this.scene);
                    box.position.copyFrom(lastHitResult.position);

                    const boxMat = new StandardMaterial("boxMat", this.scene);
                    boxMat.diffuseColor = Color3.Random();
                    box.material = boxMat;
                }
            }

            console.log("WebXR AR successfully initialized.");
        } catch (error) {
            console.log("WebXR AR not supported or initialization failed: ", error)
        }
    }
}

export class ARSceneManager {
    public engine: Engine;
    public scene: Scene;
    private inputManager: SceneBuilderInput;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true, {
            alpha: true,
            premultipliedAlpha: false,
            preserveDrawingBuffer: true,
        });
        this.scene = new Scene(this.engine);
        this.scene.fogMode = 3;

        this.inputManager = new SceneBuilderInput(this.scene);
        this.inputManager._onMeshSelected = (mesh) => {
            useEditorStore.getState().setSelectedMeshId(mesh ? mesh.id : null);
        }
        this.inputManager.attachControl();

        // Camera
        const camera = new UniversalCamera("camera", new Vector3(0, 5, -10), this.scene); 
        camera.attachControl(canvas, true);
        setupCameraControls(camera)  
        
        // Lighting
        const light = new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }
    
    public dispose(): void {
        // this.inputManager.detachControl();
        this.scene.dispose();
        this.engine.dispose();
    }
}