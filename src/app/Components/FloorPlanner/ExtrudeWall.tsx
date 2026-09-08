import { Vector2, PolygonMeshBuilder, Vector3, Material, Color3, StandardMaterial } from "@babylonjs/core";
import earcut from "earcut";
import type { SceneComponentProp } from "../WebXRComponents/ObjectProperty/ObjectProperty";
import type { Point } from "./FloorPlanCanvas";

export function createExtrudedWalls( 
    manager: SceneComponentProp, 
    points: Point[], 
    thickness: number,
    depth: number, 
    isDrawingRef: boolean, 
    setisDrawingRef: (val: boolean) => void
) {
    const PIXEL_METER_CONVERTER = 50;

    const outerPoints = calculateExtrudedWalls(points, thickness);
    const outerShape = outerPoints.map(p => new Vector2(
        p.x / PIXEL_METER_CONVERTER, 
        p.y / PIXEL_METER_CONVERTER
    ));

    const innerShape = outerPoints.map(p => new Vector2(
        p.x / PIXEL_METER_CONVERTER, 
        p.y / PIXEL_METER_CONVERTER
    )).reverse();
    console.log(outerShape)
    console.log(innerShape)

    const builder = new PolygonMeshBuilder("walls", innerShape, manager.scene, earcut);
    builder.addHole(innerShape);
    
    const wallMat = new StandardMaterial("wallMat", manager.scene);
    wallMat.backFaceCulling = false;
    wallMat.diffuseColor = Color3.Random();
    
    const wallMesh = builder.build(true, depth);
    wallMesh.position = new Vector3(0,5,0);
    wallMesh.rotation.x = Math.PI;
    wallMesh.material = wallMat;

    return setisDrawingRef(!false), wallMesh;
}

function calculateExtrudedWalls(
    innerPoints: Point[],
    thickness: number
): Point[] {
    const n = innerPoints.length;
    if (n < 3) {
        innerPoints = innerPoints.map((p) => (
            p.x += thickness,
            p.y += thickness
        ))
        return innerPoints;
    }

    let signedArea = 0;
    for (let i = 0; i < n; i++) {
        const curr = innerPoints[i];
        const next = innerPoints[(i+1) % n];
        signedArea += (curr.x * next.y - next.x * curr.y);
    }

    const isClockwise = signedArea < 0;
    const directionSign = isClockwise ? -1 : 1;
    const outerPoints: Point[] = [];

    for (let i = 0; i < n; i++) {
        const prev = innerPoints[(i-1 + n) % n]
        const curr = innerPoints[i];
        const next = innerPoints[(i+1) % n];

        const v1 = { x: curr.x - prev.x, y: curr.y - prev.y};
        const v2 = { x: next.x - curr.x, y: next.y - curr.y};

        const len1 = Math.hypot(v1.x, v1.y);
        const len2 = Math.hypot(v2.x, v2.y);

        const d1 = { x: v1.x / len1, y: v1.y / len1};
        const d2 = { x: v2.x / len2, y: v2.y / len2};

        // Perpendicular outward Normals
        const n1 = { x: directionSign * -d1.y, y: directionSign * d1.x };
        const n2 = { x: directionSign * -d2.y, y: directionSign * d2.x };

        // Miter Line
        const cornerBisector = { x: n1.x + n2.x, y: n1.y + n2.y };
        const bisectorLen = Math.hypot(cornerBisector.x, cornerBisector.y);

        let miterX, miterY;
        if (bisectorLen > 0.0001) {
            const bNorm = { x: cornerBisector.x / bisectorLen, y: cornerBisector.y / bisectorLen };
            const dot = (bNorm.x * n1.x) + (bNorm.y * n1.y);
            const miterLen = thickness / dot;

            miterX = curr.x + (bNorm.x * miterLen);
            miterY = curr.y + (bNorm.y * miterLen);
        } else {
            // Fallback for collinear lines
            miterX = curr.x + (n1.x * thickness);
            miterY = curr.y + (n1.y * thickness);
        }
        outerPoints.push({ x: miterX, y: miterY })
    }
    return outerPoints;
}