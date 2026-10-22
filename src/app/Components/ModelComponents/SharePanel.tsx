import { useEffect, useRef, useState } from "react";
import { FiCheck, FiCopy, FiShare2 } from "react-icons/fi";
import PanelSheet from "./PanelSheet";
import type { Visibility } from "./ModelApi";
import { QRCodeSVG } from "qrcode.react";

interface SharePanelProps {
    modelId: string;
    modelName: string;
    visibility: Visibility;
    isOwner: boolean;
    onVisibilityChange: (visibility: Visibility) => Promise<void>;
    onClose: () => void;
}

const OPTIONS: { value: Visibility; title: string; hint: string }[] = [
    { value: "private", title: "Only me", hint: "Nobody else can open this model, even with the link." },
    { value: "public", title: "Anyone with the link", hint: "Also listed in Explore for the whole community." },
];

export default function SharePanel({ modelId, modelName, visibility, isOwner, onVisibilityChange, onClose }: SharePanelProps) {
    const link = `${window.location.origin}/model-viewer/${modelId}`;
    const [copied, setCopied] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    const qrRef = useRef<HTMLDivElement>(null);
    const linkRef = useRef<HTMLInputElement>(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(link);
        } catch {
            // Older browsers / non-secure contexts: fall back to a temporary textarea.
            const area = document.createElement("textarea");
            area.value = link;
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            document.execCommand("copy");
            area.remove();
        }
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
    };

    const nativeShare = async () => {
        try {
            await navigator.share({ title: modelName, text: `Take a look at "${modelName}" in 3D`, url: link });
        } catch {
            /* the person closed the share sheet; nothing to do */
        }
    };

    const changeVisibility = async (next: Visibility) => {
        if (next === visibility || busy) return;
        setBusy(true);
        setError(null);
        try {
            await onVisibilityChange(next);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Couldn't change who can see this model.");
        } finally {
            setBusy(false);
        }
    };

    const downloadQr = () => {
        const svg = qrRef.current?.querySelector('svg');
        if (!svg) return;
        const blob = new Blob([new XMLSerializer().serializeToString(svg)], {type: "image/svg+xml"});
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = `${modelName.replace(/[^\w-]+/g, "-").toLowerCase() || "scene"}-qr.svg`;
        a.click();
        URL.revokeObjectURL(href);
    };

    const isReachable = visibility === "public" || isOwner;

    return (
        <PanelSheet title="Share model" onClose={onClose}>
            <div className="flex flex-col gap-5 pt-2 z-100 text-left">
                {isOwner && (
                    <fieldset className="flex flex-col gap-2 border-0 p-0 m-0">
                        <legend className="mb-1 font-dm text-xs font-bold">Who can view</legend>
                        {OPTIONS.map((o) => (
                            <label
                                key={o.value}
                                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                                    visibility === o.value ? "border-blue-lavender bg-light-blue" : "border-indigo-300/60 hover:bg-light-purple"
                                } ${busy ? "opacity-60 pointer-events-none" : ""}`}
                            >
                                <input
                                    type="radio"
                                    name="visibility"
                                    checked={visibility === o.value}
                                    onChange={() => changeVisibility(o.value)}
                                    className="mt-1 accent-blue-lavender"
                                />
                                <span>
                                    <span className="block text-sm font-barlow font-medium">{o.title}</span>
                                    <span className="block text-[11px] leading-snug text-purple-gray">{o.hint}</span>
                                </span>
                            </label>
                        ))}
                        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                    </fieldset>
                )}

                <div className="flex flex-col gap-2">
                    <label htmlFor="share-link" className="font-dm text-xs font-bold">Link</label>
                    <div className="flex gap-2">
                        <input
                            id="share-link"
                            readOnly
                            value={link}
                            onFocus={(e) => e.currentTarget.select()}
                            className="h-10 min-w-0 flex-1 rounded-md border border-indigo-300 bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-lavender"
                        />
                        <button
                            type="button"
                            onClick={copyLink}
                            aria-label="Copy link"
                            className="grid h-10 w-10 shrink-0 place-content-center rounded-md bg-blue-lavender text-light-white hover:bg-mooder-blue"
                        >
                            {copied ? <FiCheck /> : <FiCopy />}
                        </button>
                    </div>
                    <p aria-live="polite" className="h-4 text-[11px] text-purple-gray">
                        {copied ? "Link copied." : !isReachable ? "This link only works for you until you make the model public." : ""}
                    </p>

                    {typeof navigator !== "undefined" && "share" in navigator && (
                        <button
                            type="button"
                            onClick={nativeShare}
                            disabled={!isReachable}
                            className="flex h-10 items-center justify-center gap-2 rounded-md bg-light-purple text-xs font-dm text-dark-gray hover:bg-blue-periwinkle disabled:opacity-40 disabled:pointer-events-none"
                        >
                            <FiShare2 /> Share via…
                        </button>
                    )}
                </div>
                <div className="mt-4 flex items-center gap-4">
                    <div ref={qrRef} className="shrink-0 rounded-md bg-white p-3">
                        <QRCodeSVG value={link} size={144} level="M" />
                    </div>
                    <div className="text-xs">
                        <p className="opacity-80">Scan to open the scene. Print it and put it in the room to start AR on site.</p>
                        <button onClick={downloadQr} className="mt-2 underline">Download QR (SVG)</button>
                    </div>
                </div>

                <p className="text-[11px] leading-snug text-purple-gray">
                    Anyone who opens a shared link sees the model with your size, rotation and crop. On a phone they can also place it in AR.
                </p>
            </div>
        </PanelSheet>
    );
}