import { Vector3, Color3, StandardMaterial, MeshBuilder } from "@babylonjs/core";
import type { SceneComponentProp } from "../WebXRComponents/ObjectProperty/ObjectProperty";
import type { Corner, Wall } from "./FloorPlanCanvas";
import type { SceneManager } from "../WebXRComponents/SceneManager";
import {v4 as uuidv4} from 'uuid';
import { tagObject } from "../WebXRComponents/SceneObject";
import { UseHistoryStore } from "../WebXRComponents/SceneStore";
import { AddExistingObjectCommand } from "../WebXRComponents/Command";

export function createExtrudedWalls( 
    manager: SceneManager, 
    corners: Corner[], 
    walls: Wall[],
    thickness: number,
    height: number, 
    isDrawingRef: boolean, 
    setisDrawingRef: (val: boolean) => void
) {
    if (!manager || manager.mode !== "edit") return;
    const PIXEL_METER_CONVERTER = 50;

    const wallMat = createWallMaterial(manager);
    const createdIds: string[] = [];

    for (const wall of walls) {
        const startCorner = corners.find(c => c.id === wall.startCornerId);
        const endCorner = corners.find(c => c.id === wall.endCornerId);
        if (!startCorner || !endCorner) continue;

        const startX = startCorner.x / PIXEL_METER_CONVERTER;
        const startZ = startCorner.y / PIXEL_METER_CONVERTER;
        const endX = endCorner.x / PIXEL_METER_CONVERTER;
        const endZ = endCorner.y / PIXEL_METER_CONVERTER;

        const length = Math.hypot(endX - startX, endZ - startZ);
        const adjustedLength = length + thickness;

        const midX = (startX + endX) / 2;
        const midZ = (startZ + endZ) / 2;

        const id = uuidv4();
        const shapeOptions = {width: thickness, height, depth: adjustedLength};
        const mesh = MeshBuilder.CreateBox(id, shapeOptions, manager.scene);

        mesh.material = wallMat;
        mesh.position = new Vector3(midX, height / 2, midZ);
        mesh.lookAt(new Vector3(endX, height / 2, endZ));

        tagObject(mesh, {
            kind: "structure",
            name: "Wall",
            shape: "box",
            shapeOptions,
            locked: true,
        });
        createdIds.push(id);
    }

    if (createdIds.length > 0) {
        UseHistoryStore.getState().executeCommand(new AddExistingObjectCommand(createdIds), manager);
    }

    // let minX = Infinity, maxX=-Infinity;
    // let minY = Infinity, maxY=-Infinity;

    // corners.forEach(c => {
    //     if (c.x < minX) minX = c.x;
    //     if (c.x > maxX) maxX = c.x;
    //     if (c.y < minY) minY = c.y;
    //     if (c.y > maxY) maxY = c.y;
    // })

    // const wallMat = new StandardMaterial("wallMaterial", manager.scene);
    // wallMat.diffuseColor = Color3.Random();
    // wallMat.backFaceCulling = false;
    
    // walls.forEach(wall => {{
    //     const startCorner = corners.find(c => c.id === wall.startCornerId);
    //     const endCorner = corners.find(c => c.id === wall.endCornerId);
    //     if (!startCorner || !endCorner) return;

    //     const startX = startCorner.x / PIXEL_METER_CONVERTER;
    //     const startZ = startCorner.y / PIXEL_METER_CONVERTER;
    //     const endX = endCorner.x / PIXEL_METER_CONVERTER;
    //     const endZ = endCorner.y / PIXEL_METER_CONVERTER;

    //     const deltaX = endX - startX;
    //     const deltaZ = endZ - startZ;
    //     const length = Math.hypot(deltaX, deltaZ);
    //     const adjustedLength = length + thickness;

    //     const midX = (startX + endX) / 2;
    //     const midZ = (startZ + endZ) / 2;

    //     const mesh = MeshBuilder.CreateBox(
    //         `wall_${wall.id}`, 
    //         {
    //             width: thickness,
    //             height: height,
    //             depth: adjustedLength,
    //         }, 
    //         manager.scene
    //     );
        
    //     mesh.material = wallMat;
    //     mesh.position = new Vector3(midX, height / 2 ,midZ);
    //     mesh.lookAt(new Vector3(endX, height / 2, endZ));
    // }})

    setisDrawingRef(!isDrawingRef);
}

function createWallMaterial (manager: SceneManager): StandardMaterial {
    const mat = new StandardMaterial("wallMaterial", manager.scene);
    mat.diffuseColor = Color3.Random();
    mat.backFaceCulling = false;
    return mat;
}