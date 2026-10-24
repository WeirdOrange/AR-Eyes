import "@babylonjs/loaders/glTF";
import {
    ArcRotateCamera, Color3, Engine,
    HemisphericLight, ImportMeshAsync, LinesMesh, Mesh, MeshBuilder,
    Observer,
    Plane,
    PointerEventTypes,
    Quaternion,
    Scene, StandardMaterial, Tools, TransformNode,
    Vector3, WebXRFeatureName, WebXRState,
    type IWebXRHitResult, type WebXRDefaultExperience,
    Ray,
    type WebXRHitTest,
    PointerInfo,
    Matrix,
} from "@babylonjs/core";
import { frameNode, getNodeBounds, type NodeBounds } from "./FrameCamera"; 
export interface FileBox {
    min: [number, number, number];
    max: [number, number, number];
}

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

export type ARPhase = "searching" | "following" | "placed";

export interface ModelSceneCallbacks {
    onModelLoaded?: () => void;
    onError?: (message: string) => void;
    onARPhaseChange?: (phase: ARPhase | null) => void;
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

    private pointerXRObserver: Observer<PointerInfo> | null = null;
    private xrTouchStartX: number | null = null;
    private xrTouchLastX: number | null = null;
    private lastDragTime = 0;

    private static readonly AR_TARGET_METERS = 1;
    private static readonly AR_ROTATE_SPEED = 3;
    private static readonly AR_DRAG_THRESHOLD = 0.02;

    private arFit = 1;
    private arYaw = 0;
    private arDistance = 1.5;
    private xrActiveInput: XRInputSource | null = null;
    private lastRayDir: Vector3 | null = null;
    private dragAccum = 0;
    private isARDragging = false;

    private arPhase: ARPhase | null = null;
    private hit: { position: Vector3; rotation: Quaternion | null } | null = null;
    private reticle: Mesh | null = null;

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
        this.camera.wheelPrecision = 100
        this.camera.speed = 100
        
        // Lighting
        const light = new HemisphericLight("light1", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        this.editRoot = new TransformNode("editRoot", this.scene);
        this.contentRoot = new TransformNode("contentRoot", this.scene);
        this.contentRoot.parent = this.editRoot;

        this.pointerXRObserver = this.scene.onPointerObservable.add((pi) => {
            if (this.arPhase !== "placed") return;

            if (pi.type === PointerEventTypes.POINTERDOWN) {
                this.xrTouchStartX = this.scene.pointerX;
                this.xrTouchLastX = this.scene.pointerX;
            } else if (pi.type === PointerEventTypes.POINTERMOVE && this.xrTouchStartX !== null) {
                const diff = this.scene.pointerX - this.xrTouchStartX;
                // Drag threshold of 10 pixels to confirm intentional rotation
                if (Math.abs(diff) > 10) {
                    this.lastDragTime = Date.now();
                    if (this.xrTouchLastX !== null) {
                        const deltaX = this.scene.pointerX - this.xrTouchLastX;
                        this.editRoot.rotationQuaternion = null; // Clear quaternion to prioritize Euler angles
                        this.editRoot.rotation.y -= deltaX * 0.01; // Adjust the 0.01 multiplier to change rotation speed
                    }
                }
                this.xrTouchLastX = this.scene.pointerX;
            } else if (pi.type === PointerEventTypes.POINTERUP || pi.type === PointerEventTypes.POINTEROUT) {
                this.xrTouchStartX = null;
                this.xrTouchLastX = null;
            }
        });

        this.beforeRenderObserver = this.scene.onBeforeRenderObservable.add(() => {
            this.updateARFollow();
            this.syncClipPlanes();
        });
        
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
        const { scale } = this.editState;
        this.editRoot.scaling.setAll(scale * this.arFit);
        this.applyOrientation();
        this.rebuildCropHelper();
        this.syncClipPlanes(true);
    }

    private applyOrientation() {
        const { rotation } = this.editState;
        const toRad = Math.PI / 180;
        this.editRoot.rotationQuaternion = null;
        this.editRoot.rotation.set(
            rotation.x * toRad,
            rotation.y * toRad + this.arYaw,
            rotation.z * toRad,
        );
    }
 
    public setCropBoxVisible(visible: boolean) {
        this.cropHelperVisible = visible;
        this.cropHelper?.setEnabled(visible);
    }

    // Recenter Model
    public fitToView() {
        frameNode(this.camera, this.contentRoot);
    }
 
