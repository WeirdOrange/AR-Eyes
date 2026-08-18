import { 
    Engine, Scene,
    HemisphericLight, UniversalCamera, 
    Vector3, Color3,
    MeshBuilder, StandardMaterial,
    Color4,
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
        const camera = new UniversalCamera("camera", new Vector3(0, 5, -10), this.scene); 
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
        
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }
    
    public dispose(): void {
        this.inputManager.detachControl();
        this.scene.dispose();
        this.engine.dispose();
    }
}

export class ARSceneManager {
    public engine: Engine;
    public scene: Scene;
    // private inputManager: SceneBuilderInput;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true, {
            alpha: true,
            premultipliedAlpha: false,
            preserveDrawingBuffer: true,
        });
        this.scene = new Scene(this.engine);
        this.scene.fogMode = 3;
        this.scene.clearColor = new Color4(0,0,0,0);

        // this.inputManager = new SceneBuilderInput(this.scene);
        // this.inputManager._onMeshSelected = (mesh) => {
        //     useEditorStore.getState().setSelectedMeshId(mesh ? mesh.id : null);
        // }
        // this.inputManager.attachControl();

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