import { Color3, Mesh, MeshBuilder, StandardMaterial, Vector3, type Scene } from "@babylonjs/core";
import { markSystem } from "./SceneObject";
import type { Viewpoint } from "./SceneStore";

const EYE_HEIGHT = 1.5;      // AR uses the real device height, so the ghost assumes a typical one
const FOV = 0.9;             // vertical, radians (about 50°). Phones in AR are roughly 50-70°
const ASPECT = 9 / 16;       // portrait phone
const DEPTH = 0.8;
const COLOR = new Color3(0.2, 0.85, 1);

export class ViewpointGhost {
    private root: Mesh;
    private hasViewpoint = false;
    private suppressed = false;

    constructor(scene: Scene) {
        // Origin sits on the floor, so scaling it never sinks the ring below y=0
        const root = new Mesh("viewpointGhost", scene);
        root.isPickable = false;
        root.setEnabled(false);
        markSystem(root);
        this.root = root;

        const halfH = Math.tan(FOV / 2) * DEPTH;
        const halfW = halfH * ASPECT;
        const E = (x: number, y: number, z: number) => new Vector3(x, y + EYE_HEIGHT, z); // eye-relative
        const apex = E(0, 0, 0);
        const tl = E(-halfW, halfH, DEPTH), tr = E(halfW, halfH, DEPTH);
        const br = E(halfW, -halfH, DEPTH), bl = E(-halfW, -halfH, DEPTH);

        const foot = new Vector3(0, 0.02, 0);
        const tip = new Vector3(0, 0.02, 0.7);

        const sys = MeshBuilder.CreateLineSystem("viewpointGhostLines", {
            lines: [
                [apex, tl], [apex, tr], [apex, br], [apex, bl],
                [tl, tr, br, bl, tl],
                [E(-halfW * 0.4, halfH, DEPTH), E(0, halfH * 1.25, DEPTH), E(halfW * 0.4, halfH, DEPTH)], // "up" tick
                [apex, foot],                                                                            // drop to floor
                [foot, tip],
                [new Vector3(-0.1, 0.02, 0.58), tip, new Vector3(0.1, 0.02, 0.58)],                      // arrowhead
            ],
        }, scene);
        sys.color = COLOR;
        sys.isPickable = false;
        sys.renderingGroupId = 1; // draw over the scene so it reads as a guide even behind walls
        sys.parent = root;
        markSystem(sys);

        const ring = MeshBuilder.CreateTorus("viewpointGhostFoot", { diameter: 0.5, thickness: 0.025, tessellation: 32 }, scene);
        const mat = new StandardMaterial("viewpointGhostMat", scene);
        mat.emissiveColor = COLOR;
        mat.disableLighting = true;
        ring.material = mat;
        ring.position.y = 0.02;
        ring.isPickable = false;
        ring.renderingGroupId = 1;
        ring.parent = root;
        markSystem(ring);

        scene.onBeforeRenderObservable.add(() => {
            const cam = scene.activeCamera;
            let want = this.hasViewpoint && !this.suppressed && !!cam;
            if (want && cam) {
                const d = Vector3.Distance(cam.globalPosition, root.position);
                want = d > 1.2;                                           // you're standing on it: hide
                root.scaling.setAll(Math.min(4, Math.max(1, d / 8)));    // grow with distance so it stays findable
            }
            if (root.isEnabled() !== want) root.setEnabled(want);
        });
    }

    public show(vp: Viewpoint | null): void {
        this.hasViewpoint = !!vp;
        if (!vp) return;
        this.root.position.set(vp.position.x, 0, vp.position.z);
        this.root.rotation.set(0, vp.rotation.y, 0); // yaw only: pitch isn't honored in AR
    }

    public setSuppressed(v: boolean): void { this.suppressed = v; }
    public dispose(): void { this.root.dispose(false, true); }
}