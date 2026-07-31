import { useRef, useState } from "react";
import type { DatasetImage } from "./ImageEditing";

export interface gallery {
    initialImages: DatasetImage[],
    onDataSubmit: () => void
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
        <div className="flex bg-white p-4 w-full h-[80%] gap-4 overflow-x-scroll">
            {initialImages.map((item) => (
                <div key={item.id} className={`
                            h-full aspect-square cursor-pointer rounded transition-all relative bg-purple-gray
                            ${selectedIds.has(item.id) ? ' border-2 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}
                            `}
                onClick={() => toggleSelection(item.name)}
                >
                    <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                </div>
            ))}
        </div>
        </>
    );
}