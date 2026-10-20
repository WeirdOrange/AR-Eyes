import { useMemo, useState } from "react";
import type { SceneComponentProp } from "../WebXRComponents/ObjectProperty/ObjectProperty";
import { useEditorStore, UseHistoryStore } from "../WebXRComponents/SceneStore";
import { UpdateWallCommand } from "../WebXRComponents/Command";
import { canEdit, getMeta } from "../WebXRComponents/SceneObject";
import { readWallOptions } from "./Wallbuilder";

const MIN_HEIGHT = 0.5;
const MAX_HEIGHT = 10;

export const WallProperty = ({ manager }: SceneComponentProp) => {
    const selectedMeshId = useEditorStore((state) => state.selectedMeshId);
    const revision = useEditorStore((state) => state.revision);
    const executeCommand = UseHistoryStore((state) => state.executeCommand);
    const [error, setError] = useState<string | null>(null);

    const node = useMemo(
        () => (manager && selectedMeshId ? manager.getObject(selectedMeshId) : null),
        [manager, selectedMeshId, revision]
    );

    if (!manager || !node) return null;

    const options = readWallOptions(getMeta(node)?.shapeOptions);
    const editable = canEdit(manager.mode, node);
    const doors = options.openings.filter((o) => o.kind === "door").length;
    const windows = options.openings.length - doors;

    const commitHeight = (el: HTMLInputElement) => {
        if (!editable) return;
        const value = parseFloat(el.value);

        if (!Number.isFinite(value) || value < MIN_HEIGHT || value > MAX_HEIGHT) {
            setError(`Height must be between ${MIN_HEIGHT} and ${MAX_HEIGHT} m.`);
            el.value = options.height.toFixed(2);
            return;
        }
        if (value.toFixed(2) === options.height.toFixed(2)) {
            setError(null);
            return; // focusing and leaving the field must not create an undo step
        }

        const tooTall = options.openings.find((o) => o.sill + o.height > value);
        if (tooTall) {
            setError("A door or window on this wall is taller than that. It would be cut off.");
            el.value = options.height.toFixed(2);
            return;
        }

        setError(null);
        executeCommand(new UpdateWallCommand(node.id, options, { ...options, height: value }), manager);
    };

    return (
        <div className="property-content-2 grid grid-cols-3">
            <div className="col-span-3 relative flex items-center pl-2 pr-2 mt-2 -mb-1">
                <div className="grow border-t text-text"></div>
                <span className="shrink mx-4 text-text font-afacad">Wall</span>
                <div className="grow border-t text-text"></div>
            </div>

            <label htmlFor="wall-height" className="col-span-2 w-full pl-4 pr-2 mt-2 font-afacad text-left text-sm self-center">
                Height (m)
            </label>
            {/* key: remount after a change so the field shows the rebuilt wall's value */}
            <input
                id="wall-height"
                key={`${node.id}-${options.height}`}
                type="number"
                step="0.1"
                min={MIN_HEIGHT}
                max={MAX_HEIGHT}
                defaultValue={options.height.toFixed(2)}
                disabled={!editable}
                onBlur={(e) => commitHeight(e.currentTarget)}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                className="w-auto text-purple-gray border border-text m-2 text-center disabled:opacity-50"
            />

            <p className="col-span-3 pl-4 pr-4 font-afacad text-xs opacity-80 text-left">
                {options.length.toFixed(2)} m long · {options.thickness.toFixed(2)} m thick
                {doors > 0 && ` · ${doors} door${doors === 1 ? "" : "s"}`}
                {windows > 0 && ` · ${windows} window${windows === 1 ? "" : "s"}`}
            </p>
            {!editable && (
                <p className="col-span-3 pl-4 pr-4 mt-1 font-afacad text-xs opacity-80 text-left">
                    Walls are locked when they're built. Unlock it to change the height.
                </p>
            )}
            {error && (
                <p role="alert" className="col-span-3 pl-4 pr-4 mt-1 font-afacad text-xs text-red-700 text-left">
                    {error}
                </p>
            )}
        </div>
    );
};