    public getFileSpaceTransforms(): { model: number[] | null; pointCloud: number[] | null } | null {
        const { scale, rotation } = this.editState;
        const unchanged = Math.abs(scale - 1) < 1e-6 && rotation.x === 0 && rotation.y === 0 && rotation.z === 0;
        if (unchanged || !this.baseBounds) return null;

        const toRad = Math.PI / 180;
        const E = Matrix.Compose(
            new Vector3(scale, scale, scale),
            Quaternion.RotationYawPitchRoll(rotation.y * toRad, rotation.x * toRad, rotation.z * toRad),
            Vector3.Zero(),
        );
        const centre = Vector3.Center(this.baseBounds.min, this.baseBounds.max);
        const C = Matrix.Translation(-centre.x, -centre.y, -centre.z);

        const build = (anchor: TransformNode | null): number[] | null => {
            if (!anchor) return null;

            let top = Matrix.Identity();
            const kids = anchor.getChildren(undefined, true);
            if (kids.length === 1 && kids[0] instanceof TransformNode) {
                const contentWorld = this.contentRoot.computeWorldMatrix(true).clone();
                top = kids[0].computeWorldMatrix(true).multiply(contentWorld.invert());
            }
            return Array.from(top.multiply(C).multiply(E).multiply(top.clone().invert()).m);
        };

        return { model: build(this.model), pointCloud: build(this.pointCloud) };
    }

    public getFileSpaceCropBoxes(): { model: FileBox | null; pointCloud: FileBox | null } | null {
        const c = this.cropCorners();
        if (!c || isDefaultCrop(this.editState.crop)) return null;

        const corners: Vector3[] = [];
        for (const x of [c.x0, c.x1]) for (const y of [c.y0, c.y1]) for (const z of [c.z0, c.z1]) corners.push(new Vector3(x, y, z));

        const toFileBox = (anchor: TransformNode | null): FileBox | null => {
            if (!anchor) return null;

            // The loader's top node relative to contentRoot; its inverse takes contentRoot space back to file space.
            let toFile = Matrix.Identity();
            const kids = anchor.getChildren(undefined, true);
            if (kids.length === 1 && kids[0] instanceof TransformNode) {
                const contentWorld = this.contentRoot.computeWorldMatrix(true).clone();
                const topRelative = kids[0].computeWorldMatrix(true).multiply(contentWorld.invert());
                toFile = topRelative.clone().invert();
            }

            const min = new Vector3(Infinity, Infinity, Infinity);
            const max = new Vector3(-Infinity, -Infinity, -Infinity);
            for (const corner of corners) {
                const p = Vector3.TransformCoordinates(corner, toFile);
                min.minimizeInPlace(p);
                max.maximizeInPlace(p);
            }
            return { min: [min.x, min.y, min.z], max: [max.x, max.y, max.z] };
        };

        return { model: toFileBox(this.model), pointCloud: toFileBox(this.pointCloud) };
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
        if (this.pointerXRObserver) this.scene.onPointerObservable.remove(this.pointerXRObserver);
        this.scene.onBeforeRenderObservable.remove(this.beforeRenderObserver);
        this.xrHelper?.dispose();
        this.engine.stopRenderLoop();
        this.scene.dispose();
        this.engine.dispose();
    }

    // WebXR Settings
    private setARPhase(phase: ARPhase | null) {
        if (this.arPhase === phase) return;
        this.arPhase = phase;
        this.callbacks.onARPhaseChange?.(phase);
    }

    private visibleWorldBounds(): NodeBounds | null {
        const c = this.cropCorners();
        if (!c) return null;
 
        this.contentRoot.computeWorldMatrix(true);
        const world = this.contentRoot.getWorldMatrix();
        const min = new Vector3(Infinity, Infinity, Infinity);
        const max = new Vector3(-Infinity, -Infinity, -Infinity);
 
        for (const x of [c.x0, c.x1]) for (const y of [c.y0, c.y1]) for (const z of [c.z0, c.z1]) {
            const p = Vector3.TransformCoordinates(new Vector3(x, y, z), world);
            min.minimizeInPlace(p);
            max.maximizeInPlace(p);
        }
        return { min, max };
    }

