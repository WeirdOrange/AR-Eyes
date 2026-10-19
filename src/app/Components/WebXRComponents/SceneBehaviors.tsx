/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    PointerEventTypes,
    type Observer,
    type PointerInfo,
    type Scene,
    type TransformNode,
} from "@babylonjs/core";
import { ensureSceneObject } from "./SceneObject";

// const outlineColor = new Color3(223, 225, 225); // Red outline color
// const outlineWidth = 0.05;

export function delay (time: number) {
    return new Promise(resolve => setTimeout(resolve,time));
}

interface SceneBuilderInputOptions {
    selectOnPointerDown?: boolean;
}

export class SceneBuilderInput {
    private _scene: Scene;
    private _observer: Observer<PointerInfo> | null = null;
    private _selectOnPointerDown: boolean;
    private _selectedMesh: TransformNode | null = null;

    public _onMeshSelected?: (mesh: TransformNode | null) => void;
    
    constructor (scene: Scene, options: SceneBuilderInputOptions ={}) {
        this._scene = scene;
        this._selectOnPointerDown = options.selectOnPointerDown ?? true;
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

    public get selectedObject(): TransformNode | null {
        return this._selectedMesh;
    }

    public syncSelected(object: TransformNode | null): void {
        this._selectedMesh = object;
    }

    private _selectMesh(mesh: TransformNode | null) {
        if (mesh === this._selectedMesh) return;
        
        this._selectedMesh = mesh;
        
        if (this._onMeshSelected) {
            this._onMeshSelected(mesh);
        }

        // this._selectedMesh.renderOutline = true;
        // this._selectedMesh.outlineColor = outlineColor;
        // this._selectedMesh.outlineWidth = outlineWidth;
    }

    // private _clearSelection(): void {
    //     if (this._selectedMesh) {
    //         this._selectedMesh.renderOutline = false;
    //         this._selectedMesh = null;

    //         if (this._onMeshSelected) {
    //             this._onMeshSelected(null)
    //         }
    //     }
    // }

    private _handlePointerSelect(pointerInfo: PointerInfo): void {
        const event = pointerInfo.event as PointerEvent;
        if (event.button !== 0) return; // Reject everything that are not Left-Clicks

        const pickInfo = pointerInfo.pickInfo; 
        
        if (pickInfo && pickInfo.hit && pickInfo.pickedMesh) { // Check if internal raycast hits a mesh
            this._selectMesh(ensureSceneObject(pickInfo.pickedMesh));
        } else {
            this._selectMesh(null);
        }
    }

    // private _handlePointerUp(pointerInfo: PointerInfo): void {
    //     // Handle Drop Logics
    // }

}