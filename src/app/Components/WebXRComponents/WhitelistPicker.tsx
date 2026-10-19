import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { useAuth } from "../../Auth/AuthContext";
import { supabase } from "../../../api/Supabase";

interface Group {
    id: string;
    name: string;
    members: string[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const byName = (a: Group, b: Group) => a.name.localeCompare(b.name);

export function WhitelistPicker({sceneId}: {sceneId: string}) {
    const { user } = useAuth();

    const [groups, setGroups] = useState<Group[]>([]);
    const [attached, setAttached] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [newGroup, setNewGroup] = useState("");
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [expanded, setExpanded] = useState<string | null>(null);

    const load = useCallback(async() => {
        setError(null);

        try {
            const [lists, links] = await Promise.all([
                supabase.from("whitelists").select("id, name, whitelist_members(email)").order("name"),
                supabase.from("scene_whitelist").select("whitelist_id").eq("scene_id", sceneId),
            ]);

            if (lists.error) throw lists.error;
            if (links.error) throw links.error

            setGroups(
                (lists.data ?? []).map((g) => ({
                    id: g.id,
                    name: g.name,
                    members: (g.whitelist_members ?? []).map((m) =>m.email).sort(),
                }))
            )
            setAttached(new Set((links.data ?? []).map((l) => l.whitelist_id as string)))

        } catch (e) {
            console.error("Could not load whitelists: ", e);
            setError("Couldn't load your groups.");
        } finally {
            setLoading(false);
        }
    }, [sceneId]);

    useEffect(() => {void load();}, [load]);

    const attach = async (groupId: string, on: boolean): Promise<boolean> => {
        const {error: err} = on
            ? await supabase.from("scene_whitelist").insert({ scene_id: sceneId, whitelist_id: groupId })
            : await supabase.from("scene_whitelist").delete().eq("scene_id", sceneId).eq("whitelist_id", groupId);

        if (err) {
            setError(err.message);
            return false;
        }
        setAttached((prev) => {
            const next = new Set(prev);
            if (on) next.add(groupId);
            else next.delete(groupId);
            return next;
        });

        return true;
    }

    const createGroup = async (e: SyntheticEvent) => {
        e.preventDefault();
        const name = newGroup.trim();
        if (!name || !user) return;
        setError(null);

        const {data, error} = await supabase.from("whitelists")
                                            .insert({user_id: user.id, name})
                                            .select("id, name")
                                            .single();
        if (error) {
            setError(error.code === "23505" ? "You already have a group with that name." : error.message);
            return;
        }

        setGroups((prev) => [...prev, { id: data.id, name: data.name, members:[] }].sort(byName));
        setNewGroup("");
        setExpanded(data.id);
        await attach(data.id, true);
    };

    const addMembers = async (group: Group) => {
        const emails = Array.from(
            new Set((drafts[group.id] ?? "").split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))
        );

        if (emails.length === 0) return;

        const invalid = emails.filter((x) => !EMAIL.test(x));
        if (invalid.length) {
            setError(`Not a valid email: ${invalid.join(", ")}`);
            return;
        }
        setError(null);
        
        const fresh = emails.filter((x) => !group.members.includes(x));
        if (fresh.length) {
            const { error } = await supabase.from("whitelist_members")
                                        .insert(fresh.map((email) => ({whitelist_id: group.id, email})));
            if (error) {
                setError(error.message);
                return;
            }

            setGroups((prev) => prev.map((g) => (g.id === group.id ? {...g, members: [...g.members, ...fresh].sort()} : g)))
        };
        setDrafts((prev) => ({...prev, [group.id]: ""}));
    };

    const removeMember = async (group: Group, email: string) => {
        setError(null);
        const { error: err } = await supabase
            .from("whitelist_members")
            .delete()
            .eq("whitelist_id", group.id)
            .eq("email", email);

        if (err) {
            setError(err.message);
            return;
        }
        setGroups((prev) =>
            prev.map((g) => (g.id === group.id ? { ...g, members: g.members.filter((m) => m !== email) } : g))
        );
    }

    const deleteGroup = async (group: Group) => {
        if (!window.confirm(`Delete the group "${group.name}"? It will stop sharing every scene it is attached to,`)) return;
        setError(null);
        const { error: err } = await supabase.from("whitelists").delete().eq("id", group.id);
        if (err) {
            setError(err.message);
            return;
        }
        setGroups((prev) => prev.filter((g) => g.id !== group.id));
        setAttached((prev) => {
            const next = new Set(prev);
            next.delete(group.id);
            return next;
        });
    }

    return (
        <div className="mt-3">
            <p className="text-xs font-medium">Share with these groups</p>
 
            {loading && <p className="mt-1 text-xs opacity-70">Loading your groups…</p>}
 
            <ul className="mt-1 flex flex-col gap-2">
                {groups.map((g) => (
                    <li key={g.id} className="rounded-md border border-gray-300 bg-white">
                        <div className="flex items-center gap-2 px-3 py-2">
                            <label className="flex min-w-0 grow cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={attached.has(g.id)}
                                    onChange={(e) => void attach(g.id, e.target.checked)}
                                />
                                <span className="truncate text-sm">{g.name}</span>
                                <span className="shrink-0 text-xs opacity-60">
                                    {g.members.length} {g.members.length === 1 ? "person" : "people"}
                                </span>
                            </label>
                            <button
                                type="button"
                                onClick={() => setExpanded(expanded === g.id ? null : g.id)}
                                aria-expanded={expanded === g.id}
                                className="shrink-0 text-xs underline"
                            >
                                {expanded === g.id ? "Done" : "Edit people"}
                            </button>
                        </div>
 
                        {expanded === g.id && (
                            <div className="border-t border-gray-200 px-3 py-2">
                                {g.members.length > 0 ? (
                                    <ul className="flex flex-wrap gap-1">
                                        {g.members.map((email) => (
                                            <li key={email} className="flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs">
                                                <span className="max-w-40 truncate">{email}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => void removeMember(g, email)}
                                                    aria-label={`Remove ${email}`}
                                                    className="leading-none"
                                                >
                                                    ×
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-xs opacity-70">Nobody yet.</p>
                                )}
 
                                <form
                                    onSubmit={(e) => { e.preventDefault(); void addMembers(g); }}
                                    className="mt-2 flex gap-2"
                                >
                                    <input
                                        type="text"
                                        inputMode="email"
                                        value={drafts[g.id] ?? ""}
                                        onChange={(e) => setDrafts((prev) => ({ ...prev, [g.id]: e.target.value }))}
                                        placeholder="Add emails (comma separated)"
                                        aria-label={`Add people to ${g.name}`}
                                        className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1 text-xs"
                                    />
                                    <button type="submit" className="shrink-0 rounded-md bg-dark-gray px-3 text-xs text-light-white">
                                        Add
                                    </button>
                                </form>
 
                                <button
                                    type="button"
                                    onClick={() => void deleteGroup(g)}
                                    className="mt-2 text-xs text-red-700 underline"
                                >
                                    Delete group
                                </button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
 
            <form onSubmit={createGroup} className="mt-2 flex gap-2">
                <input
                    type="text"
                    value={newGroup}
                    onChange={(e) => setNewGroup(e.target.value)}
                    placeholder="New group name"
                    aria-label="New group name"
                    maxLength={80}
                    className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                />
                <button type="submit" disabled={!newGroup.trim()} className="shrink-0 rounded-md border border-dark-gray px-3 text-xs disabled:opacity-40">
                    Create
                </button>
            </form>
 
            {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
 
            {!loading && attached.size === 0 && (
                <p className="mt-2 text-xs opacity-80">
                    Pick at least one group, otherwise only you can open this scene.
                </p>
            )}
            <p className="mt-1 text-xs opacity-70">
                People sign in with the email you add here. Send them the link or QR code below.
            </p>
        </div>
    );
}