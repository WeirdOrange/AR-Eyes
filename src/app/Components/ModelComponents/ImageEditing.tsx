import { useState } from "react";
import { CiEdit } from "react-icons/ci";
import Slider from "../Slider";
import EditorSlider from "./ImageEditingSlider";

export interface ODMEdits {
  normalize: boolean;
  clahe: boolean;
  sharpenAmount: number; 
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

export default function ImageEditing({elementHeight, isEditOpen, toggleEditDrawer}:imageEditingProps) {

    // Edits Functions
    const [images, setImages] = useState<File[]>()
    const [selectedIds, setSelectedIds] = useState(new Set());

    const toggleSelection = (id:string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return newSet
        })
    }

    const applyBatchEdit = <K extends keyof ODMEdits>(key:K, value:ODMEdits[K]) => {
        setImages(prev => prev.map(img => selectedIds.has(img.id) ? 
            {...img, edits: {...img.edits,[key]:value}}:
            img
        ));
    };

    const processDataset = async () => {
        const imagesToProcess = images.filter(img => 
            img.edits.normalize || img.edits.clahe || img.edits.sharpenAmount > 0
        );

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
                        <button className="text-light-gray bg-text text-xs font-barlow w-[40%] text-center rounded-md hover:bg-dark-gray hover:text-light-white">Reset to default</button>
                    </div>
                
                    <div className="flex flex-col gap-4 mt-4">

                        <div className="flex gap-2 space-x-3">
                            <button type="button" className="bg-blue-periwinkle text-xs w-full py-2 rounded-xl text-dark-black">
                                Object Masking
                            </button>
                            <button type="button" className="bg-blue-periwinkle text-xs w-full py-2 rounded-xl text-dark-black">
                                CLACHE (Local Contrast)
                            </button>
                            <button type="button" className="bg-blue-periwinkle text-xs w-full py-2 rounded-xl text-dark-black">
                                Normalize Exposure Histogram
                            </button>
                        </div>

                        <div className="flex flex-col gap-2 mt-2 pb-12 border-b-2 border-text">
                            <EditorSlider title={"White Balance"} value={value} setValue={setValue} />
                            <EditorSlider title={"Temperature"} value={value} setValue={setValue} />
                            <EditorSlider title={"Tint"} value={value} setValue={setValue} />
                        </div>

                        <div className="flex flex-col gap-2 pb-12 border-b-2 border-text">
                            <EditorSlider title={"Exposure"} value={value} setValue={setValue} />
                            <EditorSlider title={"Contrast"} value={value} setValue={setValue} />
                            <EditorSlider title={"Highlights"} value={value} setValue={setValue} />
                            <EditorSlider title={"Shadows"} value={value} setValue={setValue} />
                            <EditorSlider title={"Whites"} value={value} setValue={setValue} />
                            <EditorSlider title={"Blacks"} value={value} setValue={setValue} />
                            <EditorSlider title={"Noise"} value={value} setValue={setValue} />
                            <EditorSlider title={"Sharpen"} value={value} setValue={setValue} />
                        </div>

                        <div className="flex flex-col gap-2 pb-12 border-b-2 border-text">
                            <EditorSlider title={"Clarity"} value={value} setValue={setValue} />
                            <EditorSlider title={"Vibrance"} value={value} setValue={setValue} />
                            <EditorSlider title={"Saturation"} value={value} setValue={setValue} />
                        </div>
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