/* eslint-disable @typescript-eslint/no-explicit-any */
import { 
    MeshBuilder, 
    PointerDragBehavior, 
    Quaternion,
    Vector3 
} from "@babylonjs/core";
import { SceneManager } from "./SceneManager";
import { useEditorStore } from "./SceneStore";

export interface InputCommand {
    // UNDO AND EXECUTE ACTIONS THROUGH COMMANDS
    execute(manager:SceneManager): void;
    undo(manager:SceneManager): void;
}


// Command for Removing existing Mesh Object
export class RemoveMeshObjCommand implements InputCommand {
    protected meshId: string;
    private wasSelected: boolean = false;
    // public name: string;

    constructor (meshId: string){
        this.meshId = meshId;
        // this.name = `Removed ${this.meshId}`;
    }

    execute(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        if (mesh) {
            mesh.setEnabled(false); // Hide and Disable Interactions

            const currentSelection = useEditorStore.getState().selectedMeshId;
            if (currentSelection === this.meshId) {
                this.wasSelected = true;
                useEditorStore.getState().setSelectedMeshId(null);
            }
        }
        console.log("Deleted Mesh ", this.meshId);
    }
    
    undo(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        // this.name = `Undo Delete ${this.meshId}`;
        if (mesh) {
            mesh.setEnabled(true);
            
            if (this.wasSelected) { // Reselect after undo if it was previously selected
                useEditorStore.getState().setSelectedMeshId(this.meshId);
            }
        }
        console.log("Undo Deleted Mesh");
    }
}

// Command for Adding new Mesh Object
export class AddMeshObjCommand extends RemoveMeshObjCommand implements InputCommand {
    private type: string;
    private spawnPosition: Vector3;
    private options: any;
    // public name: string;

    constructor ( meshId:string, type: string, spawnPosition: Vector3, options: any){
        super(meshId);
        this.type = type;
        this.spawnPosition = spawnPosition;
        this.options = options;
        // this.name = `Added ${this.meshId}`;
    }

    execute(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        if (mesh) {
            super.undo(manager);
        } else {
            switch (this.type){
                case "box": {
                    // const box = MeshBuilder.CreateBox(`box_${Date.now()}`, {size: 2}, this.scene);
                    const box = MeshBuilder.CreateBox(this.meshId, this.options, manager.scene);
                    box.position = this.spawnPosition;
                    const pointerDragBehavior = new PointerDragBehavior ({
                        dragPlaneNormal: new Vector3(0,1,0)
                    });
                    // box.addBehavior(pointerDragBehavior);
                    console.log("Added Mesh ", this.meshId);
                    break;
                }
                case "capsule": {
                    // const box = MeshBuilder.CreateBox(`box_${Date.now()}`, {size: 2}, this.scene);
                    const box = MeshBuilder.CreateCapsule(this.meshId, this.options, manager.scene);
                    box.position = this.spawnPosition;
                    const pointerDragBehavior = new PointerDragBehavior ({
                        dragPlaneNormal: new Vector3(0,1,0)
                    });
                    // box.addBehavior(pointerDragBehavior);
                    console.log("Added Mesh ", this.meshId);
                    break;
                }
                case "cylinder": {
                    // const box = MeshBuilder.CreateBox(`box_${Date.now()}`, {size: 2}, this.scene);
                    const box = MeshBuilder.CreateCylinder(this.meshId, this.options, manager.scene);
                    box.position = this.spawnPosition;
                    const pointerDragBehavior = new PointerDragBehavior ({
                        dragPlaneNormal: new Vector3(0,1,0)
                    });
                    // box.addBehavior(pointerDragBehavior);
                    console.log("Added Mesh ", this.meshId);
                    break;
                }
                case "dashed lines": {
                    // const box = MeshBuilder.CreateBox(`box_${Date.now()}`, {size: 2}, this.scene);
                    const box = MeshBuilder.CreateDashedLines(this.meshId, this.options, manager.scene);
                    box.position = this.spawnPosition;
                    const pointerDragBehavior = new PointerDragBehavior ({
                        dragPlaneNormal: new Vector3(0,1,0)
                    });
                    // box.addBehavior(pointerDragBehavior);
                    console.log("Added Mesh ", this.meshId);
                    break;
                }
                case "decal": {
                    // const box = MeshBuilder.CreateBox(`box_${Date.now()}`, {size: 2}, this.scene);
                    const box = MeshBuilder.CreateDecal(this.meshId, this.options, manager.scene);
                    box.position = this.spawnPosition;
                    const pointerDragBehavior = new PointerDragBehavior ({
                        dragPlaneNormal: new Vector3(0,1,0)
                    });
                    // box.addBehavior(pointerDragBehavior);
                    console.log("Added Mesh ", this.meshId);
                    break;
                }
                case "disc": {
                    // const box = MeshBuilder.CreateBox(`box_${Date.now()}`, {size: 2}, this.scene);
                    const box = MeshBuilder.CreateDisc(this.meshId, this.options, manager.scene);
                    box.position = this.spawnPosition;
                    const pointerDragBehavior = new PointerDragBehavior ({
                        dragPlaneNormal: new Vector3(0,1,0)
                    });
                    // box.addBehavior(pointerDragBehavior);
                    console.log("Added Mesh ", this.meshId);
                    break;
                }
            }
        }
    }
    
