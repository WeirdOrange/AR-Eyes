import { useMemo } from "react";
import type { SceneManager } from "./SceneManager";
import { getMeta, getObjectSize } from "./SceneObject";
import { useEditorStore, useSceneMetaStore } from "./SceneStore";

const KIND_LABEL = {
    primitive: "Block",
    library: "Library model",
    structure: "Structure",
} as const;

interface ObjectInfoSheetProps {
    manager: SceneManager;
    nodeId: string;
}

export function ObjectInfoSheet({manager, nodeId}: ObjectInfoSheetProps) {
    const owner = useSceneMetaStore((state) => state.owner);
    const setSelectedMeshId = useEditorStore((state) => state.setSelectedMeshId);

    const node = manager.getObject(nodeId);
    const meta = getMeta(node);
    const size = useMemo(() => (node ? getObjectSize(node) : null), [node]);

    if (!node || !meta) return null;

    const added = new Date(meta.createdAt);

    return (
        <section
            aria-label="Object details"
            className="absolute z-100 bottom-0 inset-x-0 md:inset-x-auto md:right-4 md:bottom-4 md:w-80
                bg-steel-gray text-text font-afacad rounded-t-2xl md:rounded-2xl shadow-lg
                px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-lg leading-tight truncate">{meta.name}</h2>
                    <p className="text-sm opacity-80">
                        {KIND_LABEL[meta.kind]}
                        {meta.locked ? " · fixed in place" : ""}
                    </p>
                </div>
                <button
                    onClick={() => setSelectedMeshId(null)}
                    aria-label="Close details"
                    className="shrink-0 size-8 rounded-full hover:bg-black/10 text-xl leading-none"
                >
                    ×
                </button>
            </div>
 
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                {size && (
                    <>
                        <dt className="opacity-70">Size</dt>
                        <dd>
                            {size.x.toFixed(2)} × {size.z.toFixed(2)} × {size.y.toFixed(2)} m
                            <span className="opacity-60"> (W × L × H)</span>
                        </dd>
                    </>
                )}
                {!Number.isNaN(added.getTime()) && (
                    <>
                        <dt className="opacity-70">Added</dt>
                        <dd>{added.toLocaleDateString()}</dd>
                    </>
                )}
            </dl>
 
            {owner && (
                <div className="mt-3 pt-3 border-t border-black/10 flex items-center gap-2">
                    {owner.avatarUrl ? (
                        <img src={owner.avatarUrl} alt="" className="size-7 rounded-full object-cover" />
                    ) : (
                        <span className="size-7 rounded-full bg-trendy-blue grid place-content-center text-xs">
                            {owner.name.slice(0, 1).toUpperCase()}
                        </span>
                    )}
                    <span className="text-sm">
                        <span className="opacity-70">Scene by </span>
                        {owner.name}
                    </span>
                </div>
            )}
        </section>
    )
}