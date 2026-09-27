import { useState } from "react";
import type { DatasetImage } from "./ImageEditing";
import DragNDropBox from "../DragNDrop";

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

    // Drag and Drop Functions
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

    const handleFilesSelected = (files: File[]) => {
        console.log("Files received in test: ", files);
        setSelectedFiles(files);
    }

    const handleUploadSubmit = () => {
        if (selectedFiles.length === 0) {
            alert(`Please select files first`);
        };
        alert(`Ready to upload ${selectedFiles.length} files to the server!`);
    }    

    return (
        <>
        <div className="flex gap-4 bg-light-white border-b h-[16%] p-4 pt-[1%] cursor-grab active:cursor-grabbing text-dark-black text-xs font-mono text-left">
            <p>Selected Images</p>
            <p className="text-purple-gray">{selectedIds.size} /{initialImages.length}</p>
            <p className="text-purple-gray hover:text-black">All</p>
        </div>
        <div className="flex w-full h-[84%]">
            <div className="flex flex-col bg-white p-4 w-[70%] h-full overflow-y-scroll scrollbar-minimal">
                {initialImages.map((item) => (
                    <div key={item.id} className={`
                                w-full h-[18%] cursor-pointer rounded transition-all flex justify-between items-center
                                ${selectedIds.has(item.id) ? 'bg-light-blue' : 'bg-light-white'}
                                `}
                    onClick={() => toggleSelection(item.id)}
                    >
                        <img src={item.url} alt={item.name} className="h-full p-1 aspect-square object-contain" />
                        <div className="pl-4 w-full">

                            <p className="text-left truncate text-xs font-dm text-black">{item.name}</p>
                            <p className="text-left truncate text-xs font-barlow text-purple-gray">{item.name}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="w-[30%] bg-light-white pt-[0.5%] pl-1 pr-1 pb-1">
                <DragNDropBox 
                    onFilesSelected={handleFilesSelected} 
                    maxSizeMB={5} 
                    allowedTypes={["image/jpeg", "image/png", "image/jpg"]} 
                />
            </div>
        </div>
        </>
    );
}