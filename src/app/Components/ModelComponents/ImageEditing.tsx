import { type Dispatch, type SetStateAction } from "react";
import { CiEdit } from "react-icons/ci";
import EditorSlider from "./ImageEditingSlider";

export interface ODMEdits {
  clahe: boolean;
  normalize: boolean;
  saturation: number;
  exposure: number;
  contrast: number;
  sharpenAmount: number;
}

export interface DatasetImage {
    id: string;
    file: File;
    url: string;
    edits: ODMEdits;
}

export const DEFAULT_EDITS: ODMEdits = {
    clahe: false,
    normalize: false,
    saturation: 0,
    exposure: 0,
    contrast: 0,
    sharpenAmount: 0
};

const SLIDER_GROUPS = [
    { id: 'color', sliders: [{ key: 'saturation', title: 'Saturation' }] },
    {
        id: 'light',
        sliders: [
            { key: 'exposure', title: 'Exposure' },
            { key: 'contrast', title: 'Contrast' },
            { key: 'sharpenAmount', title: 'Sharpen' },
        ],
    },
] as const;

interface ImageEditControlsProps {
    selectedIds: Set<string>;
    activeImage?: DatasetImage;
    setDatasetImages: Dispatch<SetStateAction<DatasetImage[]>>;
}

export function ImageEditControls({ selectedIds, activeImage, setDatasetImages }: ImageEditControlsProps) {
    const hasSelection = selectedIds.size > 0;
    // Show the first selected photo's values; edits are applied to every selected photo.
    const activeEdits = hasSelection ? activeImage?.edits ?? DEFAULT_EDITS : DEFAULT_EDITS;

    const applyBatchEdit = <K extends keyof ODMEdits>(key: K, value: ODMEdits[K]) => {
        if (!hasSelection) return;
        setDatasetImages((prev) => prev.map((img) =>
            selectedIds.has(img.id) ? { ...img, edits: { ...img.edits, [key]: value } } : img
        ));
    };

    const resetToDefault = () => {
        setDatasetImages((prev) => prev.map((img) =>
            selectedIds.has(img.id) ? { ...img, edits: { ...DEFAULT_EDITS } } : img
        ));
    };

    return (
        <div className="flex flex-col gap-4 text-left">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold font-dm text-light-white">Image Editor</h2>
                <button
                    type="button"
                    onClick={resetToDefault}
                    disabled={!hasSelection}
                    className="h-8 rounded-md bg-text px-3 text-xs font-barlow text-light-gray hover:bg-dark-gray hover:text-light-white disabled:opacity-40 disabled:pointer-events-none"
                >
                    Reset to default
                </button>
            </div>

            {!hasSelection && (
                <p className="text-xs font-barlow text-light-white/70">
                    Select photos in the gallery to edit them. Changes apply to every selected photo.
                </p>
            )}

            <div className={`flex flex-col gap-4 ${hasSelection ? "" : "pointer-events-none opacity-50"}`}>
                {/* These used to be uncontrolled tabs, so they didn't change when you picked a different photo */}
                <div className="flex flex-col gap-3">
                    <Toggle label="CLAHE (Local Contrast)" checked={activeEdits.clahe} onChange={(v) => applyBatchEdit("clahe", v)} />
                    <Toggle label="Normalize Exposure Histogram" checked={activeEdits.normalize} onChange={(v) => applyBatchEdit("normalize", v)} />
                </div>

                {SLIDER_GROUPS.map((group) => (
                    <div key={group.id} className="flex flex-col gap-2 border-b-2 border-text/80 pb-6">
                        {group.sliders.map(({ key, title }) => (
                            <EditorSlider
                                key={key}
                                title={title}
                                value={activeEdits[key] as number}
                                setValue={(val) => applyBatchEdit(key, val)}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-barlow text-left">{label}</span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label}
                onClick={() => onChange(!checked)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-blue-lavender" : "bg-purple-gray/50"}`}
            >
                <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
            </button>
        </div>
    );
}

interface ImageEditingProps {
    elementHeight: number;
    isEditOpen: boolean;
    selectedIds: Set<string>;
    datasetImages: DatasetImage[];
    activeImage?: DatasetImage;
    toggleEditDrawer: () => void;
    setDatasetImages: Dispatch<SetStateAction<DatasetImage[]>>;
}

export default function ImageEditing({ elementHeight, isEditOpen, activeImage, toggleEditDrawer, selectedIds, setDatasetImages }: ImageEditingProps) {
    return (
        <>
            <button
                data-tour="img-tools"
                type="button"
                onClick={toggleEditDrawer}
                className="fixed top-0 bottom-0 -left-23 bg-blue-lavender text-light-white hover:bg-mooder-blue hover:left-0 transition-colors"
                style={{ height: elementHeight }}
            >
                <div className="flex items-center pl-2 pr-1">
                    Edit Images
                    <CiEdit className="w-8 h-8" />
                </div>
            </button>

            <div
                className={`fixed top-0 left-0 w-[23vw] bg-trendy-blue text-light-white transition-transform ${isEditOpen ? "translate-x-0" : "translate-x-[-110%]"}`}
                style={{ height: elementHeight }}
            >
                <button
                    type="button"
                    onClick={toggleEditDrawer}
                    aria-label="Close image editor"
                    className="fixed left-[23vw] h-full bg-mooder-blue hover:bg-anastasia transition-colors"
                >
                    <CiEdit className="w-8 h-8 -scale-x-100 text-titan-white" />
                </button>

                <div className="w-[95%] h-full pt-4 pl-6 pb-4 flex flex-col space-y-4">
                    <div className="overflow-y-auto no-scrollbar mt-[9%]">
                        <ImageEditControls selectedIds={selectedIds} activeImage={activeImage} setDatasetImages={setDatasetImages} />
                    </div>
                </div>
            </div>
        </>
    );
}