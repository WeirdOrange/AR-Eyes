import { TbLockDown, TbLockPin } from "react-icons/tb";

import { useEffect, useMemo, useRef } from "react";
import type { SceneComponentProp } from "./ObjectProperty";
import { useEditorStore, UseHistoryStore } from "../SceneStore";
import { ResizeMeshCommand } from "../Command";
import { canEdit, getObjectSize } from "../SceneObject";

type Axis = "x" | "y" | "z";

// Babylon axes: x = width, y = HEIGHT (up), z = length/depth.
// (The old version wired the Length input to "y" and the Height input to "z".)
export const Mesh2AppearanceProperty = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const revision = useEditorStore((state) => state.revision);
    const executeCommand = UseHistoryStore((state) => state.executeCommand);

    const widthRef = useRef<HTMLInputElement>(null);
    const lengthRef = useRef<HTMLInputElement>(null);
    const heightRef = useRef<HTMLInputElement>(null);

    const node = useMemo(
        () => (manager && selectedMeshId ? manager.getObject(selectedMeshId) : null),
        [manager, selectedMeshId, revision]
    );
    const editable = canEdit(manager?.mode ?? "view", node);

    // Show the real size (metres). Measuring walks every mesh of a model, so
    // only re-measure when the scale actually changed, not on every move.
    useEffect(() => {
        if (!node) return;
        let lastScale = "";

        const sync = (force: boolean) => {
            const key = `${node.scaling.x},${node.scaling.y},${node.scaling.z}`;
            if (!force && key === lastScale) return;
            lastScale = key;

            const size = getObjectSize(node);
            const fields: [HTMLInputElement | null, number][] = [
                [widthRef.current, size.x],
                [lengthRef.current, size.z],
                [heightRef.current, size.y],
            ];
            for (const [el, value] of fields) {
                if (el && document.activeElement !== el) el.value = value.toFixed(2);
            }
        };

        sync(true);
        const observer = node.onAfterWorldMatrixUpdateObservable.add(() => sync(false));
        return () => {
            node.onAfterWorldMatrixUpdateObservable.remove(observer);
        };
    }, [node, revision]);

    // Resize = multiply the existing scale by (typed size / current size).
    // (The old code passed world SIZES to ResizeMeshCommand as if they were
    // scale factors, which only looked right for a 2 m box.)
    const commit = (axis: Axis, el: HTMLInputElement) => {
        if (!manager || !node || !editable) return;

        const size = getObjectSize(node);
        const value = parseFloat(el.value);
        if (!Number.isFinite(value) || value <= 0 || size[axis] < 1e-6) {
            el.value = size[axis].toFixed(2);
            return;
        }
        if (value.toFixed(2) === size[axis].toFixed(2)) return; // untouched

        const next = node.scaling.clone();
        next[axis] = node.scaling[axis] * (value / size[axis]);
        executeCommand(new ResizeMeshCommand(node.id, node.scaling, next), manager);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") e.currentTarget.blur(); // blur commits (once)
    };

    const inputClass = "w-auto text-purple-gray border border-text m-2 text-center disabled:opacity-50";

    return (
        <div className="property-content-2 grid grid-cols-3">
            <label className="meshWidth w-full pl-4 pr-4 mt-2 flex gap-2 font-afacad text-left text-sm">
                Width:
            </label>

            <label className="meshLength w-full pl-4 pr-4 mt-2 flex gap-2 font-afacad text-left text-sm">
                Length:
            </label>

            <label className="meshHeight w-full pl-4 pr-4 mt-2 flex gap-2 font-afacad text-left text-sm">
                Height:
            </label>

            <input
                type="number" step="0.1"
                ref={widthRef}
                disabled={!editable}
                onBlur={(e) => commit("x", e.currentTarget)}
                onKeyDown={handleKeyDown}
                className={`meshWidth ${inputClass}`}
            />
            <input
                type="number" step="0.1"
                ref={lengthRef}
                disabled={!editable}
                onBlur={(e) => commit("z", e.currentTarget)}
                onKeyDown={handleKeyDown}
                className={`meshLength ${inputClass}`}
            />
            <input
                type="number" step="0.1"
                ref={heightRef}
                disabled={!editable}
                onBlur={(e) => commit("y", e.currentTarget)}
                onKeyDown={handleKeyDown}
                className={`meshHeight ${inputClass}`}
            />

            <div></div>
            <div></div>
            <div className="grid grid-cols-3">
                <div></div>
                <TbLockDown />
                <TbLockPin />
            </div>
        </div>
    )
}