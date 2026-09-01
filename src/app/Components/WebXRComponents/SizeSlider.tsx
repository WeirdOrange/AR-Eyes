import { Vector3 } from "@babylonjs/core";
import type { SceneComponentProp } from "./ObjectProperty/ObjectProperty"
import { useEditorStore, UseHistoryStore } from "./SceneStore"
import { useEffect, useRef, useState } from "react";
import { ResizeMeshCommand } from "./Command";

interface SizeProp {
    sizeAxis: "x" | "y" | "z"
}

type SliderProps = SceneComponentProp & SizeProp

export const SizeSlider = ({ manager, sizeAxis}: SliderProps) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const startPosRef = useRef<Vector3 | null>(null);
    const [value, setValue] = useState<number>(0);

    const executeCommand = UseHistoryStore((state) => state.executeCommand);

    const handlePointerDown = () => {
        if (!manager || !selectedMeshId) return;

        const mesh = manager.scene.getMeshById(selectedMeshId);
        if (mesh) {
            startPosRef.current = new Vector3(mesh.scaling._x, mesh.scaling._y, mesh.scaling._z);
        }
    }

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!manager || !selectedMeshId) return;

        const val = parseFloat(e.target.value);
        setValue(val);
        
        const mesh = manager.scene.getMeshById(selectedMeshId);
        if (mesh) {
            switch (sizeAxis) {
                case "x":
                    mesh.scaling._x = value;
                    break;
                case "y":
                    mesh.scaling._y = value;
                    break;
                case "z":
                    mesh.scaling._z = value;
                    break;
            }
        }
    }

    const handlePointerUp = (e: React.PointerEvent<HTMLInputElement>) => {
        if (!manager || !selectedMeshId) return;
        const mesh = manager.scene.getMeshById(selectedMeshId);

        let finalPos: Vector3;
        if (mesh) {
            switch (sizeAxis) {
                case "x":
                    finalPos = new Vector3(parseFloat((e.target as HTMLInputElement).value), mesh.scaling._y, mesh.scaling._z);
                    
                    if (startPosRef.current && startPosRef.current !== finalPos) {
                        const command = new ResizeMeshCommand(selectedMeshId, 
                            startPosRef.current._x, startPosRef.current?._y, startPosRef.current?._z, 
                            finalPos._x, finalPos._y, finalPos._z);

                        executeCommand(command, manager);
                    }
                    break;
                case "y":
                    finalPos = new Vector3(mesh.scaling.x, parseFloat((e.target as HTMLInputElement).value), mesh.scaling._z);
                    
                    if (startPosRef.current && startPosRef.current !== finalPos) {
                        const command = new ResizeMeshCommand(selectedMeshId, 
                            startPosRef.current._x, startPosRef.current?._y, startPosRef.current?._z, 
                            finalPos._x, finalPos._y, finalPos._z);

                        executeCommand(command, manager);
                    }
                    break;
                case "z":
                    finalPos = new Vector3(mesh.scaling._x, mesh.scaling._y, parseFloat((e.target as HTMLInputElement).value));
                    
                    if (startPosRef.current && startPosRef.current !== finalPos) {
                        const command = new ResizeMeshCommand(selectedMeshId, 
                            startPosRef.current._x, startPosRef.current?._y, startPosRef.current?._z, 
                            finalPos._x, finalPos._y, finalPos._z);

                        executeCommand(command, manager);
                    }
                    break;
            }
        }
    }

    useEffect(() => {
        if (!manager || !selectedMeshId) return;
        // const mesh = manager.scene.getMeshById(selectedMeshId);
        // if (mesh) {
        //     switch (sizeAxis) {
        //         case "x":
        //             setValue(mesh.scaling._x)
        //             break;
        //         case "y":
        //             setValue(mesh.scaling._y)
        //             break;
        //         case "z":
        //             setValue(mesh.scaling._z)
        //             break;
        //     }
        // } else return;
    },[manager, selectedMeshId, value, sizeAxis])

    return(
        <div className={`relative w-64 ${selectedMeshId ? "" : "hidden"}`}>
            <label className="absolute inset-0 z-10 rounded-full pointer-events-none bg-soft-purple w-full h-2 "></label>
            <input type="range" min={0} max={Math.PI * 2}
            step={0.01} value={value} 
            onPointerDown={handlePointerDown}
            onChange={handleSliderChange}
            onPointerUp={handlePointerUp}
            className="w-full absolute inset-0 bg-transparent cursor-pointer
            focus:outline-none focus:outline-0 appearance-none 
            [-webkit-appearance:none] [&::-webkit-slider-runnable-track]:h-full [&::-moz-range-track]:h-full 
            [&::-webkit-slider-runnable-track]:rounded-full [&::-moz-range-track]:rounded-full 
            [&::-webkit-slider-runnable-track]:bg-blue-gray-100 [&::-moz-range-track]:bg-blue-gray-100 
            [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:[-webkit-appearance:none] 
            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:[-webkit-appearance:none] 
            [&::-moz-range-thumb]:rounded-full [&::-webkit-slider-thumb]:rounded-full [&::-moz-range-thumb]:border-0 
            [&::-webkit-slider-thumb]:border-0 [&::-moz-range-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-2 
            [&::-moz-range-thumb]:ring-current [&::-webkit-slider-thumb]:ring-current [&::-moz-range-thumb]:bg-white 
            [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:relative [&::-webkit-slider-thumb]:relative 
            [&::-moz-range-thumb]:z-20 [&::-webkit-slider-thumb]:z-20 [&::-moz-range-thumb]:w-5 [&::-webkit-slider-thumb]:w-5 
            [&::-moz-range-thumb]:h-5 [&::-webkit-slider-thumb]:h-5 [&::-moz-range-thumb]:-mt-1 [&::-webkit-slider-thumb]:-mt-1" />
        </div>
    )
}