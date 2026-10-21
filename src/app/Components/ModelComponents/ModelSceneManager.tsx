import "@babylonjs/loaders/glTF";
import {
    ArcRotateCamera, Color3, Engine,
    HemisphericLight, ImportMeshAsync, LinesMesh, MeshBuilder,
    Observer,
    Plane,
    Scene, StandardMaterial, Tools, TransformNode,
    Vector3, WebXRFeatureName, WebXRState,
    type IWebXRHitResult, type WebXRDefaultExperience,
    type WebXRHitTest,
} from "@babylonjs/core";
import { frameNode, getNodeBounds, type NodeBounds } from "./FrameCamera"; 

export interface CropBox {
    minX: number; maxX: number;
    minY: number; maxY: number;
    minZ: number; maxZ: number;
}

export interface ModelEditState {
    scale: number;
    /** Euler rotation in degrees. */
    rotation: { x: number; y: number; z: number };
    crop: CropBox;
}
 
export const DEFAULT_CROP: CropBox = { minX: 0, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 1 };
export const DEFAULT_EDIT_STATE: ModelEditState = {
    scale: 1,
    rotation: { x: 0, y: 0, z: 0 },
    crop: DEFAULT_CROP,
};
 
export const MIN_CROP_GAP = 0.02;
 
const clamp = (v: unknown, lo: number, hi: number, fallback: number) => {
    const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return Math.min(hi, Math.max(lo, n));
};


export function normalizeEditState(raw: unknown): ModelEditState {
    const r = (raw ?? {}) as Partial<ModelEditState>;
    const c = (r.crop ?? {}) as Partial<CropBox>;
 
    const axis = (min: unknown, max: unknown): [number, number] => {
        const lo = clamp(min, 0, 1 - MIN_CROP_GAP, 0);
        const hi = clamp(max, lo + MIN_CROP_GAP, 1, 1);
        return [lo, hi];
    };
    const [minX, maxX] = axis(c.minX, c.maxX);
    const [minY, maxY] = axis(c.minY, c.maxY);
    const [minZ, maxZ] = axis(c.minZ, c.maxZ);
 
    return {
        scale: clamp(r.scale, 0.01, 100, 1),
        rotation: {
            x: clamp(r.rotation?.x, -360, 360, 0),
            y: clamp(r.rotation?.y, -360, 360, 0),
            z: clamp(r.rotation?.z, -360, 360, 0),
        },
        crop: { minX, maxX, minY, maxY, minZ, maxZ },
    };
}
 
export const editStatesEqual = (a: ModelEditState, b: ModelEditState) => JSON.stringify(a) === JSON.stringify(b);
 
