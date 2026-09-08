import { Vector2, PolygonMeshBuilder, Vector3, Color3, StandardMaterial, MeshBuilder } from "@babylonjs/core";
import earcut from "earcut";
import type { SceneComponentProp } from "../WebXRComponents/ObjectProperty/ObjectProperty";
import type { Corner, Wall } from "./FloorPlanCanvas";

export function createExtrudedWalls( 
    manager: SceneComponentProp, 
    corners: Corner[], 
    walls: Wall[],
    thickness: number,
    height: number, 
    isDrawingRef: boolean, 
    setisDrawingRef: (val: boolean) => void
) {
    if (!manager) return;
    const PIXEL_METER_CONVERTER = 50;

    let minX = Infinity, maxX=-Infinity;
    let minY = Infinity, maxY=-Infinity;

    corners.forEach(c => {
        if (c.x < minX) minX = c.x;
        if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y;
        if (c.y > maxY) maxY = c.y;
    })

    const wallMat = new StandardMaterial("wallMaterial", manager.scene);
    wallMat.diffuseColor = Color3.Random();
    wallMat.backFaceCulling = false;
    
    walls.forEach(wall => {{
        const startCorner = corners.find(c => c.id === wall.startCornerId);
        const endCorner = corners.find(c => c.id === wall.endCornerId);
        if (!startCorner || !endCorner) return;

        const startX = startCorner.x / PIXEL_METER_CONVERTER;
        const startZ = startCorner.y / PIXEL_METER_CONVERTER;
        const endX = endCorner.x / PIXEL_METER_CONVERTER;
        const endZ = endCorner.y / PIXEL_METER_CONVERTER;

        const deltaX = endX - startX;
        const deltaZ = endZ - startZ;
        const length = Math.hypot(deltaX, deltaZ);
        const adjustedLength = length + thickness;

        const midX = (startX + endX) / 2;
        const midZ = (startZ + endZ) / 2;

        const mesh = MeshBuilder.CreateBox(
            `wall_${wall.id}`, 
            {
                width: thickness,
                height: height,
                depth: adjustedLength,
            }, 
            manager.scene
        );
        
        mesh.material = wallMat;
        mesh.position = new Vector3(midX, height / 2 ,midZ);
        mesh.lookAt(new Vector3(endX, height / 2, endZ));
    }})

    setisDrawingRef(!isDrawingRef);
}