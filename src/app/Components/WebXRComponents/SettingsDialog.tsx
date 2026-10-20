import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { CAMERA_LIMITS, useSettingsStore } from "./SettingsStore";
import { ACTIONS, eventToCombo, formatCombo, validateCombo, type SceneActionId } from "./Shortcuts";

const GROUPS = ["History", "Tools", "Objects", "Editor"] as const;
const labelOf = (id: SceneActionId) => ACTIONS.find((a) => a.id === id)?.label ?? id;

interface SettingsDialogProps {
    open: boolean;
    onClose: () => void;
    // Viewers only get the camera section: they have no tools to bind keys to.
    showShortcuts: boolean;
}

function SliderRow({ id, label, hint, value, min, max, step, onChange }: {
    id: string; label: string; hint: string; value: number; min: number; max: number; step: number;
    onChange: (v: number) => void;
}) {
    return (
        <div className="mt-3">
            <div className="flex items-baseline justify-between text-sm">
                <label htmlFor={id} className="font-medium">{label}</label>
                <span className="tabular-nums">{value.toFixed(2)}×</span>
            </div>
            <input
                id={id}
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="mt-1 w-full accent-dark-gray"
            />
            <p className="text-xs opacity-70">{hint}</p>
        </div>
    );
}

export function SettingsDialog({ open, onClose, showShortcuts }: SettingsDialogProps) {
    const camera = useSettingsStore((s) => s.camera);
    const shortcuts = useSettingsStore((s) => s.shortcuts);
    const setCamera = useSettingsStore((s) => s.setCamera);
    const setShortcut = useSettingsStore((s) => s.setShortcut);
    const resetCamera = useSettingsStore((s) => s.resetCamera);
    const resetShortcuts = useSettingsStore((s) => s.resetShortcuts);

    const [capturing, setCapturing] = useState<SceneActionId | null>(null);
    const [message, setMessage] = useState<{ id: SceneActionId; text: string; tone: "error" | "info" } | null>(null);
    const dialogRef = useRef<HTMLDivElement>(null);

    // Reset transient state each time the dialog opens
    useEffect(() => {
        if (open) {
            setCapturing(null);
            setMessage(null);
        }
    }, [open]);

    // Move focus into the dialog, and give it back to whatever opened it
    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement as HTMLElement | null;
        dialogRef.current?.focus();
        return () => previous?.focus?.();
    }, [open]);

    // Escape closes the dialog (but while recording a key, Escape only cancels the recording: see below)
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    // Recording a shortcut. Registered in the CAPTURE phase and stopped there, so the key never reaches
    // the scene shortcuts or the dialog's own Escape handler.
    useEffect(() => {
        if (!capturing) return;

        const onKey = (e: KeyboardEvent) => {
            e.preventDefault();
            e.stopPropagation();

            if (e.key === "Escape") { setCapturing(null); return; }
            const combo = eventToCombo(e);
            if (!combo) return; // only a modifier so far: keep waiting for the real key

            const problem = validateCombo(combo);
            if (problem) { setMessage({ id: capturing, text: problem, tone: "error" }); return; } // stay in recording mode

            const displaced = setShortcut(capturing, combo);
            setMessage(
                displaced
                    ? { id: capturing, text: `${formatCombo(combo)} was used by "${labelOf(displaced)}". That action is now unassigned.`, tone: "info" }
                    : null
            );
            setCapturing(null);
        };

        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [capturing, setShortcut]);

    // Keep Tab inside the dialog
    const trapTab = (e: ReactKeyboardEvent<HTMLDivElement>) => {
        if (e.key !== "Tab") return;
        const nodes = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, [tabindex]:not([tabindex="-1"])');
        if (!nodes || nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-120 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="settings-title"
                tabIndex={-1}
                onKeyDown={trapTab}
                className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-light-white p-5 font-dm text-dark-gray shadow-xl outline-none sm:max-w-lg sm:rounded-2xl"
            >
                <div className="flex items-center justify-between">
                    <h2 id="settings-title" className="text-base font-bold">Settings</h2>
                    <button type="button" onClick={onClose} aria-label="Close settings" className="size-8 rounded-full text-xl leading-none hover:bg-black/10">×</button>
                </div>

                {/* Camera */}
                <section aria-labelledby="settings-camera" className="mt-4">
                    <div className="flex items-center justify-between">
                        <h3 id="settings-camera" className="text-sm font-bold">Camera</h3>
                        <button type="button" onClick={resetCamera} className="text-xs underline">Reset</button>
                    </div>
                    <SliderRow
                        id="look-sensitivity"
                        label="Look sensitivity"
                        hint="How fast the view turns with the mouse or your finger."
                        value={camera.lookSensitivity}
                        {...CAMERA_LIMITS.lookSensitivity}
                        onChange={(v) => setCamera({ lookSensitivity: v })}
                    />
                    <SliderRow
                        id="move-speed"
                        label="Movement speed"
                        hint="How fast the camera moves. Changes apply immediately, so try them in the scene."
                        value={camera.moveSpeed}
                        {...CAMERA_LIMITS.moveSpeed}
                        onChange={(v) => setCamera({ moveSpeed: v })}
                    />
                </section>

                {/* Shortcuts */}
                {showShortcuts && (
                    <section aria-labelledby="settings-shortcuts" className="mt-6">
                        <div className="flex items-center justify-between">
                            <h3 id="settings-shortcuts" className="text-sm font-bold">Keyboard shortcuts</h3>
                            <button type="button" onClick={() => { resetShortcuts(); setMessage(null); setCapturing(null); }} className="text-xs underline">
                                Reset all
                            </button>
                        </div>
                        <p className="mt-1 text-xs opacity-70">
                            Click a shortcut, then press the new keys. W A S D and the arrow keys walk the camera, so they can't be used on their own.
                        </p>

                        {GROUPS.map((group) => (
                            <div key={group} className="mt-3">
                                <h4 className="text-[0.7rem] font-semibold uppercase tracking-wide text-slate-500">{group}</h4>
                                <ul className="mt-1 divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
                                    {ACTIONS.filter((a) => a.group === group).map((action) => {
                                        const combo = shortcuts[action.id];
                                        const isCapturing = capturing === action.id;
                                        const note = message?.id === action.id ? message : null;
                                        return (
                                            <li key={action.id} className="px-3 py-2">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm">{action.label}</span>
                                                    <span className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => { setMessage(null); setCapturing(isCapturing ? null : action.id); }}
                                                            aria-label={`${action.label} shortcut: ${formatCombo(combo)}. Click to change.`}
                                                            className={`min-w-28 rounded-md border px-2 py-1 text-xs ${isCapturing ? "border-dark-gray bg-dark-gray text-light-white" : "border-gray-300 hover:bg-gray-100"} ${!combo && !isCapturing ? "italic opacity-60" : ""}`}
                                                        >
                                                            {isCapturing ? "Press keys… (Esc cancels)" : formatCombo(combo)}
                                                        </button>
                                                        {combo && (
                                                            <button
                                                                type="button"
                                                                onClick={() => { setShortcut(action.id, ""); setMessage(null); }}
                                                                aria-label={`Clear the ${action.label} shortcut`}
                                                                className="size-6 rounded-full text-sm leading-none hover:bg-black/10"
                                                            >
                                                                ×
                                                            </button>
                                                        )}
                                                    </span>
                                                </div>
                                                {note && (
                                                    <p role={note.tone === "error" ? "alert" : "status"} className={`mt-1 text-xs ${note.tone === "error" ? "text-red-700" : "text-slate-600"}`}>
                                                        {note.text}
                                                    </p>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </section>
                )}

                <p className="mt-4 text-xs opacity-70">Saved on this device.</p>
                <button type="button" onClick={onClose} className="mt-3 w-full rounded-md bg-dark-gray py-2 text-sm text-light-white">
                    Done
                </button>
            </div>
        </div>
    );
}