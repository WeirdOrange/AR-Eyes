import { useMemo, useRef, useState } from "react";
import { FiEye, FiEyeOff, FiLock, FiUnlock, FiTrash2 } from "react-icons/fi";
import type { SceneManager } from "./SceneManager";
import { useEditorStore, UseHistoryStore } from "./SceneStore";
import { getMeta, listSceneObjects } from "./SceneObject";
import { HideObjectCommand, LockMeshCommand, RemoveMeshObjCommand, RenameObjectCommand } from "./Command";

interface LayersPanelProps {
    manager: SceneManager | null;
    ready: boolean; // loaded objects don't bump `revision`, so re-list when the scene becomes ready
}

export function LayersPanel({ manager, ready }: LayersPanelProps) {
    const selectedId = useEditorStore((s) => s.selectedMeshId);
    const revision = useEditorStore((s) => s.revision);
    const setSelected = useEditorStore((s) => s.setSelectedMeshId);
    const executeCommand = UseHistoryStore((s) => s.executeCommand);

    const [editingId, setEditingId] = useState<string | null>(null);
    const cancelRef = useRef(false);

    const layers = useMemo(() => {
        if (!manager || manager.disposed) return [];
        // newest on top, like Figma
        return listSceneObjects(manager.scene)
            .map((node) => ({ id: node.id, meta: getMeta(node)! }))
            .reverse();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [manager, ready, revision]);

    const run = (cmd: Parameters<typeof executeCommand>[0]) => manager && executeCommand(cmd, manager);

    const commitName = (id: string, current: string, value: string) => {
        setEditingId(null);
        const clean = value.trim();
        if (cancelRef.current || !clean || clean === current) { cancelRef.current = false; return; }
        run(new RenameObjectCommand(id, clean));
    };

    if (layers.length === 0) {
        return <p className="p-3 text-xs text-slate-500">Nothing in this scene yet.</p>;
    }

    return (
        <ul className="flex flex-col py-1" aria-label="Layers">
            {layers.map(({ id, meta }) => {
                const selected = id === selectedId;
                return (
                    <li
                        key={id}
                        onClick={() => setSelected(id)}
                        onDoubleClick={() => setEditingId(id)}
                        className={`group flex h-8 cursor-pointer items-center gap-1 px-2 text-xs ${selected ? "bg-indigo-100 text-indigo-800" : "text-dark-gray hover:bg-light-blue"} ${meta.hidden ? "opacity-50" : ""}`}
                    >
                        {editingId === id ? (
                            <input
                                autoFocus
                                defaultValue={meta.name}
                                onFocus={(e) => e.currentTarget.select()}
                                onClick={(e) => e.stopPropagation()}
                                onBlur={(e) => commitName(id, meta.name, e.currentTarget.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") e.currentTarget.blur();
                                    if (e.key === "Escape") { cancelRef.current = true; e.currentTarget.blur(); }
                                }}
                                className="min-w-0 flex-1 rounded border border-gray-400 bg-white px-1 py-0.5 text-xs"
                            />
                        ) : (
                            <span className="min-w-0 flex-1 truncate" title={meta.name}>{meta.name}</span>
                        )}

                        <button
                            type="button"
                            aria-label={meta.hidden ? "Show" : "Hide"}
                            onClick={(e) => { e.stopPropagation(); run(new HideObjectCommand(id, !meta.hidden)); }}
                            className="p-1"
                        >
                            {meta.hidden ? <FiEyeOff /> : <FiEye />}
                        </button>
                        <button
                            type="button"
                            aria-label={meta.locked ? "Unlock" : "Lock"}
                            onClick={(e) => { e.stopPropagation(); run(new LockMeshCommand(id, !meta.locked)); }}
                            className="p-1"
                        >
                            {meta.locked ? <FiLock /> : <FiUnlock />}
                        </button>
                        <button
                            type="button"
                            aria-label="Delete"
                            disabled={meta.locked}
                            onClick={(e) => { e.stopPropagation(); run(new RemoveMeshObjCommand(id)); }}
                            className="p-1 disabled:opacity-30"
                        >
                            <FiTrash2 />
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
