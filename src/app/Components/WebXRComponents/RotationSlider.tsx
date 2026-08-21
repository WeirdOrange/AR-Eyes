import { Quaternion, Vector3 } from "@babylonjs/core";
import { RotateObjectCommand } from "./Command";
import type { SceneComponentProp } from "./ObjectProperty"
import { useEditorStore, UseHistoryStore } from "./SceneStore"
import { useEffect, useRef, useState } from "react";

export const RotationSlider = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const startAngleRef = useRef<number>(0);
    const [angle, setAngle] = useState<number>(0);

    const executeCommand = UseHistoryStore((state) => state.executeCommand);

    const handlePointerDown = () => {
        if (!manager || !selectedMeshId) return;

        const mesh = manager.scene.getMeshById(selectedMeshId);
        if (mesh) {
            startAngleRef.current = mesh.rotation["y"];
        }
    }

    const handleRotationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!manager || !selectedMeshId) return;

        const val = parseFloat(e.target.value);
        setAngle(val);

        const mesh = manager.scene.getMeshById(selectedMeshId);
        if (mesh) {
            if (mesh.rotationQuaternion) {
                const euler = mesh.rotationQuaternion.toEulerAngles();
                euler["y"] = val;
                mesh.rotationQuaternion.copyFrom(Quaternion.FromEulerVector(euler));
            } else {
                mesh.rotation["y"] = val;
            }
        }
    }

    const handlePointerUp = (e: React.PointerEvent<HTMLInputElement>) => {
        const finalAngle = parseFloat((e.target as HTMLInputElement).value);

        if (startAngleRef.current !== finalAngle) {
            const command = new RotateObjectCommand(selectedMeshId, "y", startAngleRef.current, finalAngle);

            executeCommand(command, manager);
        }
    }

    useEffect(() => {
        if (!manager || !selectedMeshId) return;
        const mesh = manager.scene.getMeshById(selectedMeshId);
        if (mesh) {
            setAngle(mesh.rotation["y"]);
        } else return;
    },[manager, selectedMeshId])

    return(
        <div className="relative w-96">
            <label className="absolute inset-0 z-10 rounded-full pointer-events-none bg-soft-purple w-full h-2"></label>
            <input type="range" min={0} max={Math.PI * 2}
            step={0.01} value={angle} 
            onPointerDown={handlePointerDown}
            onChange={handleRotationChange}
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