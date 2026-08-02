import { useState } from "react";
import type { DatasetImage } from "./ImageEditing";

interface gallery {
    initialImages: DatasetImage[],
    onDataSubmit: (id:number) => void
}

export default function ImportedGallery ({initialImages,onDataSubmit}:gallery,) {    
    const [selectedIds, setSelectedIds] = useState(new Set());

    const toggleSelection = (id:string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            onDataSubmit(id);
            return newSet
        })
    }

    return (
        <>
        <div className="window-drag-handle bg-neutral-200 p-2 cursor-grab active:cursor-grabbing text-neutral-700 text-xs font-bold">
            Selected Images
        </div>
        <div className="flex flex-col bg-white p-4 w-full h-full gap-4 overflow-y-scroll">
            {initialImages.map((item) => (
                <div key={item.id} className={`
                            w-full h-[40%] cursor-pointer rounded transition-all flex bg-purple-gray justify-between items-center p-1
                            ${selectedIds.has(item.id) ? ' border-2 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}
                            `}
                onClick={() => toggleSelection(item.name)}
                >
                    <img src={item.url} alt={item.name} className="w-[12%] aspect-square object-cover" />
                    <p className="w-full text-right truncate text-sm font-barlow text-black">{item.name}</p>
                </div>
            ))}
        </div>
        </>
    );
}