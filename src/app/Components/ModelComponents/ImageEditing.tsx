import { useState } from "react";
import { CiEdit } from "react-icons/ci";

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
    initialImages: DatasetImage[];
    elementHeight: number;
}

export default function ImageEditing({initialImages, elementHeight}:imageEditingProps) {
    // Drawer Functions
    const [isEditOpen, setIsEditOpen] = useState(true);
    const toggleEditDrawer = () => {
        setIsEditOpen(!isEditOpen);
    };

    // Edits Functions
    const [images, setImages] = useState<DatasetImage[]>(initialImages)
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
                <div className="overflow-y-auto no-scrollbar">
                    <h2 className="text-sm font-bold text-light-white">Image Editor</h2>
                
                    <div className="flex flex-col gap-4 mt-4">
                        <div>
                            {/* <div className="histogram-block w-full h-24 bg-dark-gray">
                                Histogram
                            </div> */}
                            <button className="text-light-white text-sm font-barlow w-full text-right pr-2 hover:bg-blue-periwinkle hover:text-light-white">Reset to default</button>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="flex items-center justify-between gap-3 cursor-pointer">
                                <span className="text-xs font-medium font-barlow text-left text-light-white">CLAHE (Local Contrast)</span>
                                <input 
                                type="checkbox" 
                                className="w-4 h-4 accent-blue-500"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('clahe', e.target.checked)}
                                />
                            </label>

                            <label className="flex items-center justify-between gap-3 cursor-pointer">
                                <span className="text-xs font-medium font-barlow text-left text-light-white">Normalize Exposure Histogram</span>
                                <input 
                                type="checkbox" 
                                className="w-4 h-4 accent-blue-500"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('normalize', e.target.checked)}
                                />
                            </label>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                White Balance:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Temperature:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Tint:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Exposure:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Contrast:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Highlights:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Shadows:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Whites:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Blacks:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Noise:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Sharpen:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Clarity:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Vibrance:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="w-[40%] text-xs font-medium font-barlow text-left text-light-white">
                                Saturation:
                                </label>
                                <input 
                                type="range" 
                                min="0" max="5" step="0.5"
                                disabled={selectedIds.size === 0}
                                onChange={(e) => applyBatchEdit('sharpenAmount', Number(e.target.value))}
                                className="w-full accent-blue-500 "
                                />
                            </div>
                        </div>
                    </div>
                    
                    {/* Image List */}
                    <div className="flex-col mt-8 overflow-y-auto gap-2">
                        {images.map(img => (
                        <div 
                            key={img.id}
                            onClick={() => toggleSelection(img.id)}
                            className={`
                            cursor-pointer rounded transition-all relative w-full text-light-white font-barlow font-xs text-left
                            ${selectedIds.has(img.id) ? ' border-2 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}
                            `}
                        >
                            {img.name}
                            {/* CSS Filter Approximation for Preview */}
                            {/* <img 
                            src={img.url} 
                            alt="Dataset frame"
                            className="w-full h-40 object-cover"
                            style={{
                                filter: `
                                ${img.edits.normalize ? 'contrast(120%)' : ''} 
                                ${img.edits.clahe ? 'saturate(110%) contrast(110%)' : ''}
                                `.trim()
                            }}
                            /> */}
                            {img.edits.sharpenAmount > 0 && (
                            <div className="absolute bottom-2 right-2 bg-black/70 text-xs px-2 py-1 rounded">
                                Sharpened
                            </div>
                            )}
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