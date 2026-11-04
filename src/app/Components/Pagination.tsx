interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
}

function getPageItems(current: number, total: number): (number | '…')[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const items: (number | '…')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    if (start > 2) items.push('…');
    for (let p = start; p <= end; p++) items.push(p);
    if (end < total - 1) items.push('…');

    items.push(total);
    return items;
}

export default function Pagination({ currentPage, totalPages, onPageChange, disabled = false }: PaginationProps) {
    if (totalPages <= 1) return null;

    const baseBtn = "min-w-9 h-9 px-3 font-barlow text-md rounded-lg transition-colors disabled:cursor-not-allowed";
    const idleBtn = "text-dark-gray font-light hover:bg-gray-100 disabled:hover:bg-transparent disabled:opacity-40";
    const activeBtn = "bg-blue-periwinkle text-dark-purple font-bold";

    return (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-1 pt-10">
            <button
                type="button"
                className={`${baseBtn} ${idleBtn}`}
                disabled={disabled || currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
            >
                Previous
            </button>

            {getPageItems(currentPage, totalPages).map((item, i) =>
                item === '…' ? (
                    <span key={`gap-${i}`} className="min-w-9 text-center text-dark-gray" aria-hidden="true">…</span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        aria-current={item === currentPage ? 'page' : undefined}
                        aria-label={`Page ${item}`}
                        disabled={disabled}
                        className={`${baseBtn} ${item === currentPage ? activeBtn : idleBtn}`}
                        onClick={() => item !== currentPage && onPageChange(item)}
                    >
                        {item}
                    </button>
                )
            )}

            <button
                type="button"
                className={`${baseBtn} ${idleBtn}`}
                disabled={disabled || currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}
            >
                Next
            </button>
        </nav>
    );
}