import { useEffect, useMemo, useRef, useState } from "react";
import type { SceneComponentProp } from "./ObjectProperty";
import { useEditorStore, UseHistoryStore } from "../SceneStore";
import { ChangeColorCommand, UpdateWallCommand } from "../Command";
import { getMeta } from "../SceneObject";
import { getPrimitiveColor } from "../ObjectColor";
import { DEFAULT_WALL_COLOR, readWallOptions } from "../../FloorPlanner/WallBuilder";

const QUICK = ["#e8e6e1", "#ef4444", "#f59e0b", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7", "#475569"];

export function QuickColorBar({ manager }: SceneComponentProp) {
    const selectedMeshId = useEditorStore((s) => s.selectedMeshId);
    const revision = useEditorStore((s) => s.revision);
    const node = useMemo(
        () => (manager && selectedMeshId ? manager.getObject(selectedMeshId) : null),
        [manager, selectedMeshId, revision]
    );

    const meta = node ? getMeta(node) : undefined;
    const isWall = meta?.shape === "wall";
    const wall = isWall ? readWallOptions(meta?.shapeOptions) : null;
    const current = (isWall ? wall?.color ?? DEFAULT_WALL_COLOR : node ? getPrimitiveColor(node) : null)?.toLowerCase() ?? null;

    const [draft, setDraft] = useState(current ?? "#ffffff");
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => setDraft(current ?? "#ffffff"), [current, selectedMeshId]);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    if (!manager || manager.mode !== "edit" || !node) return null;
    if (!isWall && meta?.kind !== "primitive") return null;
    if (wall?.type === "occluder") return null;

    const apply = (hex: string) => {
        if (hex.toLowerCase() === current) return;
        const history = UseHistoryStore.getState();
        if (wall) history.executeCommand(new UpdateWallCommand(node.id, wall, { ...wall, color: hex }), manager);
        else history.executeCommand(new ChangeColorCommand(node.id, hex), manager);
    };

    const pick = (hex: string, delay: number) => {
        setDraft(hex);
        window.clearTimeout(timer.current);
        if (delay === 0) apply(hex);
        else timer.current = window.setTimeout(() => apply(hex), delay);
    };

    return (
        <div
            role="toolbar"
            aria-label="Colour"
            className="absolute bottom-4 left-1/2 z-100 flex -translate-x-1/2 items-center gap-1.5 rounded-xl bg-light-white/95 px-3 py-2 shadow"
        >
            {QUICK.map((hex) => (
                <button
                    key={hex}
                    type="button"
                    aria-label={`Colour ${hex}`}
                    onClick={() => pick(hex, 0)}
                    style={{ backgroundColor: hex }}
                    className={`size-6 rounded-full border ${current === hex ? "border-dark-gray ring-2 ring-dark-gray" : "border-black/20"}`}
                />
            ))}
            <input
                type="color"
                aria-label="Custom colour"
                value={draft}
                onChange={(e) => pick(e.target.value, 500)}
                className="ml-1 h-6 w-8 cursor-pointer rounded border border-text bg-transparent"
            />
        </div>
    );
}