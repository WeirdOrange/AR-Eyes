import { Layer, Line, Stage } from "react-konva";
import { useMemo, useRef, useState } from "react";
import { createExtrudedWalls } from "./ExtrudeWall";
import type { SceneComponentProp } from "../WebXRComponents/ObjectProperty/ObjectProperty";

export interface Point {
    x: number;
    y: number;
}

interface floorPlanEditorProps {
    manager : SceneComponentProp, 
    isDrawingRef: boolean, 
    setisDrawingRef: (val: boolean) => void
}

export default function FloorPlanEditor ( {manager, isDrawingRef, setisDrawingRef}: floorPlanEditorProps ) {
    const GRID_SIZE = 20;
    const SNAP_THRESHOLD = 10;
    
    const [tool, setTool] = useState('pen');
    const [lines, setLines] = useState([]);
    const [count, setCount] = useState(0);
    const isDrawing = useRef(false);

    const getSnappedPosition = (pos: Point) => {
        const linesToCheck = isDrawing.current ? lines.slice(0,-1) : lines;

        for (const line of linesToCheck) {
            const pts = line.points;

            const startDist = Math.hypot(pos.x - pts[0], pos.y - pts[1]);
            if (startDist < SNAP_THRESHOLD) return { x: pts[0], y: pts[1] };

            const endDist = Math.hypot(pos.x - pts[2], pos.y - pts[3]);
            if (endDist < SNAP_THRESHOLD) return { x: pts[2], y: pts[3] };
        }
        return {
            x: Math.round(pos.x / GRID_SIZE) * GRID_SIZE,
            y: Math.round(pos.y / GRID_SIZE) * GRID_SIZE,
        };
    }

    const handleMouseDown = (e) => {
        isDrawing.current = true;
        const point = e.target.getStage().getPointerPosition();
        const snappedPos = getSnappedPosition(point);
        setCount(count + 1);
        setLines([...lines, { id: count, tool, points: [snappedPos.x, snappedPos.y] }]);
    };

    const handleMouseMove = (e) => {
        if (!isDrawing.current) return;
        const point = e.target.getStage().getPointerPosition();
        const snappedPos = getSnappedPosition(point);

        setLines((prevLines) => {
            const lastLine = { ...prevLines[prevLines.length - 1] };

            lastLine.points = [
                lastLine.points[0],
                lastLine.points[1],
                snappedPos.x,
                snappedPos.y
            ];
            return [...prevLines.slice(0,-1), lastLine];
        })
    }

    const handleMouseUp2 = (e) => {
        isDrawing.current = false;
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
        const extractedPoints = [];

        // Only Connecting the starting points
        lines.forEach((line) => {
            extractedPoints.push({x: line.points[0], y: line.points[1]})
        })

        if (lines.length > 0) {
            const lastLine = lines[lines.length - 1];
            extractedPoints.push({x: lastLine.points[2], y: lastLine.points[3]});
        }
        lines.forEach((line) => {})

        createExtrudedWalls(manager, extractedPoints, 5, 5, isDrawingRef, setisDrawingRef)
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
                onMouseup={handleMouseUp2}
                onMouseMove={handleMouseMove}
                onTouchStart={handleMouseDown}
                onTouchMove={handleMouseMove}
                onTouchEnd={handleMouseUp2}
            >
                <Layer>
                    {gridLines}
                </Layer>
                <Layer>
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
                </Layer>
            </Stage>
        </div>
    );
}