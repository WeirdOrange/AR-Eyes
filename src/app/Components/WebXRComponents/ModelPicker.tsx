import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../Auth/AuthContext";
import { supabase } from "../../../api/Supabase";
import { resolveModelUrl } from "./LoadModeltoScene";

export interface LibraryModel {
    id: string;
    name: string;
    description: string | null;
    r2_model_path: string;
    r2_thumbnail_path: string | null;
    file_size_bytes: number | null;
    visibility: "private" | "whitelist" | "link" | "public";
    created_at: string;
    user_id: string;
    owner_name: string | null;
    is_mine: boolean;
}

const VISIBILITY_LABEL: Record<LibraryModel["visibility"], string> = {
    private: "Private",
    whitelist: "Group",
    link: "Link",
    public: "Public",
}

function formatSize(bytes: number | null): string {
    if (!bytes) return "";
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes/1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface ModelPickerProps {
    onPick: (model: LibraryModel) => void;
    disabled?: boolean;
}

export function ModelPicker({onPick, disabled}: ModelPickerProps) {
    const { user } = useAuth();
    const userId = user?.id ?? null;

    const [models, setModels] = useState<LibraryModel[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError(null);

            try {
                const {data, error: querryError} = await supabase.from("models")
                                                            .select("*")
                                                            .order("created_at", {ascending: false})
                                                            .limit(50);
                if (cancelled) return;
                if (querryError) throw querryError;
                setModels((data ?? []) as LibraryModel[]);

            } catch (error) {
                if (cancelled) return;
                console.error("Could not load Model Library: ", error);
                setError("Couldn't load models.");

            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        void load();
        return () => {cancelled = true};
    }, [userId, reloadKey]);

    const groups = useMemo(() => {
        const q = query.trim().toLowerCase();
        const visible = models.filter(
            (m) => !q || m.name.toLowerCase().includes(q) || (m.owner_name ?? "").toLowerCase().includes(q)
        );
        return [
            { title: "My models", items: visible.filter((m) => m.is_mine) },
            { title: "Shared with me", items: visible.filter((m) => !m.is_mine && m.visibility === "whitelist") },
            { title: "Public", items: visible.filter((m) => !m.is_mine && m.visibility === "public") },
        ]
    }, [models, query]);

    const total = groups.reduce((n, g) => n+g.items.length, 0);

    return (
        <div className="p-2 flex flex-col gap-3">
            <div className="flex gap-1">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search models"
                    aria-label="Search models"
                    className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-dark-gray"
                />
                <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    aria-label="Refresh models"
                    title="Refresh"
                    className="shrink-0 rounded-md border border-gray-300 px-2 text-xs text-dark-gray hover:bg-light-blue"
                >
                    ↻
                </button>
            </div>
 
            {loading && <p className="text-xs text-slate-500">Loading models…</p>}
            {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
            {!loading && !error && total === 0 && (
                <p className="text-xs text-slate-500">{query ? "No models match your search." : "No models yet."}</p>
            )}
 
            {groups.map(
                (group) =>
                    group.items.length > 0 && (
                        <section key={group.title} aria-label={group.title}>
                            <h3 className="mb-1 text-[0.7rem] font-semibold uppercase tracking-wide text-slate-500">
                                {group.title} <span className="font-normal">({group.items.length})</span>
                            </h3>
                            <ul className="flex flex-col gap-2">
                                {group.items.map((m) => (
                                    <li key={m.id}>
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => onPick(m)}
                                            className="w-full overflow-hidden rounded-lg border border-gray-300 bg-white text-left hover:bg-light-blue disabled:opacity-50"
                                        >
                                            <div className="aspect-4/3 w-full bg-gray-100">
                                                {m.r2_thumbnail_path ? (
                                                    <img
                                                        src={resolveModelUrl(m.r2_thumbnail_path)}
                                                        alt=""
                                                        loading="lazy"
                                                        className="size-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="grid size-full place-content-center text-[0.65rem] text-gray-400">
                                                        No preview
                                                    </span>
                                                )}
                                            </div>
                                            <div className="px-2 py-1.5">
                                                <p className="truncate text-xs font-medium text-dark-gray">{m.name}</p>
                                                <p className="truncate text-[0.65rem] text-slate-500">
                                                    {m.is_mine ? VISIBILITY_LABEL[m.visibility] : `by ${m.owner_name ?? "Unknown"}`}
                                                    {m.file_size_bytes ? ` · ${formatSize(m.file_size_bytes)}` : ""}
                                                </p>
                                            </div>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )
            )}
        </div>
    );
}