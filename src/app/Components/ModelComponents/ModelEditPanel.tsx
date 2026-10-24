import { useEffect, useState, type ReactNode } from "react";
import PanelSheet from "./PanelSheet";
import {
    DEFAULT_CROP, DEFAULT_EDIT_STATE, MIN_CROP_GAP,
    type CropBox, type ModelEditState,
} from "./ModelSceneManager";

interface ModelEditPanelProps {
     name: string;
    onNameChange: (name: string) => void;
    edit: ModelEditState;
    onEditChange: (next: ModelEditState) => void;
    baseSize: { x: number; y: number; z: number } | null;
    onFitToView: () => void;
    onSave: () => void;
    onClose: () => void;
    canSave: boolean;
    saving: boolean;
    error: string | null;
    onApplyEdits: () => void;
    onRestoreOriginal: () => void;
    hasOriginal: boolean;
    bakeBusy: boolean;
    thumbnailUrl: string | null;
    onSetThumbnail: () => void;
    thumbBusy: boolean;
}

const wrapAngle = (deg: number) => {
    const r = ((deg + 180) % 360 + 360) % 360 - 180;
    return Math.round(r);
};

export default function ModelEditPanel({
    name, onNameChange, edit, onEditChange, baseSize, onFitToView, onSave, onClose, canSave, saving, error,
    onApplyEdits, onRestoreOriginal, hasOriginal, bakeBusy, thumbnailUrl, onSetThumbnail, thumbBusy,
}: ModelEditPanelProps) {
    const setScale = (scale: number) => onEditChange({ ...edit, scale: Math.min(100, Math.max(0.01, scale)) });
    const setRotation = (axis: "x" | "y" | "z", deg: number) =>
        onEditChange({ ...edit, rotation: { ...edit.rotation, [axis]: wrapAngle(deg) } });

    // Each crop handle can't cross its partner; both are stored as 0..1 fractions.
    const setCrop = (key: keyof CropBox, value: number) => {
        const next = { ...edit.crop };
        const isMin = key.startsWith("min");
        const partner = (isMin ? key.replace("min", "max") : key.replace("max", "min")) as keyof CropBox;
        next[key] = isMin
            ? Math.min(value, edit.crop[partner] - MIN_CROP_GAP)
            : Math.max(value, edit.crop[partner] + MIN_CROP_GAP);
        onEditChange({ ...edit, crop: next });
    };

    const cropSpan = (a: "X" | "Y" | "Z") =>
        edit.crop[`max${a}` as keyof CropBox] - edit.crop[`min${a}` as keyof CropBox];

    const fullSize = baseSize && {
        x: baseSize.x * edit.scale,
        y: baseSize.y * edit.scale,
        z: baseSize.z * edit.scale,
    };

    const c = edit.crop;
    const cropActive = c.minX > 0 || c.minY > 0 || c.minZ > 0 || c.maxX < 1 || c.maxY < 1 || c.maxZ < 1;
    const sizeOrRotationChanged = Math.abs(edit.scale - 1) > 1e-6 || edit.rotation.x !== 0 || edit.rotation.y !== 0 || edit.rotation.z !== 0;
    const pendingEdits = cropActive || sizeOrRotationChanged;

    return (
        <PanelSheet
            title="Edit model"
            onClose={onClose}
            footer={
                <div className="flex flex-col gap-2 z-100">
                    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => onEditChange(DEFAULT_EDIT_STATE)}
                            className="h-10 flex-1 rounded-md bg-light-gray text-xs font-dm text-dark-gray hover:bg-gray-300"
                        >
                            Reset edits
                        </button>
                        <button
                            type="button"
                            onClick={onSave}
                            disabled={!canSave || saving}
                            className="h-10 flex-1 rounded-md bg-blue-lavender text-xs font-dm font-bold text-light-white hover:bg-mooder-blue disabled:opacity-40 disabled:pointer-events-none"
                        >
                            {saving ? "Saving…" : "Save changes"}
                        </button>
                    </div>
                </div>
            }
        >
            <div className="flex flex-col gap-6 pt-2 text-left">
                {/* Name */}
                <Group title="Name">
                    <input
                        type="text"
                        value={name}
                        maxLength={80}
                        onChange={(e) => onNameChange(e.target.value)}
                        placeholder="Model name"
                        className="h-10 w-full rounded-md border border-indigo-300 bg-white px-3 text-sm font-barlow outline-none focus-visible:ring-2 focus-visible:ring-blue-lavender"
                    />
                </Group>

                {/* Size */}
                <Group title="Size">
                    <SliderRow
                        label="Scale"
                        display={`${Math.round(edit.scale * 100)}%`}
                        min={10} max={500} step={1}
                        value={Math.round(edit.scale * 100)}
                        onChange={(v) => setScale(v / 100)}
                    />
                    {fullSize ? (
                        <>
                            <div className="grid grid-cols-3 gap-2">
                                <NumberField label="Width" value={fullSize.x} onCommit={(v) => setScale(v / baseSize!.x)} />
                                <NumberField label="Height" value={fullSize.y} onCommit={(v) => setScale(v / baseSize!.y)} />
                                <NumberField label="Depth" value={fullSize.z} onCommit={(v) => setScale(v / baseSize!.z)} />
                            </div>
                            <p className="text-[11px] leading-snug text-purple-gray">
                                Photogrammetry models have no real-world scale. Type one measured dimension and the rest follows, proportionally.
                            </p>
                        </>
                    ) : (
                        <p className="text-[11px] text-purple-gray">Measuring model…</p>
                    )}
                    <button type="button" onClick={onFitToView} className="self-start text-xs font-dm text-blue-lavender underline underline-offset-2">
                        Fit to view
                    </button>
                </Group>

                {/* Rotation */}
                <Group title="Rotation">
                    {(["x", "y", "z"] as const).map((axis) => (
                        <div key={axis} className="flex flex-col gap-1">
                            <SliderRow
                                label={`${axis.toUpperCase()} axis`}
                                display={`${edit.rotation[axis]}°`}
                                min={-180} max={180} step={1}
                                value={edit.rotation[axis]}
                                onChange={(v) => setRotation(axis, v)}
                            />
                            <div className="flex gap-2">
                                <QuickButton onClick={() => setRotation(axis, edit.rotation[axis] - 90)}>−90°</QuickButton>
                                <QuickButton onClick={() => setRotation(axis, edit.rotation[axis] + 90)}>+90°</QuickButton>
                                <QuickButton onClick={() => setRotation(axis, 0)}>0°</QuickButton>
                            </div>
                        </div>
                    ))}
                    <p className="text-[11px] leading-snug text-purple-gray">
                        Lying on its side? Try X −90° (many photogrammetry tools export Z-up).
                    </p>
                </Group>

                {/* Crop */}
                <Group
                    title="Crop"
                    action={
                        <button
                            type="button"
                            onClick={() => onEditChange({ ...edit, crop: DEFAULT_CROP })}
                            className="text-xs font-dm text-blue-lavender underline underline-offset-2"
                        >
                            Clear crop
                        </button>
                    }
                >
                    {(["X", "Y", "Z"] as const).map((a) => (
                        <div key={a} className="flex flex-col gap-1">
                            <SliderRow
                                label={`${a} from`}
                                display={`${Math.round(edit.crop[`min${a}` as keyof CropBox] * 100)}%`}
                                min={0} max={100} step={1}
                                value={Math.round(edit.crop[`min${a}` as keyof CropBox] * 100)}
                                onChange={(v) => setCrop(`min${a}` as keyof CropBox, v / 100)}
                            />
                            <SliderRow
                                label={`${a} to`}
                                display={`${Math.round(edit.crop[`max${a}` as keyof CropBox] * 100)}%`}
                                min={0} max={100} step={1}
                                value={Math.round(edit.crop[`max${a}` as keyof CropBox] * 100)}
                                onChange={(v) => setCrop(`max${a}` as keyof CropBox, v / 100)}
                            />
                            <p className="text-[11px] text-purple-gray">Keeping {Math.round(cropSpan(a) * 100)}% of the {a} axis</p>
                        </div>
                    ))}
                    <p className="text-[11px] leading-snug text-purple-gray">
                        The blue box previews what will stay.
                    </p>
                </Group>

                <Group title="Thumbnail">
                    <div className="aspect-4/3 overflow-hidden rounded-lg border border-indigo-300/60 bg-light-purple">
                        {thumbnailUrl ? (
                            <img src={thumbnailUrl} alt="Current thumbnail" className="h-full w-full object-cover" />
                        ) : (
                            <div className="grid h-full place-content-center text-[11px] text-purple-gray">No thumbnail yet</div>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onSetThumbnail}
                        disabled={thumbBusy || bakeBusy || saving}
                        className="h-10 rounded-md bg-light-purple text-xs font-dm text-dark-gray hover:bg-blue-periwinkle disabled:opacity-40 disabled:pointer-events-none"
                    >
                        {thumbBusy ? "Saving thumbnail…" : "Use current view as thumbnail"}
                    </button>
                    <p className="text-[11px] leading-snug text-purple-gray">
                        Turn the model to the angle you want, then save. This is what people see in the library and when you share it.
                        On a phone, close this panel and use the Thumbnail button instead.
                    </p>
                </Group>

                {/* Save keeps these as adjustable viewer settings; this writes them into the files */}
                <Group title="Make permanent">
                    <p className="text-[11px] leading-snug text-purple-gray">
                        "Save changes" keeps the crop, size and rotation as settings in this viewer. Applying writes them into the model files
                        themselves, so AR and every 3D scene use the corrected model. Your original files are kept and can be restored.
                    </p>
                    <button
                        type="button"
                        onClick={onApplyEdits}
                        disabled={!pendingEdits || bakeBusy || saving}
                        className="h-10 rounded-md bg-blue-lavender text-xs font-dm font-bold text-light-white hover:bg-mooder-blue disabled:opacity-40 disabled:pointer-events-none"
                    >
                        {bakeBusy ? "Applying… this can take a minute" : "Apply to the model files"}
                    </button>
                    {hasOriginal && (
                        <button
                            type="button"
                            onClick={onRestoreOriginal}
                            disabled={bakeBusy}
                            className="h-9 rounded-md bg-light-gray text-xs font-dm text-dark-gray hover:bg-gray-300 disabled:opacity-40 disabled:pointer-events-none"
                        >
                            Restore original files
                        </button>
                    )}
                </Group>
            </div>
        </PanelSheet>
    );
}

