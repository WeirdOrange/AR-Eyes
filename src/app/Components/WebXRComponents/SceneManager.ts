import { 
    Engine, Scene,
    HemisphericLight, UniversalCamera, 
    Vector3, Color3, Color4,
    MeshBuilder, StandardMaterial,
    WebXRDefaultExperience,
    type IWebXRHitResult,
    WebXRFeatureName,
    WebXRHitTest,
    WebXRState,
    GizmoManager,
    Quaternion,
    TransformNode,
    PointerDragBehavior,
    type Mesh,
    Observer,
    // DynamicTexture, Layer  <- import these again if you re-enable the background below
    } from "@babylonjs/core";
import { GridMaterial } from "@babylonjs/materials/grid";
 
import { MoveMeshCommand, ResizeMeshCommand, RotateMeshCommand } from "../WebXRComponents/Command.ts";
import { SceneBuilderInput } from "./SceneBehaviors";
import { useEditorStore, UseHistoryStore, type Viewpoint } from "./SceneStore";
import { setupCameraControls } from "./BBLCamera";
import { canEdit, getMeta, markSystem, resolveSceneObject, setOutline, type SceneMode } from "./SceneObject";
import { useSettingsStore, type CameraSettings } from "./SettingsStore.ts";

type ToolMode = 'rotate' | 'position' | 'scale' | 'none';

const SELECT_OUTLINE = Color3.White();
const LOCKED_OUTLINE = new Color3(0.96, 0.65, 0.14);

interface DragObservables {
    onDragStartObservable: {add(cb: () => void): unknown};
    onDragEndObservable: {add(cb: () => void): unknown};
}

export class SceneManager {
    public engine: Engine;
    public scene: Scene;
    public camera: UniversalCamera;
    public readonly mode: SceneMode;
    public disposed = false;

    public gizmoManager: GizmoManager | null = null;
    public meshDragBehavior: PointerDragBehavior | null = null;
    private inputManager: SceneBuilderInput;

    private cameraFlight: Observer<Scene> | null = null;
    private groundPlane: Mesh;
    private hookedGizmos = new WeakSet<object>();
    private outlined: TransformNode | null = null;
    private unsubscribeSelection: (() => void) | null = null;

    // public attachPositionHistory: (gizmoAxis:any) => void;
    // public attachRotationHistory: (gizmoAxis:any) => void;
    // public attachRescaleHistory: (gizmoAxis:any) => void;

    constructor(canvas: HTMLCanvasElement, mode: SceneMode = "edit") {
        this.mode = mode;
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);
        this.scene.fogMode = 3;

        // Scene Input Controls
        this.inputManager = new SceneBuilderInput(this.scene);
        this.inputManager._onMeshSelected = (mesh) => {
            useEditorStore.getState().setSelectedMeshId(mesh ? mesh.id : null);
        }
        this.inputManager.attachControl();

        this.unsubscribeSelection = useEditorStore.subscribe((state, prev) => {
            if (state.selectedMeshId !== prev.selectedMeshId || state.revision !== prev.revision) {
                this.applySelection(state.selectedMeshId);
            }
        });

        // Camera
        const camera = new UniversalCamera("camera", new Vector3(0, 5, -15), this.scene);
        camera.setTarget(new Vector3(0, 0, 0));
        camera.attachControl(true);
        setupCameraControls(camera)  
        this.camera = camera;

        const base = { look: camera.angularSensibility, speed: camera.speed };
        const applyCamera = (s: CameraSettings) => {
            camera.angularSensibility = base.look / s.lookSensitivity; // higher sensibility = slower turning, so divide
            camera.speed = base.speed * s.moveSpeed;
        };
        applyCamera(useSettingsStore.getState().camera);
        this.unsubscribeSettings = useSettingsStore.subscribe((state, prev) => {
            if (state.camera !== prev.camera) applyCamera(state.camera);
        });
        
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
        markSystem(gridPlane);
        this.groundPlane = gridPlane;

        const centerWorld: Vector3 = gridPlane.getBoundingInfo().boundingSphere.centerWorld;
        const marker = MeshBuilder.CreateGeodesic("center",{size: 0.2 }, this.scene);
        marker.position.copyFrom(centerWorld);
        
        const markerMat = new StandardMaterial("markerMat", this.scene);
        markerMat.diffuseColor = new Color3(1,1,0);
        markerMat.disableLighting = true;

        marker.material = markerMat;
        marker.setParent(gridPlane);
        markSystem(marker);

        if (this.mode === "edit") this.initEditing();

        this.WebXRHelper();

