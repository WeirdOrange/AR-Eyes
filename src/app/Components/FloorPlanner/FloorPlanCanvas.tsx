import { Layer, Line, Stage } from "react-konva";
import { useMemo, useRef, useState } from "react";
import { createExtrudedWalls } from "./ExtrudeWall";
import type { SceneComponentProp } from "../WebXRComponents/ObjectProperty/ObjectProperty";

export interface Point {
    x: number;
    y: number;
}

export interface Corner {
    id: string;
    x: number;
    y: number;
}

export interface Wall {
    id: string;
    startCornerId: string;
    endCornerId: string;
}

interface floorPlanEditorProps {
    manager : SceneComponentProp, 
    isDrawingRef: boolean, 
    setisDrawingRef: (val: boolean) => void
}

export default function FloorPlanEditor ({manager, isDrawingRef, setisDrawingRef}: floorPlanEditorProps) {
    const GRID_SIZE = 20;
    const SNAP_THRESHOLD = 10;

    const [tool, setTool] = useState('pen');
    const [corners, setCorners] = useState<Corner[]>([]);
    const [walls, setWalls] = useState<Wall[]>([]);
    const [cornerNo, setCornerNo] = useState<number>(0);
    const [wallNo, setWallNo] = useState<number>(0);
    const [drawingState, setDrawingState] = useState<{ startCorner: Corner; currentPos: { x: number, y: number } } | null>(null);

    const getSnappedPosition = (x: number, y: number) => {
        // Snapping to existing Corners
        for (const corner of corners) {
            if (Math.hypot(corner.x - x, corner.y - y) < SNAP_THRESHOLD) {
                return {x: corner.x, y: corner.y, snappedCornerId: corner.id}
            }
        }

        return {
            x: Math.round(x / GRID_SIZE) * GRID_SIZE,
            y: Math.round(y / GRID_SIZE) * GRID_SIZE,
            snappedCornerId: null
        }
    }

    const handleMouseDown = (e: any) => {
        const pos = e.target.getStage().getPointerPosition();
        const snap = getSnappedPosition(pos.x, pos.y);

        // if snapped to an exisitng corner
        let startCorner = corners.find(c => c.id === snap.snappedCornerId);
        if (!startCorner) {
            setCornerNo(cornerNo+1);
            startCorner = { id: cornerNo.toString(), x: snap.x, y: snap.y };
            setCorners(prev => [...prev, startCorner])
        }

        setDrawingState({startCorner, currentPos: {x: snap.x, y: snap.y}});
    };

    const handleMouseMove = (e: any) => {
        if (!drawingState) return;

        const pos = e.target.getStage().getPointerPosition();
        const snap = getSnappedPosition(pos.x, pos.y);
        setDrawingState({...drawingState, currentPos: {x: snap.x, y: snap.y}});
    }

    const handleMouseUp = (e: any) => {
        if (!drawingState) return;
        
        const pos = e.target.getStage().getPointerPosition();
        const snap = getSnappedPosition(pos.x, pos.y);

        let endCorner = corners.find(c => c.id === snap.snappedCornerId);
        if (!endCorner) {
            setCornerNo(cornerNo+1);
            endCorner = {id: cornerNo.toString(), x: snap.x, y: snap.y};
            setCorners(prev => [...prev, endCorner]);
        }

        if (drawingState.startCorner.id !== endCorner.id) {
            setWallNo(wallNo+1);
            setWalls(prev => [...prev, {
                id: wallNo.toString(), 
                startCornerId: drawingState.startCorner.id, 
                endCornerId: endCorner.id
            }]);
        }
        setDrawingState(null);
    }

    const gridLines = useMemo(() => {
        const lines = [];
        const width = window.innerWidth * 0.7;
        const height = window.innerHeight * 0.7;

        for (let i = 0; i < width / GRID_SIZE; i++) {
            lines.push(<Line key={`v${i}`} points={[Math.round(i * GRID_SIZE), 0, Math.round(i * GRID_SIZE), height]} stroke="#e0e0e0" strokeWidth={1} />);
        }
        for (let j = 0; j < height / GRID_SIZE; j++) {
            lines.push(<Line key={`h${j}`} points={[0, Math.round(j * GRID_SIZE), width, Math.round(j * GRID_SIZE)]} stroke="#e0e0e0" strokeWidth={1} />);
        }
        return lines;
    }, []);

    const handleSwapper = () => {
        console.log("Before Walls", isDrawingRef)

        createExtrudedWalls(manager, corners, walls, 0.2, 5, isDrawingRef, setisDrawingRef)
        console.log("After Creating Walls", isDrawingRef)
    }

    return (
        <div className="bg-white">
            <div className="flex gap-4">
                <select
                    className="text-text-h"
                    value={tool}
                    onChange={(e) => {
                    setTool(e.target.value);
                    }}
                >
                    <option value="pen">Wall Tool</option>
                    <option value="eraser">Eraser</option>
                </select>

                <button className="bg-amber-600" onClick={handleSwapper}>Extrude Walls</button>
            </div>
            <Stage
                width={window.innerWidth * 0.7}
                height={window.innerHeight * 0.7}
                onMouseDown={handleMouseDown}
                onMouseup={handleMouseUp}
                onMouseMove={handleMouseMove}
                onTouchStart={handleMouseDown}
                onTouchMove={handleMouseMove}
                onTouchEnd={handleMouseUp}
            >
                <Layer>
                    {gridLines}
                </Layer>
                <Layer>
                    {walls.map(wall => {
                        const start = corners.find(c => c.id === wall.startCornerId);
                        const end = corners.find(c => c.id === wall.endCornerId);
                        if (!start || !end) return null;

                        return(
                            <Line
                                key={wall.id}
                                points={[start.x, start.y, end.x, end.y]}
                                stroke="#df4b26"
                                strokeWidth={5}
                                tension={0.2}
                                lineCap="round"
                            />
                        )
                    })}
                    {drawingState && (
                        <Line 
                            points={[
                                drawingState.startCorner.x,
                                drawingState.startCorner.y,
                                drawingState.currentPos.x,
                                drawingState.currentPos.y
                            ]}
                            stroke="#df4b26"
                            strokeWidth={5}
                            tension={0.2}
                            lineCap="round"
                            lineJoin="round"
                            globalCompositeOperation={
                                tool === 'eraser' ? 'destination-out' : 'source-over'
                            }
                        />
                    )}
                </Layer>
                {/* <Layer>
                    {lines.map((line, i) => (
                        <Line
                        key={i}
                        points={line.points}
                        stroke="#df4b26"
                        strokeWidth={5}
                        tension={0.2}
                        lineCap="round"
                        lineJoin="round"
                        globalCompositeOperation={
                            line.tool === 'eraser' ? 'destination-out' : 'source-over'
                        }
                        />
                    ))}
                </Layer> */}
            </Stage>
        </div>
    );
}