    private enterAR() {
        const size = this.getBaseSize();
        this.arFit = 1;
        this.arYaw = 0;
        if (size) {
            const longest = Math.max(size.x, size.y, size.z) * this.editState.scale;
            const sizeWasSetByUser = Math.abs(this.editState.scale - 1) > 1e-3;
            if (!sizeWasSetByUser && longest > 0 && (longest < 0.1 || longest > 10)) {
                this.arFit = ModelSceneManager.AR_TARGET_METERS / longest;
            }
            const shown = longest * this.arFit;
            this.arDistance = Math.min(5, Math.max(0.8, shown * 1.5));
        }
        this.applyEditState(this.editState);

        this.editRoot.position.setAll(0);
        this.editRoot.setEnabled(false);   // shown on the first frame with a valid camera pose
        this.setARPhase("searching");
    }
 
    private exitAR() {
        this.arFit = 1;
        this.arYaw = 0;
        this.xrActiveInput = null;
        this.editRoot.position.setAll(0);
        this.editRoot.setEnabled(true);
        this.applyEditState(this.editState);
        this.setARPhase(null);
    }

    private updateARFollow() {
        if (this.arPhase === null || this.arPhase === "placed") return;
        const cam = this.xrHelper?.baseExperience.camera;
        if (!cam) return;

        const first = this.arPhase === "searching";
        if (first) {
            this.editRoot.setEnabled(true);
            this.setARPhase("following");
        }

        // editRoot's origin is the model's centre, so this puts the centre in front of the lens
        const ray = cam.getForwardRay();
        const target = cam.position.add(ray.direction.scale(this.arDistance));

        // Snap on the first frame, then ease so the model doesn't feel rigidly glued to the camera
        const t = first ? 1 : 1 - Math.exp(-this.engine.getDeltaTime() / 80);
        this.editRoot.position = Vector3.Lerp(this.editRoot.position, target, t);
        this.editRoot.computeWorldMatrix(true);
    }

    // private updateARDrag() {
    //     const xr = this.xrHelper;
    //     const cam = xr?.baseExperience.camera;
    //     if (!xr || !cam || !this.xrActiveInput || this.arPhase === null || !this.model) {
    //         this.lastRayDir = null;
    //         return;
    //     }
    //     const controller = xr.input.controllers.find((c) => c.inputSource === this.xrActiveInput);
    //     if (!controller) return;

    //     const ray = new Ray(Vector3.Zero(), Vector3.Forward());
    //     controller.getWorldPointerRayToRef(ray);
    //     const dir = ray.direction.clone();

    //     if (this.lastRayDir) {
    //         const right = cam.getDirection(Vector3.Right());
    //         const dx = Vector3.Dot(dir.subtract(this.lastRayDir), right);

    //         this.dragAccum += dx;
    //         if (!this.isARDragging && Math.abs(this.dragAccum) > ModelSceneManager.AR_DRAG_THRESHOLD) {
    //             this.isARDragging = true;
    //         }
    //         if (this.isARDragging) {
    //             this.lastDragTime = Date.now();               // stops the trailing "select" from toggling placement
    //             this.arYaw -= dx * ModelSceneManager.AR_ROTATE_SPEED;   // flip the sign if it spins the wrong way
    //             this.applyOrientation();
    //         }
    //     }
    //     this.lastRayDir = dir;
    // }

    private onXRSelect = () => {
        if (Date.now() - this.lastDragTime < 200) return;

        if (this.arPhase === "following") {
            this.setARPhase("placed");
        } else if (this.arPhase === "placed") {
            this.setARPhase("following");
        }
    };

    private async WebXRHelper(): Promise<void> {
        console.log("Initializing WebXR AR...");
        try {
            const xrHelper = await this.scene.createDefaultXRExperienceAsync({
                uiOptions: {
                    sessionMode: "immersive-ar",
                    // referenceSpaceType: "local-floor"
                },
                optionalFeatures: true
            });

            if (this.disposed) {
                xrHelper.dispose();
                return;
            }
            this.xrHelper = xrHelper;
            console.log("WebXR AR successfully initialized.");

            xrHelper.baseExperience.sessionManager.onXRSessionInit.add((session) => {
                session.addEventListener("select", this.onXRSelect);
                session.addEventListener("selectstart", (e: XRInputSourceEvent) => {
                    this.xrActiveInput = e.inputSource;
                    this.lastRayDir = null;
                    this.dragAccum = 0;
                    this.isARDragging = false;
                });
                session.addEventListener("selectend", () => {
                    this.xrActiveInput = null;
                    this.lastRayDir = null;
                });
            });

            xrHelper.baseExperience.onStateChangedObservable.add((state) => {
                if (state === WebXRState.IN_XR) this.enterAR();
                else if (state === WebXRState.NOT_IN_XR) this.exitAR();
            });
            
        } catch (error) {
            console.log("WebXR AR not supported or initialization failed: ", error)
        }
    }
}