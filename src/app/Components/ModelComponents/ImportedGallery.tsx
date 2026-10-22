import type { Dispatch, MouseEvent as ReactMouseEvent, SetStateAction } from "react";
import { FiCamera, FiX } from "react-icons/fi";
import DragNDropBox from "../DragNDrop";
import CheckBox from "../CheckBox";
import type { DatasetImage } from "./ImageEditing";

interface GalleryProps {
    datasetImages: DatasetImage[];
    onDataSubmit: (file: File[]) => void;
    selectedIds: Set<string>;
    setSelectedIds: Dispatch<SetStateAction<Set<string>>>;
    isAddImageValid: boolean;
    onDeleteImages: (ids: string[]) => void;
    isDesktop: boolean;
    onOpenCamera?: () => void;
}

const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`);

export default function ImportedGallery({
    datasetImages, onDataSubmit, selectedIds, setSelectedIds, isAddImageValid, onDeleteImages, isDesktop, onOpenCamera,
}: GalleryProps) {
    const total = datasetImages.length;
    const allSelected = total > 0 && selectedIds.size === total;

    const toggleImageSelection = (id: string) => {
        if (!isAddImageValid) return;
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleSelectAll = () => setSelectedIds(allSelected ? new Set() : new Set(datasetImages.map((img) => img.id)));
    const handleDeleteAll = () => onDeleteImages(datasetImages.map((img) => img.id));
    const handleDeleteSelected = () => selectedIds.size > 0 && onDeleteImages(Array.from(selectedIds));

    const handleDeleteIndividual = (id: string, e: ReactMouseEvent) => {
        e.stopPropagation();
        onDeleteImages([id]);
    };

    const canAct = isAddImageValid;

    return (
        <div className="flex h-full min-h-0 w-full flex-col bg-white">
            {/* Toolbar */}
            <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b bg-light-white px-3 py-2 text-xs font-mono text-dark-black">
                <span>Selected</span>
                <span className="tabular-nums text-purple-gray">{selectedIds.size}/{total}</span>
                <button
                    type="button"
                    onClick={handleSelectAll}
                    disabled={!canAct || total === 0}
                    className="min-h-8 text-purple-gray hover:text-black disabled:opacity-40 disabled:pointer-events-none"
                >
                    {allSelected ? "Deselect all" : "Select all"}
                </button>

                <div className="ml-auto flex flex-wrap gap-2">
                    {selectedIds.size > 0 && (
                        <button
                            type="button"
                            onClick={handleDeleteSelected}
                            disabled={!canAct}
                            className="min-h-8 rounded-lg bg-red-400 px-3 py-1 text-white transition-colors hover:bg-red-500 disabled:opacity-50 disabled:pointer-events-none"
                        >
                            Delete selected
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleDeleteAll}
                        disabled={!canAct || total === 0}
                        className="min-h-8 rounded-lg bg-red-300 px-3 py-1 text-white transition-colors hover:bg-red-500 disabled:opacity-50 disabled:pointer-events-none"
                    >
                        Delete all
                    </button>
                </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                {isAddImageValid && (
                    <aside className="flex shrink-0 flex-col gap-2 border-b bg-light-white p-2 md:order-2 md:w-[30%] md:border-b-0 md:border-l">
                        {onOpenCamera && (
                            <button
                                type="button"
                                onClick={onOpenCamera}
                                className="flex h-11 items-center justify-center gap-2 rounded-md bg-blue-lavender text-xs font-dm font-bold text-light-white hover:bg-mooder-blue"
                            >
                                <FiCamera /> Take photos
                            </button>
                        )}
                        <div className="h-28 md:h-full md:min-h-0 md:flex-1">
                            <DragNDropBox
                                onFilesSelected={onDataSubmit}
                                maxSizeMB={5}
                                isDesktop={isDesktop}
                                allowedTypes={["image/jpeg", "image/png", "image/jpg"]}
                            />
                        </div>
                    </aside>
                )}

                <div className={`min-h-0 flex-1 overflow-y-auto p-3 scrollbar-minimal ${canAct ? "" : "pointer-events-none opacity-50"}`}>
                    {total === 0 ? (
                        <div className="grid h-full min-h-32 place-content-center px-4 text-center text-xs font-barlow text-purple-gray">
                            <p>No photos yet.</p>
                            <p>Add some from your files{onOpenCamera ? " or take them with the camera" : ""}.</p>
                        </div>
                    ) : (
                        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
                            {datasetImages.map((item) => {
                                const selected = selectedIds.has(item.id);
                                return (
                                    <li key={item.id} className="group relative min-w-0">
                                        <button
                                            type="button"
                                            aria-pressed={selected}
                                            aria-label={`${selected ? "Deselect" : "Select"} ${item.file.name}`}
                                            onClick={() => toggleImageSelection(item.id)}
                                            className={`relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-light-white transition-all focus-visible:outline-2 focus-visible:outline-blue-lavender ${
                                                selected ? "border-blue-lavender ring-2 ring-blue-lavender/30" : "border-transparent hover:border-indigo-200"
                                            }`}
                                        >
                                            <img
                                                src={item.url}
                                                alt=""
                                                loading="lazy"
                                                decoding="async"
                                                draggable={false}
                                                className="h-full w-full object-cover"
                                            />
                                            <span className="pointer-events-none absolute left-1.5 top-1.5">
                                                <CheckBox isSelected={selected} />
                                            </span>
                                        </button>

                                        {/* Visible on touch once selected; on desktop it also appears on hover */}
                                        <button
                                            type="button"
                                            aria-label={`Remove ${item.file.name}`}
                                            onClick={(e) => handleDeleteIndividual(item.id, e)}
                                            className={`absolute right-1.5 top-1.5 grid h-7 w-7 place-content-center rounded-full bg-red-500 text-white shadow transition-opacity hover:bg-red-600 focus-visible:opacity-100 ${
                                                selected ? "opacity-100" : "opacity-0 md:group-hover:opacity-100"
                                            }`}
                                        >
                                            <FiX />
                                        </button>

                                        <p className="mt-1 truncate text-left text-[11px] font-dm text-black">{item.file.name}</p>
                                        <p className="truncate text-left text-[10px] font-barlow text-purple-gray">{formatSize(item.file.size)}</p>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}