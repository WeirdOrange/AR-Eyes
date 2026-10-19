import { useSceneMetaStore } from "./SceneStore";

interface ViewerBarProps {
    editHref?: string;
}

export function ViewerBar({editHref}: ViewerBarProps) {
    const title = useSceneMetaStore((s) => s.title);
    const owner = useSceneMetaStore((s) => s.owner);

    return (
        <header
            className="absolute left-4 top-4 z-20 max-w-[70vw] flex items-center gap-3 rounded-xl bg-light-white/95 px-3 py-2 shadow font-dm text-dark-gray"
            style={{ marginTop: "env(safe-area-inset-top)" }}
        >
            {owner &&
                (owner.avatarUrl ? (
                    <img src={owner.avatarUrl} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                ) : (
                    <span className="size-8 shrink-0 rounded-full bg-trendy-blue grid place-content-center text-sm">
                        {owner.name.slice(0, 1).toUpperCase()}
                    </span>
                ))}
 
            <div className="min-w-0">
                <h1 className="text-sm font-bold leading-tight truncate">{title}</h1>
                {owner && <p className="text-xs opacity-70 leading-tight truncate">by {owner.name}</p>}
            </div>
 
            {editHref && (
                <a href={editHref} className="shrink-0 rounded-md bg-dark-gray text-light-white px-3 py-1 text-xs">
                    Edit
                </a>
            )}
        </header>
    );
}