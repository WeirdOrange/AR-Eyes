import { startTour, type TourId } from "./Tours.ts";

interface TourButtonProps {
    /** Which tour to replay. */
    tour: TourId;
    label?: string;
    className?: string;
}

/**
 * Replays a tour on demand, even if the person has already finished it.
 * Steps whose elements aren't on the current page are skipped automatically,
 * so <TourButton tour="onboarding" /> shows just the overview cards when used outside the onboarding page.
 */
export default function TourButton({ tour, label = "Replay intro", className = "" }: TourButtonProps) {
    return (
        <button
            type="button"
            onClick={() => startTour(tour, { force: true })}
            className={`inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${className}`}
        >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 fill-current">
                <path d="M6 4.5v11a.5.5 0 0 0 .77.42l8.5-5.5a.5.5 0 0 0 0-.84l-8.5-5.5A.5.5 0 0 0 6 4.5Z" />
            </svg>
            {label}
        </button>
    );
}