import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { CiEdit } from "react-icons/ci";
import Slider from "../Slider";
import EditorSlider from "./ImageEditingSlider";
import StaggeredDropDown from "../Dropdown";
import TabSelect from "../SelectorTabs";

export interface ODMEdits {
  clahe: boolean;
  normalize: boolean;
  whiteBalance: number;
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

interface imageEditingProps {
    elementHeight: number;
    isEditOpen: boolean;
    selectedIds: Set<string>;
    datasetImages: DatasetImage[];
    activeImage: DatasetImage;
    toggleEditDrawer: () => void;
    setDatasetImages: Dispatch<SetStateAction<DatasetImage[]>>
}

const DEFAULT_EDITS: ODMEdits = {
    clahe: false,
    normalize: false,
    whiteBalance: 0, 
    exposure: 0, 
    contrast: 0, 
    sharpenAmount: 0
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

export default function ImageEditing({elementHeight, isEditOpen, activeImage, toggleEditDrawer, selectedIds, datasetImages, setDatasetImages}:imageEditingProps) {
    // Edits Functions
    // Derive current settings or fallback to default
    const activeEdits = useMemo(() => {
        if (selectedIds.size === 0) return DEFAULT_EDITS;

        // const firstSelectedId = Array.from(selectedIds)[0];
        // const activeImage = datasetImages?.find(img => img.id === firstSelectedId);
        
        return activeImage?.edits || DEFAULT_EDITS;

    }, [datasetImages, selectedIds]);

    const applyBatchEdit = <K extends keyof ODMEdits>(key:K, value:ODMEdits[K]) => {
        if (selectedIds.size === 0) return;

        setDatasetImages(prev => prev.map(img => selectedIds.has(img.id) ? 
            {...img, edits: {...img.edits,[key]:value}}:
            img
        ));
    };

    const toggleBooleanEdit = (key: keyof ODMEdits) => {
        applyBatchEdit(key, !activeEdits[key]);
    }

    const resetToDefault = () => {
        setDatasetImages(prev => prev.map(img => selectedIds.has(img.id) ?
            {...img, edits: DEFAULT_EDITS}:
            img
        ));
    }

    // Slider stuffs (total 13 values)
    const [value, setElementValue] = useState(0);
    const setValue = (newValue:number) => {
        setElementValue(newValue);
    }

    // Handle Top 2 Buttons
    const handleClaheChange = (tabId:number) => {
        if (tabId === 0) {
            toggleBooleanEdit('clahe');
        } else if (tabId === 1) {
            toggleBooleanEdit('clahe');
        }
    };
    const handleExposureChange = (tabId:number) => {
        if (tabId === 0) {
            toggleBooleanEdit('normalize');
        } else if (tabId === 1) {
            toggleBooleanEdit('normalize');
        }
    };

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

            <div className="w-[95%] h-full pt-4 pl-6 pb-4 flex flex-col space-y-4">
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

                        <div className="gap-4 space-y-2">
                            <div className="w-full h-full flex items-center">
                                <p className="text-sm font-barlow w-[90%] text-left pr-2">CLAHE (Local Contrast)</p>
                                
                                <TabSelect 
                                    items={[{id:"disabled", name:'disabled'}, {id:"enabled", name:'enabled'}]}
                                    selectedItem={handleClaheChange} 
                                    bg_primary="bg-trendy-blue" bg_selected="bg-blue-lavender" bg_hover="bg-blue-lavender-hover" 
                                    text_color="text-purple-gray" selected_text_color="text-light-white"/>
                            </div>

                            <div className="w-full h-full flex items-center">
                                <p className="text-sm font-barlow w-[90%] text-left pr-2">Normalize Exposure Histogram</p>
                                
                                <TabSelect 
                                    items={[{id:"disabled", name:'disabled'}, {id:"enabled", name:'enabled'}]} 
                                    selectedItem={handleExposureChange} 
                                    bg_primary="bg-trendy-blue" bg_selected="bg-blue-lavender" bg_hover="bg-blue-lavender-hover" 
                                    text_color="text-purple-gray" selected_text_color="text-light-white"/>
                            </div>
                        </div>

                        {SLIDER_GROUPS.map((group) => (
                            <div key={group.id} className="flex flex-col gap-2 mt-2 pb-6 border-b-2 border-text/80">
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
            </div>
        </div>
        </>
    )
}