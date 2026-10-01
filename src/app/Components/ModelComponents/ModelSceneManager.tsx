import { 
    Engine, Scene,
    HemisphericLight, UniversalCamera, 
    Vector3, Color3,
    MeshBuilder, StandardMaterial,
    WebXRDefaultExperience,
    type IWebXRHitResult,
    WebXRFeatureName,
    WebXRHitTest,
    GizmoManager,
    Quaternion,
    AbstractMesh,
    PointerDragBehavior,
    DynamicTexture,
    Layer,
    ArcRotateCamera,
    ImportMeshAsync,
    TransformNode,
    } from "@babylonjs/core";

export class ModelSceneManager {
    public engine: Engine;
    public scene: Scene;
    public assetUrl: string;
    public pointCloudUrl?: string;
    private model: TransformNode | null = null;
    private pointCloud: TransformNode | null = null;

    constructor(canvas: HTMLCanvasElement, assetUrl: string, pointCloudUrl?: string) {
        this.assetUrl = assetUrl;
        this.pointCloudUrl = pointCloudUrl;
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);
        this.scene.fogMode = 3;

        // Camera
        const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 10, Vector3.Zero(), this.scene);
        camera.setTarget(new Vector3(0, 0, 0));
        camera.attachControl(canvas, true);
        
        // Lighting
        const light = new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
        
        if (this.assetUrl != "") {
            ImportMeshAsync(this.assetUrl, this.scene)
                .then((result) => {
                    const masterAnchor = new TransformNode(`{modelAnchor_${result.meshes[0].name}}`, this.scene);

                    result.meshes.forEach((mesh) => {
                        if (!mesh.parent) {
                            mesh.parent = masterAnchor;
                        }
                    });

                    this.model = masterAnchor;
                    
                    camera.setTarget(result.meshes[0]);
                    console.log("Model loaded:", this.model.name);
                    
                    // Optional: Increase point size if the cloud looks too sparse
                    // pointCloudMesh.material.pointSize = 3; 
                })
                .catch(console.error);
        }
        if (this.pointCloudUrl) {
            ImportMeshAsync(this.pointCloudUrl, this.scene)
                .then((result) => {
                    const pcAnchor = new TransformNode("pcAnchor", this.scene);

                    result.meshes.forEach((mesh) => {
                        if (!mesh.parent) {
                            mesh.setParent(pcAnchor);
                        }
                    });

                    this.pointCloud = pcAnchor;
                    this.pointCloud.setEnabled(false);

                    console.log("Point Cloud loaded and grouped!");
                })
                .catch(console.error);
        }

        this.WebXRHelper();

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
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

            // Ring Marker for hit-test placement
            const marker = MeshBuilder.CreateDisc("marker", {radius: 0.001, tessellation:12}, this.scene);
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

            // On State Change Observable
            xrHelper.baseExperience.onStateChangedObservable.add((state) => {
                console.log("WebXR State Changed: ", state);
                if (state === 2) {
                    console.log("WebXR AR Session Started.");
                } else if (state === 1) {
                    console.log("WebXR AR Session Ended.");
                }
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
        } catch (error) {
            console.log("WebXR AR not supported or initialization failed: ", error)
        }
    }
}