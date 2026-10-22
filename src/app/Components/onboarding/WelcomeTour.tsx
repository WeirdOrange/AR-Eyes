import { useEffect, useRef, useState } from "react";
import { FiAlertTriangle, FiCheck, FiInfo } from "react-icons/fi";
import { TOUR_FINISH_LABEL, TOUR_STEPS, badgeFor } from "./tourContent";
import { useDialogA11y } from "./useDialogA11y";
 
interface WelcomeTourProps {
    open: boolean;
    onFinish: (reason: "completed" | "skipped") => void;
}
 
const Badge = ({ label }: { label: string }) => (
    <span className="ml-1.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[0.65rem] font-semibold text-amber-900">
        {label}
    </span>
);

export default function WelcomeTour({ open, onFinish }: WelcomeTourProps) {
    const [index, setIndex] = useState(0);
    const dialogRef = useRef<HTMLDivElement>(null);
    const { trapTab } = useDialogA11y(open, dialogRef);
 
    const total = TOUR_STEPS.length;
    const last = index === total - 1;
 
    // Replaying the tour starts from the first card
    useEffect(() => {
        if (open) setIndex(0);
    }, [open]);
 
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, total - 1));
            else if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
            else if (e.key === "Escape") onFinish("skipped");
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onFinish, total]);
 
    if (!open) return null;
 
    const step = TOUR_STEPS[index];
    const Icon = step.icon;
    const titleBadge = badgeFor(step.flag);
 
    return (
        <div className="fixed inset-0 z-130 flex items-end justify-center bg-black/55 sm:items-center sm:p-4">
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="tour-title"
                tabIndex={-1}
                onKeyDown={trapTab}
                className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-light-white p-6 font-dm text-dark-gray shadow-2xl outline-none sm:max-w-md sm:rounded-2xl"
            >
                <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Quick tour · {index + 1} of {total}
                    </p>
                    <button type="button" onClick={() => onFinish("skipped")} className="text-xs underline">
                        Skip tour
                    </button>
                </div>
 
                {/* aria-live: a screen reader hears the new card when it changes */}
                <div aria-live="polite" className="mt-4">
                    <span className="grid size-12 place-content-center rounded-xl bg-dark-gray text-light-white">
                        <Icon className="size-6" aria-hidden />
                    </span>
 
                    <h2 id="tour-title" className="mt-3 text-lg font-bold leading-tight">
                        {step.title}
                        {titleBadge && <Badge label={titleBadge} />}
                    </h2>
                    <p className="mt-1 text-sm opacity-80">{step.tagline}</p>
 
                    <ul className="mt-4 space-y-2 text-sm">
                        {step.bullets.map((bullet) => {
                            const badge = badgeFor(bullet.flag);
                            return (
                                <li key={bullet.text} className="flex gap-2">
                                    <FiCheck className="mt-0.5 size-4 shrink-0 text-green-700" aria-hidden />
                                    <span>
                                        {bullet.text}
                                        {badge && <Badge label={badge} />}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
 
                    {step.notes?.map((note) => (
                        <div
                            key={note.text}
                            role="note"
                            className={`mt-4 flex gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                                note.tone === "warning"
                                    ? "border-amber-300 bg-amber-50 text-amber-950"
                                    : "border-gray-200 bg-white text-slate-700"
                            }`}
                        >
                            {note.tone === "warning"
                                ? <FiAlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden />
                                : <FiInfo className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden />}
                            <span>{note.text}</span>
                        </div>
                    ))}
                </div>
 
                {/* Progress dots double as shortcuts to a card */}
                <nav aria-label="Tour steps" className="mt-5 flex justify-center gap-1.5">
                    {TOUR_STEPS.map((s, i) => (
                        <button
                            key={s.id}
                            type="button"
                            onClick={() => setIndex(i)}
                            aria-label={`Go to ${s.title}`}
                            aria-current={i === index ? "step" : undefined}
                            className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-dark-gray" : "w-2 bg-gray-300 hover:bg-gray-400"}`}
                        />
                    ))}
                </nav>
 
                <div className="mt-5 flex items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => setIndex((i) => Math.max(i - 1, 0))}
                        disabled={index === 0}
                        className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 disabled:invisible"
                    >
                        Back
                    </button>
                    <button
                        type="button"
                        onClick={() => (last ? onFinish("completed") : setIndex((i) => i + 1))}
                        className="rounded-md bg-dark-gray px-5 py-2 text-sm font-bold text-light-white"
                    >
                        {last ? TOUR_FINISH_LABEL : "Next"}
                    </button>
                </div>
            </div>
        </div>
    );
}