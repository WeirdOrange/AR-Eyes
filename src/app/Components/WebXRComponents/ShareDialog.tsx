import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useSceneMetaStore, useViewPointStore, type Visibility } from "./SceneStore";

export const VIEWER_BASE = "/s";
export const EDITOR_BASE = "/Scene-Builder";

export const viewerUrl = (sceneId: string) => `${window.location.origin}${VIEWER_BASE}/${sceneId}`;
export const editorPath = (sceneId: string) => `${EDITOR_BASE}/${sceneId}`;

const OPTIONS: { value: Visibility; label: string; hint: string }[] = [
    { value: "private", label: "Only me", hint: "Nobody else can open this scene." },
    { value: "link", label: "Anyone with the link", hint: "Not listed anywhere. Viewers can look around and tap objects, never edit." },
    { value: "public", label: "Public", hint: "Anyone can find and view it. Viewers can never edit." },
];

interface ShareDialogProps {
    open: boolean;
    onClose: () => void;
    sceneId: string;
    saveNow: () => Promise<boolean>;
}

export const viewerUrl = (sceneId: string, viewpointId?: string | null) =>
    `${window.location.origin}${VIEWER_BASE}/${sceneId}${viewpointId ? `?vp=${encodeURIComponent(viewpointId)}` : ""}`;

export function ShareDialog({ open, onClose, sceneId, saveNow }: ShareDialogProps) {
    const title = useSceneMetaStore((s) => s.title);
    const visibility = useSceneMetaStore((s) => s.visibility);
    const saveStatus = useSceneMetaStore((s) => s.saveStatus);
    const setMeta = useSceneMetaStore((s) => s.setMeta);

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const qrRef = useRef<HTMLDivElement>(null);
    const linkRef = useRef<HTMLInputElement>(null);

    const viewpoints = useViewPointStore((s) => s.viewpoints);
    const [viewpointId, setViewpointId] = useState("");
    const chosen = viewpoints.some((v) => v.id === viewpointId) ? viewpointId : ""; // deleted view falls back
    const url = viewerUrl(sceneId, chosen || null);
    const shared = visibility !== "private";

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    useEffect(() => {
        if (open && shared) void saveNow();
    }, [open]);

    if (!open) return null;

    const persist = async (revert: () => void) => {
        setBusy(true);
        setError(null);
        const ok = await saveNow();
        setBusy(false);
        if (!ok) {
            revert();
            setError("Couldn't save the scene. Check your connection and try again.");
        }
    }

    const changeVisibility = async (next: Visibility) => {
        if (next === visibility || busy) return;
        const previous = visibility;
        setMeta ({visibility: next});
        await persist(() => setMeta({visibility: previous}));
    }

    const commitTitle = async (value: string) => {
        const clean = value.trim() || "Untitled Scene";
        if (clean === title) return;
        const previous = title;
        setMeta({ title: clean });
        await persist(() => setMeta({ title: previous }));
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500)
        } catch (error) {
            console.error("Link Sharing Failed: ", error);
            linkRef.current?.select();
        }
    }

    const nativeShare = async () => {
        try {
            await navigator.share({ title, url });
        } catch (error) {
            console.error("Sharing Failed: ", error);
        }
    }

    const downloadQr = () => {
        const svg = qrRef.current?.querySelector('svg');
        if (!svg) return;
        const blob = new Blob([new XMLSerializer().serializeToString(svg)], {type: "image/svg+xml"});
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = `${title.replace(/[^\w-]+/g, "-").toLowerCase() || "scene"}-qr.svg`;
        a.click();
        URL.revokeObjectURL(href);
    };

    return (
        <div
            className="fixed inset-0 z-110 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="share-dialog-title"
                className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-light-white text-dark-gray font-dm shadow-xl p-5"
            >
                <div className="flex items-center justify-between">
                    <h2 id="share-dialog-title" className="text-base font-bold">Share scene</h2>
                    <button onClick={onClose} aria-label="Close" className="size-8 rounded-full hover:bg-black/10 text-xl leading-none">×</button>
                </div>
 
                <label className="block mt-4 text-xs font-medium" htmlFor="share-title">Scene name</label>
                <input
                    id="share-title"
                    defaultValue={title}
                    onBlur={(e) => commitTitle(e.currentTarget.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                    className="mt-1 w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-sm"
                />
 
                <fieldset className="mt-4" disabled={busy}>
                    <legend className="text-xs font-medium">Who can view</legend>
                    <div className="mt-1 flex flex-col gap-2">
                        {OPTIONS.map((o) => (
                            <label
                                key={o.value}
                                className={`flex gap-3 rounded-md border px-3 py-2 cursor-pointer ${visibility === o.value ? "border-dark-gray bg-white" : "border-gray-300"}`}
                            >
                                <input
                                    type="radio"
                                    name="visibility"
                                    className="mt-1"
                                    checked={visibility === o.value}
                                    onChange={() => changeVisibility(o.value)}
                                />
                                <span>
                                    <span className="block text-sm font-medium">{o.label}</span>
                                    <span className="block text-xs opacity-70">{o.hint}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
 
                <p role="status" className="mt-3 min-h-5 text-xs">
                    {busy || saveStatus === "saving" ? "Saving…" : error ? <span className="text-red-700">{error}</span> : saveStatus === "saved" ? "Saved ✓" : ""}
                </p>
 
                {shared && !busy && !error && (
                    <div className="mt-2">
                        {viewpoints.length > 0 && (
                            <div className="mb-3">
                                <label className="block text-xs font-medium" htmlFor="share-viewpoint">Open at</label>
                                <select
                                    id="share-viewpoint"
                                    value={chosen}
                                    onChange={(e) => { setViewpointId(e.target.value); void persist(() => {}); }}
                                    className="mt-1 w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-xs"
                                >
                                    <option value="">Scene start view</option>
                                    {viewpoints.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                                </select>
                            </div>
                        )}
                        
                        <label className="block text-xs font-medium" htmlFor="share-link">Link</label>
                        <div className="mt-1 flex gap-2">
                            <input
                                id="share-link"
                                ref={linkRef}
                                readOnly
                                value={url}
                                onFocus={(e) => e.currentTarget.select()}
                                className="min-w-0 flex-1 rounded-md border border-gray-400 bg-white px-3 py-2 text-xs"
                            />
                            <button onClick={copyLink} className="shrink-0 rounded-md bg-dark-gray text-light-white px-3 text-xs">
                                {copied ? "Copied" : "Copy"}
                            </button>
                        </div>
 
                        {typeof navigator.share === "function" && (
                            <button onClick={nativeShare} className="mt-2 w-full rounded-md border border-dark-gray py-2 text-xs">
                                Share…
                            </button>
                        )}
 
                        <div className="mt-4 flex items-center gap-4">
                            <div ref={qrRef} className="shrink-0 rounded-md bg-white p-3">
                                <QRCodeSVG value={url} size={144} level="M" />
                            </div>
                            <div className="text-xs">
                                <p className="opacity-80">Scan to open the scene. Print it and put it in the room to start AR on site.</p>
                                <button onClick={downloadQr} className="mt-2 underline">Download QR (SVG)</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}