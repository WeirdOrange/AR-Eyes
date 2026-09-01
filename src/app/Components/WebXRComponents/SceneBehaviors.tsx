/* eslint-disable @typescript-eslint/no-explicit-any */
import { 
    Color3, 
    Scene,  
    PointerEventTypes,
    PointerInfo,
    AbstractMesh,
    PointerDragBehavior,
    Vector3,
 } from "@babylonjs/core";
import { MoveMeshCommand } from "./Command";
import { UseHistoryStore } from "./SceneStore";

const outlineColor = new Color3(223, 225, 225); // Red outline color
const outlineWidth = 0.05;

export function delay (time: number) {
    return new Promise(resolve => setTimeout(resolve,time));
}

export class SceneBuilderInput {
    private _scene: Scene;
    private _observer: any;
    private _selectedMesh: AbstractMesh | null = null;
    public _onMeshSelected?: (mesh:AbstractMesh | null) => void;
    
    constructor (scene: Scene) {
        this._scene = scene;
    }

    public attachControl(): void {
        this._observer = this._scene.onPointerObservable.add((PointerInfo) => {
            // Handler for Each Actions Observed
            switch (PointerInfo.type) {
                case PointerEventTypes.POINTERDOWN:
                    this._handlePointerSelect(PointerInfo);
                    break;
                case PointerEventTypes.POINTERUP:
                    this._handlePointerUp(PointerInfo);
                    break;
                case PointerEventTypes.POINTERPICK:
                    // TODO: Show Quick Tabs
                    // TODO: Show Properties Tab
                    break;
                case PointerEventTypes.POINTERTAP:
                    this._handlePointerSelect(PointerInfo);
                    // TODO: Select Mesh
                    break;
                case PointerEventTypes.POINTERDOUBLETAP:
                    // TODO: Show Utilities / Additional Tabs (Comeback after MVP)
                    break;
                case PointerEventTypes.POINTERWHEEL:
                    // TODO: If Selected Mesh, Resize Item, Rotate Axis, etc
                    // TODO: Probably not needed
                    break;
            }
        });
    }

    public detachControl(): void {
        if (this._observer) {
            this._scene.onPointerObservable.remove(this._observer);
        }
    }

    private _selectMesh(mesh: AbstractMesh) {
        this._clearSelection();
        this._selectedMesh = mesh;

        this._selectedMesh.renderOutline = true;
        this._selectedMesh.outlineColor = outlineColor;
        this._selectedMesh.outlineWidth = outlineWidth;

        if (this._onMeshSelected) {
            this._onMeshSelected(mesh);
        }
    }

    private _clearSelection(): void {
        if (this._selectedMesh) {
            this._selectedMesh.renderOutline = false;
            this._selectedMesh = null;

            if (this._onMeshSelected) {
                this._onMeshSelected(null)
            }
        }
    }

    public get selectedMesh(): AbstractMesh | null {
        return this._selectedMesh;
    }

    private _handlePointerSelect(pointerInfo: PointerInfo): void {
        const event = pointerInfo.event as PointerEvent;
        if (event.button !== 0) return; // Reject everything that are not Left-Clicks

        const pickInfo = pointerInfo.pickInfo; // Fetch 3D data of where cursor is pointing
        
        if (pickInfo && pickInfo.hit && pickInfo.pickedMesh) { // Check if internal raycast hits a mesh
            const mesh = pickInfo.pickedMesh;
            if (mesh.name === "plane") {
                this._clearSelection();
                return;
            }            
            this._selectMesh(mesh);
        } else {
            this._clearSelection()
        }
    }

    private _handlePointerUp(pointerInfo: PointerInfo): void {
        // Handle Drop Logics
    }

}