const isDefaultCrop = (c: CropBox) => c.minX <= 0 && c.minY <= 0 && c.minZ <= 0 && c.maxX >= 1 && c.maxY >= 1 && c.maxZ >= 1;
 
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

     private editRoot: TransformNode;
    private contentRoot: TransformNode;
    private model: TransformNode | null = null;
    private pointCloud: TransformNode | null = null;
    private callbacks: ModelSceneCallbacks;
 
    private baseBounds: NodeBounds | null = null;
    private editState: ModelEditState;
    private cropHelper: LinesMesh | null = null;
    private cropHelperVisible = false;
    private lastMatrixFlag = -1;
    private beforeRenderObserver: Observer<Scene> | null = null;
    private xrHelper: WebXRDefaultExperience | null = null;

    private handleResize = () => this.engine.resize();

    constructor(
        canvas: HTMLCanvasElement,
        assetUrl: string,
        pointCloudUrl?: string,
        callbacks: ModelSceneCallbacks = {},
        initialEdit?: ModelEditState,
    ) {
        this.assetUrl = assetUrl;
        this.pointCloudUrl = pointCloudUrl;
        this.callbacks = callbacks;
        this.editState = normalizeEditState(initialEdit);

        this.engine = new Engine(canvas, true);
        this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
        this.scene = new Scene(this.engine);

        // Camera
        this.camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 10, Vector3.Zero(), this.scene);
        this.camera.attachControl(canvas, true);
        this.camera.wheelPrecision = 0.2
        
        // Lighting
        const light = new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        this.editRoot = new TransformNode("editRoot", this.scene);
        this.contentRoot = new TransformNode("contentRoot", this.scene);
        this.contentRoot.parent = this.editRoot;

        this.beforeRenderObserver = this.scene.onBeforeRenderObservable.add(() => this.syncClipPlanes());
        
        if (this.assetUrl != "") {
            this.load(this.assetUrl, "modelAnchor")
                .then((anchor) => {
                    if (!anchor) return;
                    
                    this.model = anchor;
                    this.model = anchor;
                    this.onAssetLoaded(anchor, true);

                    // frameNode(this.camera, anchor);
                    // this.callbacks.onModelLoaded?.();
                })
                .catch((error) => this.fail("Couldn't load the 3D model", error));
        }

        if (this.pointCloudUrl) {
             this.load(this.pointCloudUrl, "pcAnchor")
                .then((anchor) => {
                    if (!anchor) return;
                    this.pointCloud = anchor;
                    anchor.setEnabled(false);
                    this.onAssetLoaded(anchor, false);

                    // anchor.setEnabled(false);
                    // Only frame on the point cloud when there is no model to look at
                    // if (!this.model) frameNode(this.camera, anchor);
                })
                .catch((error) => this.fail("Couldn't load the point cloud.", error));
        }

        void this.WebXRHelper();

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

    private onAssetLoaded(anchor: TransformNode, isModel: boolean) {
        if (this.disposed) return;
 
        if (!this.baseBounds || isModel) {
            const bounds = getNodeBounds(anchor, this.contentRoot);
            if (bounds) {
                this.baseBounds = bounds;
                this.contentRoot.position.copyFrom(Vector3.Center(bounds.min, bounds.max).negate());
            }
        }
 
        this.applyEditState(this.editState);
 
        // Only frame the camera on the point cloud when there is no model to look at.
        if (isModel || !this.model) {
            frameNode(this.camera, this.contentRoot);
            this.callbacks.onModelLoaded?.();
        }
    }

    public getEditState(): ModelEditState {
        return normalizeEditState(this.editState);
    }

    public getBaseSize(): { x: number; y: number; z: number } | null {
        if (!this.baseBounds) return null;
        const d = this.baseBounds.max.subtract(this.baseBounds.min);
        return { x: d.x, y: d.y, z: d.z };
    }
 
    public applyEditState(next: ModelEditState) {
        this.editState = normalizeEditState(next);
        const { scale, rotation } = this.editState;
        const toRad = Math.PI / 180;
 
        this.editRoot.scaling.setAll(scale);
        this.editRoot.rotation.set(rotation.x * toRad, rotation.y * toRad, rotation.z * toRad);
 
        this.rebuildCropHelper();
        this.syncClipPlanes(true);
    }
 
    public setCropBoxVisible(visible: boolean) {
        this.cropHelperVisible = visible;
        this.cropHelper?.setEnabled(visible);
    }

    // Recenter Model
    public fitToView() {
        frameNode(this.camera, this.contentRoot);
    }
 
    private cropCorners() {
        if (!this.baseBounds) return null;
        const { min, max } = this.baseBounds;
        const c = this.editState.crop;
        const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
        return {
            x0: lerp(min.x, max.x, c.minX), x1: lerp(min.x, max.x, c.maxX),
            y0: lerp(min.y, max.y, c.minY), y1: lerp(min.y, max.y, c.maxY),
            z0: lerp(min.z, max.z, c.minZ), z1: lerp(min.z, max.z, c.maxZ),
        };
    }
 
    private rebuildCropHelper() {
        this.cropHelper?.dispose();
        this.cropHelper = null;
 
        const b = this.cropCorners();
        if (!b) return;

        const inset = (lo: number, hi: number) => {
            const e = (hi - lo) * 0.002;
            return [lo + e, hi - e] as const;
        };
        const [x0, x1] = inset(b.x0, b.x1);
        const [y0, y1] = inset(b.y0, b.y1);
        const [z0, z1] = inset(b.z0, b.z1);
 
        const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
        const lines = [
            [v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1), v(x0, y0, z0)],
            [v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1), v(x0, y1, z0)],
            [v(x0, y0, z0), v(x0, y1, z0)],
            [v(x1, y0, z0), v(x1, y1, z0)],
            [v(x1, y0, z1), v(x1, y1, z1)],
            [v(x0, y0, z1), v(x0, y1, z1)],
        ];
 
        const helper = MeshBuilder.CreateLineSystem("cropBox", { lines }, this.scene);
        helper.parent = this.contentRoot;
        helper.color = new Color3(0.36, 0.45, 1);
        helper.isPickable = false;
        helper.renderingGroupId = 1; // drawn on top, so the box stays visible through the model
        helper.metadata = { ignoreBounds: true };
        helper.setEnabled(this.cropHelperVisible);
        this.cropHelper = helper;
    }

    private syncClipPlanes(force = false) {
        const scene = this.scene;
        const b = this.cropCorners();
 
        if (!b || isDefaultCrop(this.editState.crop)) {
            if (scene.clipPlane) {
                scene.clipPlane = scene.clipPlane2 = scene.clipPlane3 = null;
                scene.clipPlane4 = scene.clipPlane5 = scene.clipPlane6 = null;
            }
            this.lastMatrixFlag = -1;
            return;
        }
 
        this.contentRoot.computeWorldMatrix(true);
        const world = this.contentRoot.getWorldMatrix();
        if (!force && world.updateFlag === this.lastMatrixFlag) return;
        this.lastMatrixFlag = world.updateFlag;
 
        const planes = [
            new Plane(-1, 0, 0, b.x0), new Plane(1, 0, 0, -b.x1),
            new Plane(0, -1, 0, b.y0), new Plane(0, 1, 0, -b.y1),
            new Plane(0, 0, -1, b.z0), new Plane(0, 0, 1, -b.z1),
        ].map((p) => p.transform(world)); // model space -> world space
 
        scene.clipPlane = planes[0];
        scene.clipPlane2 = planes[1];
        scene.clipPlane3 = planes[2];
        scene.clipPlane4 = planes[3];
        scene.clipPlane5 = planes[4];
        scene.clipPlane6 = planes[5];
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

    public dispose(): void {
        if (this.disposed) return;
        this.disposed = true;
        window.removeEventListener("resize", this.handleResize);
        this.scene.onBeforeRenderObservable.remove(this.beforeRenderObserver);
        this.xrHelper?.dispose();
        this.engine.stopRenderLoop();
        this.scene.dispose();
        this.engine.dispose();
    }

    // WebXR Settings
    private async WebXRHelper(): Promise<void> {
        console.log("Initializing WebXR AR...");
        try {
            const xrHelper = await this.scene.createDefaultXRExperienceAsync({
                uiOptions: {
                    sessionMode: "immersive-ar",
                    referenceSpaceType: "local-floor"
                },
                optionalFeatures: true
            });

            if (this.disposed) {
                xrHelper.dispose();
                return;
            }
            this.xrHelper = xrHelper;
            console.log("WebXR AR successfully initialized.");

            const featuresManager = xrHelper.baseExperience.featuresManager;

            const reticle = MeshBuilder.CreateTorus("marker", { diameter: 0.2, thickness: 0.01, tessellation: 32 }, this.scene);
            const reticleMaterial = new StandardMaterial("markerMat", this.scene);
            reticleMaterial.diffuseColor = new Color3(0, 1, 0);
            reticle.material = reticleMaterial;
            reticle.isPickable = false;
            reticle.metadata = { ignoreBounds: true };
            reticle.isVisible = false;
    
            const hitTest = xrHelper.baseExperience.featuresManager.enableFeature(
                WebXRFeatureName.HIT_TEST,
                "latest",
                { entityTypes: ["plane"] },
            ) as WebXRHitTest;
 
            let lastHit: IWebXRHitResult | null = null;
            hitTest.onHitTestResultObservable.add((results) => {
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
                if (xrHelper.baseExperience.state !== WebXRState.IN_XR || !lastHit) return;
 
                const active = this.model?.isEnabled() ? this.model : (this.pointCloud ?? this.model);
                const bounds = active ? getNodeBounds(active) : null;
                if (!bounds) return;
 
                const cx = (bounds.min.x + bounds.max.x) / 2;
                const cz = (bounds.min.z + bounds.max.z) / 2;
                this.editRoot.position.x += lastHit.position.x - cx;
                this.editRoot.position.y += lastHit.position.y - bounds.min.y;
                this.editRoot.position.z += lastHit.position.z - cz;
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
            // this.scene.onPointerDown = () => {
            //     if (xrHelper.baseExperience.state !== WebXRState.IN_XR || !lastHit || !this.model) return;
    
            //     const bounds = getNodeBounds(this.model);
            //     const liftToFloor = bounds ? this.model.position.y - bounds.min.y : 0; // origin -> bottom of the model
            //     this.model.position.set(lastHit.position.x, lastHit.position.y + liftToFloor, lastHit.position.z);
            // };
        } catch (error) {
            console.log("WebXR AR not supported or initialization failed: ", error)
        }
    }
}