import { useEffect, useRef, useState } from "react";

const SWATCHES = ["#e8e6e1", "#ef4444", "#f59e0b", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7", "#475569"];

interface ColorFieldProps {
    label: string;
    value: string; // "#rrggbb"
    disabled?: boolean;
    onCommit: (hex: string) => void;
}

export function ColorField({ label, value, disabled, onCommit }: ColorFieldProps) {
    const [draft, setDraft] = useState(value);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => setDraft(value), [value]);

    const pick = (hex: string, delay: number) => {
        setDraft(hex);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
            if (hex.toLowerCase() !== value.toLowerCase()) onCommit(hex);
        }, delay);
    };

    return (
        <div className="col-span-3 mt-2 px-4 text-left">
            <div className="flex items-center justify-between">
                <span className="font-afacad text-sm">{label}</span>
                <input
                    type="color"
                    aria-label={label}
                    value={draft}
                    disabled={disabled}
                    onChange={(e) => pick(e.target.value, 500)}
                    className="h-7 w-10 cursor-pointer rounded border border-text bg-transparent disabled:opacity-50"
                />
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
                {SWATCHES.map((hex) => (
                    <button
                        key={hex}
                        type="button"
                        aria-label={`Use ${hex}`}
                        disabled={disabled}
                        onClick={() => pick(hex, 0)}
                        style={{ backgroundColor: hex }}
                        className="size-5 rounded-full border border-black/20 disabled:opacity-50"
                    />
                ))}
            </div>
        </div>
    );
}