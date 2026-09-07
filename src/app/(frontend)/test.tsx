import { Layer, Line, Stage } from "react-konva";
import { useRef, useState, type FC } from "react";
import Konva from "konva";

export interface Point {
    x: number;
    y: number;
}

interface EditorProps {
    points: Point[];
    setPoints: (points: Point[]) => void;
}

export default function FloorPlanEditor ({ points, setPoints }) {
    const [tool, setTool] = useState('pen');
    const [lines, setLines] = useState([]);
    const isDrawing = useRef(false);

    const handleMouseDown = (e) => {
        isDrawing.current = true;
        const point = e.target.getStage().getPointerPosition();
        setLines([...lines, { tool, points: [point.x, point.y, point.x, point.y] }]);
    };

    const handleMouseMove = (e) => {
        if (!isDrawing.current) return;
        const point = e.target.getStage().getPointerPosition();

        setLines((prevLines) => {
            const lastLine = { ...prevLines[prevLines.length - 1] };

            lastLine.points = [
                lastLine.points[0],
                lastLine.points[1],
                point.x,
                point.y
            ];
            return [...prevLines.slice(0,-1), lastLine];
        })
    }

    const handleMouseUp2 = (e) => {
        isDrawing.current = false;
    }

    return (
        <div>
        <select
            value={tool}
            onChange={(e) => {
            setTool(e.target.value);
            }}
        >
            <option value="pen">Pen</option>
            <option value="eraser">Eraser</option>
        </select>
        <Stage
            width={window.innerWidth}
            height={window.innerHeight}
            onMouseDown={handleMouseDown}
            onMouseup={handleMouseUp2}
            onMouseMove={handleMouseMove}
            onTouchStart={handleMouseDown}
            onTouchMove={handleMouseMove}
            onTouchEnd={handleMouseUp2}
        >
            <Layer>
                {lines.map((line, i) => (
                    <Line
                    key={i}
                    points={line.points}
                    stroke="#df4b26"
                    strokeWidth={5}
                    tension={0.5}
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