import { useEffect, useMemo, useRef } from "react";
import type { SceneComponentProp } from "./ObjectProperty";
import { useEditorStore, UseHistoryStore } from "../SceneStore";
import { MoveMeshCommand } from "../Command";
import { canEdit } from "../SceneObject";

type Axis = "x" | "y" | "z";
const AXES: Axis[] = ["x", "y", "z"];

export const Mesh1LayoutProperty = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const revision = useEditorStore((state) => state.revision);
    const executeCommand = UseHistoryStore((state) => state.executeCommand);

    const xRef = useRef<HTMLInputElement>(null);
    const yRef = useRef<HTMLInputElement>(null);
    const zRef = useRef<HTMLInputElement>(null);

    // Objects (including imported-model roots), not just meshes.
    // `revision` re-reads the lock flag after lock/unlock commands.
    const node = useMemo(
        () => (manager && selectedMeshId ? manager.getObject(selectedMeshId) : null),
        [manager, selectedMeshId, revision]
    );
    const editable = canEdit(manager?.mode ?? "view", node);

    // Keep the inputs in step with the object (gizmo drags, undo/redo, ...)
    // without a requestAnimationFrame loop running forever.
    useEffect(() => {
        if (!node) return;
        const inputs: Record<Axis, HTMLInputElement | null> = { x: xRef.current, y: yRef.current, z: zRef.current };

        const sync = () => {
            for (const axis of AXES) {
                const el = inputs[axis];
                if (el && document.activeElement !== el) el.value = node.position[axis].toFixed(2);
            }
        };

        sync();
        const observer = node.onAfterWorldMatrixUpdateObservable.add(sync);
        return () => {
            node.onAfterWorldMatrixUpdateObservable.remove(observer);
        };
    }, [node, revision]);

    // One undoable command per committed edit (blur / Enter), not one per keystroke.
    const commit = (axis: Axis, el: HTMLInputElement) => {
        if (!manager || !node || !editable) return;

        const value = parseFloat(el.value);
        if (!Number.isFinite(value)) {
            el.value = node.position[axis].toFixed(2);
            return;
        }
        // Compare what the user can SEE: focusing and leaving a field must not
        // "round" the position and create a history entry.
        if (value.toFixed(2) === node.position[axis].toFixed(2)) return;

        const next = node.position.clone();
        next[axis] = value;
        executeCommand(new MoveMeshCommand(node.id, node.position, next), manager);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") e.currentTarget.blur(); // blur commits
    };

    const inputClass = "w-full text-purple-gray -mr-2 disabled:opacity-50";

    return (
        <>
        <div className="properties relative flex items-center pl-2 pr-2 -mb-1">
            <div className="grow border-t text-text"></div>
            <span className="shrink mx-4 text-text font-afacad">Layout</span>
            <div className="grow border-t text-text"></div>
        </div>

        <div className="property-content grid grid-cols-2">
            {([["x", xRef], ["y", yRef], ["z", zRef]] as const).map(([axis, ref]) => (
                <div key={axis} className={`${axis} w-full pl-4 pr-4 mt-2 flex gap-2`}>
                    <label className="w-fit font-afacad text-left text-sm">
                        {axis.toUpperCase()}:
                    </label>
                    <input
                        type="number"
                        step="0.1"
                        ref={ref}
                        disabled={!editable}
                        onBlur={(e) => commit(axis, e.currentTarget)}
                        onKeyDown={handleKeyDown}
                        className={inputClass}
                    />
                </div>
            ))}
        </div>
        </>
    )
}