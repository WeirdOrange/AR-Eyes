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
    } from "@babylonjs/core";
import { GridMaterial } from "@babylonjs/materials/grid";

import { MoveMeshCommand, ResizeMeshCommand, RotateMeshCommand } from "../WebXRComponents/Command.ts";
import { SceneBuilderInput } from "./SceneBehaviors";
import { useEditorStore, UseHistoryStore } from "./SceneStore";
import { setupCameraControls } from "./BBLCamera";

export class SceneManager {
    public engine: Engine;
    public scene: Scene;
    public camera: UniversalCamera;
    public gizmoManager: GizmoManager;
    private inputManager: SceneBuilderInput;
    
    public meshDragBehavior: PointerDragBehavior;
    public attachPositionHistory: (gizmoAxis:any) => void;
    public attachRotationHistory: (gizmoAxis:any) => void;
    public attachRescaleHistory: (gizmoAxis:any) => void;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);
        this.scene.fogMode = 3;

        // Background
        // const backgroundTexture = new DynamicTexture("background", 256, this.scene, true);
        // const backgroundLayer = new Layer("background", null, this.scene, true);
        // backgroundLayer.texture = backgroundTexture;

        // const context = backgroundTexture.getContext();
        // const gradient = context.createLinearGradient(0,0,0, 256);
        // gradient.addColorStop(0, '#FFFFFF');
        // gradient.addColorStop(1, '#ADD8E6');
        // backgroundTexture.update();

        // Scene Input Controls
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
        this.camera = camera;
        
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

        // Babylonjs Built in GizmoManager
        this.gizmoManager = new GizmoManager(this.scene);
        this.gizmoManager.positionGizmoEnabled = false;

        this.gizmoManager.rotationGizmoEnabled = false;
        this.gizmoManager.enableAutoPicking = false;
        
        // Gizmo Move
        let startMove: Vector3 | null = null;
        this.attachPositionHistory = (gizmoAxis:any) => {
            gizmoAxis.dragBehavior.onDragStartObservable.add(() => {
                const mesh = this.gizmoManager.attachedMesh;
                if (mesh && mesh.id == "plane") {
                    return
                }else if (mesh) {
                    startMove = mesh.getAbsolutePosition().clone(); // Record Starting Position
                    console.log("Initial Start Move: ", startMove);
                }
            })
            
            gizmoAxis.dragBehavior.onDragEndObservable.add(() => {
                const mesh = this.gizmoManager.attachedMesh;
                if (mesh && startMove) {
                    const endMove = mesh.getAbsolutePosition().clone();
                    console.log("Initial End Move: ", endMove);

                    if (startMove != endMove){
                        const command = new MoveMeshCommand(
                            mesh.id, startMove, endMove
                        )
                        UseHistoryStore.getState().executeCommand(command, this);
                    }
                    startMove = null; // Reset Temp Move History
                }
            })
        };

        this.meshDragBehavior = new PointerDragBehavior({
            dragPlaneNormal: new Vector3(0,1,0)
        })

        let dragStartPos: Vector3 | null = null;
        this.meshDragBehavior.onDragStartObservable.add(() => {
            const mesh = this.meshDragBehavior.attachedNode as AbstractMesh;
            if (mesh) dragStartPos = mesh.position.clone();
        });

        this.meshDragBehavior.onDragEndObservable.add(() => {
            const mesh = this.meshDragBehavior.attachedNode as AbstractMesh;
            if (!mesh || !dragStartPos) return;

            mesh.computeWorldMatrix(true);
            // let highestY = 0;
            // let isIntersecting = false;

            // Intersection Checker
            // for (const otherMesh of this.scene.meshes) {
            //     if (otherMesh === mesh || otherMesh.name === "plane" || otherMesh.name.includes("gizmo")) continue;

            //     if (mesh.intersectsMesh(otherMesh, false)) {
            //         otherMesh.computeWorldMatrix(true);
            //         const topY = otherMesh.getBoundingInfo().boundingBox.maximumWorld.y;
            //         console.log("HighestY: ", topY)

            //         if (topY != highestY) {
            //             highestY = topY;
            //             isIntersecting = true;
            //         }
            //     }
            //     // TODO: Close Auto Clipping / Ignore Gravity
            // }

            // Clip mesh to the top
            // if (isIntersecting) {
            //     const bottomOffset = mesh.position.y - mesh.getBoundingInfo().boundingBox.minimumWorld.y;
            //     mesh.position.y = highestY + bottomOffset;
            // }

            const dragEndPos = mesh.position.clone();
            if (!dragStartPos.equals(dragEndPos)) {
                const command = new MoveMeshCommand(mesh.id, dragStartPos, dragEndPos);
                UseHistoryStore.getState().executeCommand(command, this);
            }

            dragStartPos = null;
        })

        // Gizmo Rotation
        let startRotation: Quaternion | null = null;
        this.attachRotationHistory = (gizmoAxis: any) => {
            gizmoAxis.dragBehavior.onDragStartObservable.add(() => {
                const mesh = this.gizmoManager.attachedMesh;
                if (mesh && mesh.id == "plane") {
                    return
                }else if (mesh) {
                    if (!mesh.rotationQuaternion) {
                        mesh.rotationQuaternion = Quaternion.FromEulerVector(mesh.rotation);
                    }
                    startRotation = mesh.rotationQuaternion.clone(); // Record Starting Angle
                }
            });

            gizmoAxis.dragBehavior.onDragEndObservable.add(() => {
                const mesh = this.gizmoManager.attachedMesh;
                if (mesh && startRotation && mesh.rotationQuaternion) {
                    const endRotation = mesh.rotationQuaternion.clone();

                    // Save if user moved it
                    if (!startRotation.equals(endRotation)) {
                        const command = new RotateMeshCommand(
                            mesh.id, startRotation, endRotation
                        )
                        UseHistoryStore.getState().executeCommand(command, this);
                    }

                    startRotation = null; // Reset Temp Rotation History
                }
            })
        };

        // Gizmo Rescale
        let startScale: Vector3 | null = null;
        this.attachRescaleHistory = (gizmoAxis: any) => {
            gizmoAxis.dragBehavior.onDragStartObservable.add(() => {
                const mesh = this.gizmoManager.attachedMesh;
                if (mesh && mesh.id == "plane") {
                    return
                }else if (mesh) {
                    startScale = mesh.scaling.clone(); // Record Starting Position
                }
            })
            
            gizmoAxis.dragBehavior.onDragEndObservable.add(() => {
                const mesh = this.gizmoManager.attachedMesh;
                if (mesh && startScale) {
                    const endScale = mesh.scaling.clone();
                    
                    if (startScale != endScale){
                        const command = new ResizeMeshCommand(
                            mesh.id, startScale, endScale
                        )
                        UseHistoryStore.getState().executeCommand(command, this);
                    }
                    startScale = null; // Reset Temp Scale History
                }
            })
        };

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

    // GizmoManager Settings
    public showGizmoMode(meshId:string | null, mode: 'rotate' | 'position' | 'scale' | 'none'): void {
        // Detach any previous drag behavior
        if (this.meshDragBehavior.attachedNode) {
            (this.meshDragBehavior.attachedNode as AbstractMesh).removeBehavior(this.meshDragBehavior)
        }
        
        if (meshId && this.gizmoManager) {
            const mesh = this.scene.getMeshById(meshId);
            if (mesh) {
                this.gizmoManager.attachToMesh(mesh as AbstractMesh);
                this.gizmoManager.usePointerToAttachGizmos = true;
                
                this.gizmoManager.positionGizmoEnabled = (mode === "position");
                this.gizmoManager.rotationGizmoEnabled = (mode === "rotate");
                this.gizmoManager.scaleGizmoEnabled = (mode === "scale");

                if (mode === "position") {    
                    if (this.gizmoManager.gizmos.positionGizmo) {
                        this.gizmoManager.gizmos.positionGizmo.planarGizmoEnabled = true;

                        const posGizmo = this.gizmoManager.gizmos.positionGizmo;
                        this.attachPositionHistory(posGizmo.xGizmo);
                        this.attachPositionHistory(posGizmo.xPlaneGizmo);
                        this.attachPositionHistory(posGizmo.yGizmo);
                        this.attachPositionHistory(posGizmo.yPlaneGizmo);
                        this.attachPositionHistory(posGizmo.zGizmo);
                        this.attachPositionHistory(posGizmo.zPlaneGizmo);
                    }
                    mesh.addBehavior(this.meshDragBehavior);
                } else if (this.gizmoManager.gizmos.positionGizmo && this.gizmoManager.gizmos.positionGizmo.planarGizmoEnabled) {
                    this.gizmoManager.gizmos.positionGizmo.planarGizmoEnabled = false;
                }

                if (mode == "rotate") {
                    if (this.gizmoManager.gizmos.rotationGizmo) {
                        const rotGizmo = this.gizmoManager.gizmos.rotationGizmo;
                        this.attachRotationHistory(rotGizmo.xGizmo);
                        this.attachRotationHistory(rotGizmo.yGizmo);
                        this.attachRotationHistory(rotGizmo.zGizmo);
                    }
                }

                if (mode == "scale") {
                    if (this.gizmoManager.gizmos.scaleGizmo) {
                        const scaleGizmo = this.gizmoManager.gizmos.scaleGizmo;
                        this.attachRescaleHistory(scaleGizmo.xGizmo);
                        this.attachRescaleHistory(scaleGizmo.yGizmo);
                        this.attachRescaleHistory(scaleGizmo.zGizmo);
                    }
                }
            }
        } else {
            this.gizmoManager.attachToMesh(null);
            this.gizmoManager.positionGizmoEnabled = false;
            this.gizmoManager.rotationGizmoEnabled = false;
        }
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

        // Scene Input Controls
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