    undo(manager: SceneManager): void {
        super.execute(manager);
    }
}

export class MoveMeshCommand implements InputCommand {
  private meshId: string;
  private previousPosition: Vector3;
  private newPosition: Vector3;

  constructor(meshId: string, previousPosition: Vector3, newPosition: Vector3) {
    this.meshId = meshId;
    this.previousPosition = previousPosition.clone();
    this.newPosition = newPosition.clone();
  }

  execute(manager: SceneManager): void {
    const mesh = manager.scene.getMeshById(this.meshId);
    if (mesh) {
      console.log("Executing Move to ", this.newPosition);
      mesh.position.copyFrom(this.newPosition);
    }
  }

  undo(manager: SceneManager): void {
    const mesh = manager.scene.getMeshById(this.meshId);
    if (mesh) {
      console.log("Undo Move to ", this.previousPosition);
      mesh.position.copyFrom(this.previousPosition);
    }
  }
}

export class RotateMeshCommand implements InputCommand {
    private meshId: string;
    private prevAngle: Quaternion;
    private newAngle: Quaternion;

    constructor (meshId:string, prevAngle:Quaternion, newAngle:Quaternion) {
        this.meshId = meshId;
        this.prevAngle = prevAngle.clone();
        this.newAngle = newAngle.clone();
    }

    execute(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        if (mesh && mesh.rotationQuaternion) {
            mesh.rotationQuaternion.copyFrom(this.newAngle);
        }
    }

    undo(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        if (mesh && mesh.rotationQuaternion) {
            mesh.rotationQuaternion.copyFrom(this.prevAngle);
        }
    }
}

export class ResizeMeshCommand implements InputCommand {
    private meshId: string;
    private prevX: number;
    private prevY: number;
    private prevZ: number;

    private newX: number;
    private newY: number;
    private newZ: number;
    
    constructor (meshId:string, prevX:number, prevY:number, prevZ:number, newX:number, newY:number, newZ:number)  {
        this.meshId = meshId;
        this.prevX = prevX;
        this.prevY = prevY;
        this.prevZ = prevZ;
        this.newX = newX;
        this.newY = newY;
        this.newZ = newZ;
    }
    execute(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        if (mesh) {
            console.log("Executing Size Change");
            mesh.scaling = new Vector3(this.newX, this.newY, this.newZ);
        }
    }

    undo(manager: SceneManager): void {
        const mesh = manager.scene.getMeshById(this.meshId);
        if (mesh) {
            console.log("Undo Size Change");
            mesh.scaling = new Vector3(this.prevX, this.prevY, this.prevZ);
        }
    }
}