/* ---------- small building blocks ---------- */

function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <fieldset className="flex flex-col gap-3 border-0 p-0 m-0 min-w-0">
            <legend className="sr-only">{title}</legend>
            <div className="flex items-center justify-between border-b border-indigo-300/60 pb-1">
                <h3 className="font-dm text-xs font-bold">{title}</h3>
                {action}
            </div>
            {children}
        </fieldset>
    );
}

interface SliderRowProps {
    label: string;
    display: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (value: number) => void;
}

function SliderRow({ label, display, min, max, step, value, onChange }: SliderRowProps) {
    return (
        <label className="flex flex-col gap-1">
            <span className="flex justify-between text-xs font-barlow">
                <span>{label}</span>
                <span className="tabular-nums text-purple-gray">{display}</span>
            </span>
            
            <input
                type="range"
                min={min} max={max} step={step} value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="h-8 w-full accent-blue-lavender touch-pan-y"
            />
        </label>
    );
}

function QuickButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="h-8 flex-1 rounded-md bg-light-purple text-[11px] font-dm text-dark-gray hover:bg-blue-periwinkle"
        >
            {children}
        </button>
    );
}

const formatNumber = (n: number) => (Number.isFinite(n) ? String(Number(n.toPrecision(4))) : "");

/** Free typing in a text box, applied on blur / Enter so "1." or an empty box doesn't fight the user. */
function NumberField({ label, value, onCommit }: { label: string; value: number; onCommit: (value: number) => void }) {
    const [text, setText] = useState(formatNumber(value));
    useEffect(() => setText(formatNumber(value)), [value]);

    const commit = () => {
        const n = parseFloat(text);
        if (Number.isFinite(n) && n > 0) onCommit(n);
        else setText(formatNumber(value));
    };

    return (
        <label className="flex flex-col gap-1 text-xs font-barlow">
            {label}
            <input
                type="text"
                inputMode="decimal"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                className="h-9 w-full rounded-md border border-indigo-300 bg-white px-2 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-blue-lavender"
            />
        </label>
    );
}