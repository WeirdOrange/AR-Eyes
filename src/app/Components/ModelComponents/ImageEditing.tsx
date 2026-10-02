import { useMemo, useState } from "react";
import { CiEdit } from "react-icons/ci";
import Slider from "../Slider";
import EditorSlider from "./ImageEditingSlider";

export interface ODMEdits {
  objectMasking: boolean;
  clahe: boolean;
  normalize: boolean;
  whiteBalance: number;
  temperature: number;
  tint: number;
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  noise: number;
  sharpenAmount: number;
  clarity: number;
  vibrance: number;
  saturation: number;
}

export interface DatasetImage {
    id: string;
    name?: string;
    url: string;
    edits: ODMEdits;
}

interface imageEditingProps {
    elementHeight: number;
    isEditOpen: boolean
    toggleEditDrawer: () => void;
}

const DEFAULT_EDITS: ODMEdits = {
    objectMasking: false,
    clahe: false,
    normalize: false,
    whiteBalance: 0, temperature: 0, tint: 0,
    exposure: 0, contrast: 0, highlights: 0,
    shadows: 0, whites: 0, blacks: 0, noise: 0,
    sharpenAmount: 0, clarity: 0, vibrance: 0, saturation: 0
};

const SLIDER_GROUPS = [
    {
    id: 'color',
    sliders: [
      { key: 'whiteBalance', title: 'White Balance' },
      { key: 'temperature', title: 'Temperature' },
      { key: 'tint', title: 'Tint' }
    ]
  },
  {
    id: 'light',
    sliders: [
      { key: 'exposure', title: 'Exposure' },
      { key: 'contrast', title: 'Contrast' },
      { key: 'highlights', title: 'Highlights' },
      { key: 'shadows', title: 'Shadows' },
      { key: 'whites', title: 'Whites' },
      { key: 'blacks', title: 'Blacks' },
      { key: 'noise', title: 'Noise' },
      { key: 'sharpenAmount', title: 'Sharpen' }
    ]
  },
  {
    id: 'presence',
    sliders: [
      { key: 'clarity', title: 'Clarity' },
      { key: 'vibrance', title: 'Vibrance' },
      { key: 'saturation', title: 'Saturation' }
    ]
  }
] as const;

export default function ImageEditing({elementHeight, isEditOpen, toggleEditDrawer}:imageEditingProps) {
    // Edits Functions
    const [images, setImages] = useState<File[]>()
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Derive current settings or fallback to default
    const activeEdits = useMemo(() => {
        if (selectedIds.size === 0) return DEFAULT_EDITS;

        const firstSelectedId = Array.from(selectedIds)[0];
        const activeImage = images?.find(img => img.id === firstSelectedId);
        
        return activeImage?.edits || DEFAULT_EDITS;

    }, [images, selectedIds]);

    const toggleSelection = (id:string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return newSet
        })
    }

    const applyBatchEdit = <K extends keyof ODMEdits>(key:K, value:ODMEdits[K]) => {
        if (selectedIds.size === 0) return;

        setImages(prev => prev.map(img => selectedIds.has(img.id) ? 
            {...img, edits: {...img.edits,[key]:value}}:
            img
        ));
    };

    const toggleBooleanEdit = (key: keyof ODMEdits) => {
        applyBatchEdit(key, !activeEdits[key]);
    }

    const resetToDefault = () => {
        setImages(prev => prev.map(img => selectedIds.has(img.id) ?
            {...img, edits: DEFAULT_EDITS}:
            img
        ));
    }

    const processDataset = async () => {
        const imagesToProcess = images.filter(img => 
            JSON.stringify(img.edits) !== JSON.stringify(DEFAULT_EDITS)
        );
        // TODO: Send to NodeODM

        // TODO: CREATE API FUNCTION
        // await fetch('api/')
    };

    // Slider stuffs (total 13 values)
    const [value, setElementValue] = useState(0);
    const setValue = (newValue:number) => {
        setElementValue(newValue);
    }

    return (
        <>
        <button onClick={toggleEditDrawer}
            className="fixed top-0 bottom-0 -left-23 bg-blue-lavender text-light-white hover:bg-mooder-blue hover:left-0 transition-colors"
            style={{height: elementHeight}}
        >
            <div className="flex items-center pl-2 pr-1">
                Edit Images   
                <CiEdit className="w-8 h-8"/>
            </div>
        </button>

        <div className={`fixed top-0 left-0 w-[23vw] bg-trendy-blue transition-transform transform"
            ${isEditOpen ? "translate-x-0" :  "translate-x-[-110%]"}`}
            style={{height: elementHeight}}
            >
            <button onClick={toggleEditDrawer}
                className="fixed left-[23vw] h-full bg-mooder-blue hover:bg-anastasia transition-colors"
            >
                <CiEdit className="w-8 h-8 -scale-x-100 text-titan-white"/>
            </button>

            <div className="w-[90%] h-full pt-4 pl-6 pb-4 flex flex-col space-y-4">
                <div className="overflow-y-auto no-scrollbar mt-[9%]">
                    <div className="flex justify-between">
                        <h2 className="text-sm font-bold font-dm text-light-white text-left">Image Editor</h2>
                        <button className="text-light-gray bg-text text-xs font-barlow w-[40%] text-center rounded-md hover:bg-dark-gray hover:text-light-white"
                        onClick={resetToDefault}
                        disabled={selectedIds.size === 0}
                        >
                            Reset to default
                        </button>
                    </div>
                
                    <div className="flex flex-col gap-4 mt-4">

                        <div className="flex gap-2 space-x-3">
                            <button type="button" className="bg-blue-periwinkle text-xs w-full py-2 rounded-xl text-dark-black"
                            onClick={() => toggleBooleanEdit('objectMasking')}
                            >
                                Object Masking
                            </button>
                            <button type="button" className="bg-blue-periwinkle text-xs w-full py-2 rounded-xl text-dark-black"
                            onClick={() => toggleBooleanEdit('clahe')}
                            >
                                CLAHE (Local Contrast)
                            </button>
                            <button type="button" className="bg-blue-periwinkle text-xs w-full py-2 rounded-xl text-dark-black"
                            onClick={() => toggleBooleanEdit('normalize')}
                            >
                                Normalize Exposure Histogram
                            </button>
                        </div>

                        {SLIDER_GROUPS.map((group) => (
                            <div key={group.id} className="flex flex-col gap-2 mt-2 pb-6 border-b-2 border-text/20">
                            {group.sliders.map(({ key, title }) => (
                                <EditorSlider 
                                key={key}
                                title={title} 
                                value={activeEdits[key as keyof ODMEdits] as number} 
                                setValue={(val) => applyBatchEdit(key as keyof ODMEdits, val)} 
                                />
                            ))}
                            </div>
                        ))}

                    </div>
                </div>

                <button 
                    onClick={processDataset}
                    className="bg-blue hover:bg-blue-500 text-white font-bold py-3 px-4 rounded transition-colors items-end mt-auto"
                >
                    Process Dataset
                </button>
            </div>
        </div>
        </>
    )
}