        this.engine.runRenderLoop(() => {
            this.scene.render();
        })

    }

    private initEditing(): void {
        const gm = new GizmoManager(this.scene);
        gm.positionGizmoEnabled = false;
        gm.rotationGizmoEnabled = false;
        gm.scaleGizmoEnabled = false;
        gm.enableAutoPicking = false;
        gm.usePointerToAttachGizmos = true;
        this.gizmoManager = gm;

        const drag = new PointerDragBehavior({
            dragPlaneNormal: new Vector3(0,1,0)
        })
        this.meshDragBehavior = drag;
 
        let dragStartPos: Vector3 | null = null;
        drag.onDragStartObservable.add(() => {
            const node = drag.attachedNode as TransformNode | null;
            if (node && canEdit(this.mode, node)) dragStartPos = node.position.clone();
        });
 
        drag.onDragEndObservable.add(() => {
            const node = drag.attachedNode as TransformNode | null;
            if (!node || !dragStartPos) return;
 
            node.computeWorldMatrix(true);
            const dragEndPos = node.position.clone();
            if (!dragStartPos.equals(dragEndPos)) {
                const command = new MoveMeshCommand(node.id, dragStartPos, dragEndPos);
                UseHistoryStore.getState().executeCommand(command, this);
            }
            dragStartPos = null;
        })
    }

    private hookGizmoHistory (
        gizmo: DragObservables | null | undefined,
        kind: 'position' | 'rotation' | 'scale'
    ): void {
       if (!gizmo || this.hookedGizmos.has(gizmo)) return;
        this.hookedGizmos.add(gizmo);
 
        let startPos: Vector3 | null = null;
        let startRot: Quaternion | null = null;
        let startScale: Vector3 | null = null;
 
        const attached = () => this.gizmoManager?.attachedNode as TransformNode | null | undefined;
 
        gizmo.onDragStartObservable.add(() => {
            const node = attached();
            if (!node || !canEdit(this.mode, node)) return;
 
            if (kind === 'position') {
                startPos = node.position.clone();
            } else if (kind === 'rotation') {
                if (!node.rotationQuaternion) {
                    node.rotationQuaternion = Quaternion.FromEulerVector(node.rotation);
                }
                startRot = node.rotationQuaternion.clone();
            } else {
                startScale = node.scaling.clone();
            }
        });
 
        gizmo.onDragEndObservable.add(() => {
            const node = attached();
            if (!node) return;
            const history = UseHistoryStore.getState();
 
            // .equals() (value comparison), never != on vectors (reference comparison)
            if (kind === 'position' && startPos) {
                const end = node.position.clone();
                if (!startPos.equals(end)) history.executeCommand(new MoveMeshCommand(node.id, startPos, end), this);
            } else if (kind === 'rotation' && startRot && node.rotationQuaternion) {
                const end = node.rotationQuaternion.clone();
                if (!startRot.equals(end)) history.executeCommand(new RotateMeshCommand(node.id, startRot, end), this);
            } else if (kind === 'scale' && startScale) {
                const end = node.scaling.clone();
                if (!startScale.equals(end)) history.executeCommand(new ResizeMeshCommand(node.id, startScale, end), this);
            }
 
            startPos = null;
            startRot = null;
            startScale = null;
        });
    }

    public captureViewpoint(): Pick<Viewpoint, "position" | "rotation"> {
        const r = (n: number) => Math.round(n * 1000) / 1000;
        const p = this.camera.position;
        const q = this.camera.rotation;
        return {
            position: { x: r(p.x), y: r(p.y), z: r(p.z) },
            rotation: { x: r(q.x), y: r(q.y), z: r(q.z) },
        };
    }

    public applyViewpoint(vp: Viewpoint, animate = true): void {
        const cam = this.camera;
        if (this.cameraFlight) {
            this.scene.onBeforeRenderObservable.remove(this.cameraFlight);
            this.cameraFlight = null;
        }
        // stop any leftover movement or turning inertia
        cam.cameraDirection.set(0, 0, 0);
        cam.cameraRotation.set(0, 0);

        const toPos = new Vector3(vp.position.x, vp.position.y, vp.position.z);
        const toRot = new Vector3(vp.rotation.x, vp.rotation.y, 0);

        if (!animate) {
            cam.position.copyFrom(toPos);
            cam.rotation.copyFrom(toRot);
            return;
        }

        const fromPos = cam.position.clone();
        const fromRot = cam.rotation.clone();
        const dy = Math.atan2(Math.sin(toRot.y - fromRot.y), Math.cos(toRot.y - fromRot.y)); // shortest turn
        const start = performance.now();
        const duration = 700;

        this.cameraFlight = this.scene.onBeforeRenderObservable.add(() => {
            const t = Math.min(1, (performance.now() - start) / duration);
            const e = t * t * (3 - 2 * t); // smoothstep
            cam.position.copyFrom(Vector3.Lerp(fromPos, toPos, e));
            cam.rotation.set(fromRot.x + (toRot.x - fromRot.x) * e, fromRot.y + dy * e, 0);
            if (t >= 1 && this.cameraFlight) {
                this.scene.onBeforeRenderObservable.remove(this.cameraFlight);
                this.cameraFlight = null;
            }
        });
    }
    
    public dispose(): void {
        this.disposed = true;
        this.unsubscribeSelection?.();
        this.unsubscribeSelection = null;
        this.inputManager.detachControl();
        this.gizmoManager?.dispose();
        this.scene.dispose();
        this.engine.dispose();
    }

    private applySelection(id: string | null): void {
        if (this.disposed) return;
        setOutline(this.outlined, false);

        const node = id ? this.getObject(id): null;
        this.outlined = node;
        this.inputManager.syncSelected(node);

        if (node && node.isEnabled()) {
            setOutline(node, true, getMeta(node)?.locked ? LOCKED_OUTLINE : SELECT_OUTLINE);
        }
    }

    // Spawn in front of camera
    public getSpawnPoint(maxDistance = 30, fallbackDistance = 4): Vector3 {
        const ray = this.camera.getForwardRay(maxDistance);
        const hit = this.scene.pickWithRay(ray, (m) =>
            m.isEnabled() && m.isVisible && (m === this.groundPlane || !!resolveSceneObject(m))
        );
        if (hit?.hit && hit.pickedPoint) return hit.pickedPoint.clone();

        // Nothing in range (looking at the sky or the horizon): in front of the camera on the floor
        const cam = this.camera;
        const forward = cam.getForwardRay(1).direction;
        const flat = new Vector3(forward.x, 0, forward.z);
        if (flat.lengthSquared() < 1e-6) return new Vector3(cam.position.x, 0, cam.position.z);
        flat.normalize();
        return new Vector3(cam.position.x + flat.x * fallbackDistance, 0, cam.position.z + flat.z * fallbackDistance);
    }

    public getObject(id: string): TransformNode | null {
        const node = this.scene.getNodeById(id);
        return node instanceof TransformNode ? node : null;
    }

    // GizmoManager Settings
    public showGizmoMode(meshId:string | null, mode: ToolMode): void {
        if (!this.gizmoManager || !this.meshDragBehavior) return;

        // Detach any previous drag behavior
        if (this.meshDragBehavior.attachedNode) {
            this.meshDragBehavior.attachedNode.removeBehavior(this.meshDragBehavior)
        }

        const node = meshId ? this.getObject(meshId): null;
        
        if (!node || !canEdit(this.mode, node)) {
            this.gizmoManager.attachToNode(null);
            this.gizmoManager.positionGizmoEnabled = false;
            this.gizmoManager.rotationGizmoEnabled = false;
            this.gizmoManager.scaleGizmoEnabled = false;
            return;
        }

        this.gizmoManager.attachToNode(node);
        this.gizmoManager.positionGizmoEnabled = (mode === "position");
        this.gizmoManager.rotationGizmoEnabled = (mode === "rotate");
        this.gizmoManager.scaleGizmoEnabled = (mode === "scale");

        if (mode === "position") {    
            if (this.gizmoManager.gizmos.positionGizmo) {
                this.gizmoManager.gizmos.positionGizmo.planarGizmoEnabled = true;
                this.hookGizmoHistory(this.gizmoManager.gizmos.positionGizmo, "position")
            }
            node.addBehavior(this.meshDragBehavior);

        } else if (mode == "rotate") {
            if (this.gizmoManager.gizmos.rotationGizmo) {
                this.hookGizmoHistory(this.gizmoManager.gizmos.rotationGizmo, "rotation")
            }
        } else if (mode == "scale") {
            if (this.gizmoManager.gizmos.scaleGizmo) {
                this.hookGizmoHistory(this.gizmoManager.gizmos.scaleGizmo, "scale")
            }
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

            // const featuresManager = xrHelper.baseExperience.featuresManager;

            // Ring Marker for hit-test placement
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

            const previousClearColor = this.scene.clearColor.clone();
            xrHelper.baseExperience.onStateChangedObservable.add((state) => {
                console.log("WebXR State Changed: ", state);
                if (state === WebXRState.IN_XR) {
                    this.groundPlane.setEnabled(false);
                    this.scene.fogMode = Scene.FOGMODE_NONE;
                    this.scene.clearColor = new Color4(0, 0, 0, 0);
                    console.log("WebXR AR Session Started.");
                } else if (state === WebXRState.NOT_IN_XR) {
                    this.groundPlane.setEnabled(true);
                    this.scene.fogMode = Scene.FOGMODE_LINEAR;
                    this.scene.clearColor = previousClearColor;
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