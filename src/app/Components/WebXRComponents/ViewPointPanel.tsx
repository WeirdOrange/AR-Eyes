import { useEffect, useRef, useState } from "react";
import { FiCrosshair, FiPlus, FiSmartphone, FiStar, FiTrash2 } from "react-icons/fi";
import { v4 as uuidv4 } from "uuid";
import type { SceneManager } from "./SceneManager";
import { useViewPointStore } from "./SceneStore";

const MAX_VIEWPOINTS = 12;

// Owner: save, rename, update, star and delete viewpoints
export function ViewpointsPanel({ manager }: { manager: SceneManager | null }) {
    const viewpoints = useViewPointStore((s) => s.viewpoints);
    const startId = useViewPointStore((s) => s.startId);
    const add = useViewPointStore((s) => s.add);
    const update = useViewPointStore((s) => s.update);
    const remove = useViewPointStore((s) => s.remove);
    const setStart = useViewPointStore((s) => s.setStart);

    const [editingId, setEditingId] = useState<string | null>(null);
    const cancelRef = useRef(false);

    const save = () => {
        if (!manager || viewpoints.length >= MAX_VIEWPOINTS) return;
        add({ id: uuidv4(), name: `View ${viewpoints.length + 1}`, ...manager.captureViewpoint() });
    };

    const commitName = (id: string, current: string, value: string) => {
        setEditingId(null);
        const clean = value.trim();
        if (cancelRef.current || !clean || clean === current) { cancelRef.current = false; return; }
        update(id, { name: clean });
    };

    return (
        <div className="flex flex-col">
            <div className="border-b border-gray-300 p-2">
                <button
                    type="button"
                    onClick={save}
                    disabled={!manager || viewpoints.length >= MAX_VIEWPOINTS}
                    className="flex w-full items-center justify-center gap-1 rounded-md border border-dark-gray py-1.5 text-xs text-dark-gray hover:bg-light-blue disabled:opacity-50"
                >
                    <FiPlus /> Save current view
                </button>
                <p className="mt-1 text-[0.65rem] text-slate-500">
                    Move the camera where you want it, then save. The starred view is where shared viewers begin.
                </p>
            </div>

            {viewpoints.length === 0 ? (
                <p className="p-3 text-xs text-slate-500">No viewpoints yet.</p>
            ) : (
                <ul className="flex flex-col py-1" aria-label="Viewpoints">
                    {viewpoints.map((v) => (
                        <li
                            key={v.id}
                            onClick={() => manager?.applyViewpoint(v)}
                            onDoubleClick={() => setEditingId(v.id)}
                            className="flex h-8 cursor-pointer items-center gap-1 px-2 text-xs text-dark-gray hover:bg-light-blue"
                        >
                            {editingId === v.id ? (
                                <input
                                    autoFocus
                                    defaultValue={v.name}
                                    maxLength={40}
                                    onFocus={(e) => e.currentTarget.select()}
                                    onClick={(e) => e.stopPropagation()}
                                    onBlur={(e) => commitName(v.id, v.name, e.currentTarget.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") e.currentTarget.blur();
                                        if (e.key === "Escape") { cancelRef.current = true; e.currentTarget.blur(); }
                                    }}
                                    className="min-w-0 flex-1 rounded border border-gray-400 bg-white px-1 py-0.5 text-xs"
                                />
                            ) : (
                                <span className="min-w-0 flex-1 truncate" title={v.name}>{v.name}</span>
                            )}

                            <button
                                type="button"
                                aria-label={startId === v.id ? "Clear start view" : "Use as start view"}
                                title={startId === v.id ? "Start view (click to clear)" : "Use as start view"}
                                onClick={(e) => { e.stopPropagation(); setStart(startId === v.id ? null : v.id); }}
                                className={`p-1 ${startId === v.id ? "text-amber-500" : ""}`}
                            >
                                <FiStar fill={startId === v.id ? "currentColor" : "none"} />
                            </button>
                            <button
                                type="button"
                                aria-label="Overwrite with the current camera"
                                title="Overwrite with the current camera"
                                onClick={(e) => { e.stopPropagation(); if (manager) update(v.id, manager.captureViewpoint()); }}
                                className="p-1"
                            >
                                <FiCrosshair />
                            </button>
                            <button
                                type="button"
                                aria-label="Delete viewpoint"
                                onClick={(e) => { e.stopPropagation(); remove(v.id); }}
                                className="p-1"
                            >
                                <FiTrash2 />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// Viewer: a chip bar to jump between the saved views
export function ViewpointBar({ manager, initialId }: { manager: SceneManager | null; initialId?: string | null }) {
    const viewpoints = useViewPointStore((s) => s.viewpoints);
    const startId = useViewPointStore((s) => s.startId);
    const [activeId, setActiveId] = useState<string | null>(null);
    const navRef = useRef<HTMLElement>(null);
    const hasAny = viewpoints.length > 0;

    useEffect(() => {
        const el = navRef.current;
        if (!el) return;
        const stop = (e: Event) => e.preventDefault();
        el.addEventListener("beforexrselect", stop);
        return () => el.removeEventListener("beforexrselect", stop);
    }, [hasAny]);

    if (!hasAny) return null;
    const current = activeId ?? initialId ?? startId;

    return (
        <nav
            aria-label="Viewpoints"
            className="absolute bottom-6 left-1/2 z-20 flex max-w-[92vw] -translate-x-1/2 gap-2 overflow-x-auto rounded-xl bg-light-white/95 p-2 shadow font-dm"
            style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
            {viewpoints.map((v) => (
                <>
                    <button
                        key={v.id}
                        type="button"
                        onClick={() => { setActiveId(v.id); manager?.applyViewpoint(v); }}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs ${current === v.id ? "bg-dark-gray text-light-white" : "text-dark-gray hover:bg-light-blue"}`}
                    >
                        {v.name}
                    </button>
                    <button
                        type="button"
                        aria-label="Start AR from this viewpoint"
                        title="Start AR from this viewpoint"
                        onClick={(e) => { e.stopPropagation(); void manager?.enterARAt(v); }}
                        className="p-1"
                    >
                        <FiSmartphone />
                    </button>
                </>
                
            ))}
        </nav>
    );
}