import type { ReactNode } from "react";
import { FiX } from "react-icons/fi";

interface PanelSheetProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
}

/** Bottom sheet on phones, floating side panel from the `md` breakpoint up. */
export default function PanelSheet({ title, onClose, children, footer }: PanelSheetProps) {
    return (
        <section
            role="dialog"
            aria-label={title}
            className="absolute z-40 flex flex-col bg-light-white text-dark-black shadow-2xl border border-indigo-300/60
                       inset-x-0 bottom-0 max-h-[72vh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]
                       md:inset-x-auto md:bottom-4 md:right-4 md:top-4 md:max-h-none md:w-80 md:rounded-xl md:pb-0"
        >
            <div className="md:hidden mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-purple-gray/40" aria-hidden />

            <header className="flex shrink-0 items-center justify-between px-4 pt-3 pb-2">
                <h2 className="font-dm text-sm font-bold">{title}</h2>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={`Close ${title}`}
                    className="grid h-9 w-9 place-content-center rounded-md text-purple-gray hover:bg-light-blue"
                >
                    <FiX />
                </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 scrollbar-minimal">{children}</div>

            {footer && <footer className="shrink-0 border-t border-indigo-300/60 p-3">{footer}</footer>}
        </section>
    );
}