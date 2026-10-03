import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import DragNDropBox from "../DragNDrop";
import CheckBox from "../CheckBox";
import type { DatasetImage } from "./ImageEditing";

interface gallery {
    datasetImages: DatasetImage[];
    onDataSubmit: (file:File[]) => void;
    selectedIds: Set<string>;
    setSelectedIds: Dispatch<SetStateAction<Set<string>>>;
    isAddImageValid: boolean;
    onDeleteImages: (ids: string[]) => void;
}

export default function ImportedGallery ({datasetImages, onDataSubmit, selectedIds, setSelectedIds, isAddImageValid, onDeleteImages}: gallery) {

    const toggleImageSelection = (id:string) => {
        if (isAddImageValid === false) return;

        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return newSet
        })
    }

    // Drag and Drop Functions
    const handleFilesSelected = (files: File[]) => {
        onDataSubmit(files);
    }

    const handleSelectAll = () => {
        if (selectedIds.size === datasetImages.length) {
            setSelectedIds(new Set());
        } else {
            const allIds = datasetImages.map(img => img.id)
            setSelectedIds(new Set(allIds));
        }
    }

    const handleDeleteAll = () => {
        const allIds = datasetImages.map(img => img.id);
        onDeleteImages(allIds);
    }

    const handleDeleteSelected = () => {
        if (selectedIds.size > 0) {
            onDeleteImages(Array.from(selectedIds));
        }
    }

    const handleDeleteIndividual = (id: string, e: MouseEvent) => {
        e.stopPropagation();
        onDeleteImages([id]);
    }

    // useEffect(() => {
    //     console.log("In Imported Gallery: ", datasetImages);
    // }, [datasetImages])

    return (
        <>
        <div className={`flex gap-4 bg-light-white border-b h-[16%] p-2 pt-[1%] cursor-grab active:cursor-grabbing text-dark-black text-xs font-mono text-left items-center ${isAddImageValid ? "" : "pointer-events-none"}`}>
            <p>Selected Images</p>
            <p className="text-purple-gray">{selectedIds.size} /{datasetImages.length}</p>
            <p className="text-purple-gray hover:text-black" onClick={handleSelectAll}>
                {selectedIds.size === datasetImages.length && datasetImages.length > 0 ? "Deselect All" : "Select All"}
            </p>
            
            <div className="ml-auto"></div>

            <div className="ml-auto flex gap-2">
                {selectedIds.size > 0 && (
                    <button 
                        type="button" 
                        className="bg-red-400 hover:bg-red-500 text-white px-3 py-1 rounded-lg transition-colors" 
                        onClick={handleDeleteSelected}
                    >
                        Delete Selected
                    </button>
                )}
                <button 
                    type="button" 
                    className={`bg-red-300 hover:bg-red-500 text-white px-3 py-1 rounded-lg transition-colors ${isAddImageValid && datasetImages.length > 0 ? "" : "opacity-50 pointer-events-none"}`} 
                    onClick={handleDeleteAll}
                >
                    Delete All
                </button>
            </div>
        </div>
        <div className="flex w-full h-[84%] bg-white">
            <div className={`flex flex-col p-4 w-full h-full overflow-y-scroll scrollbar-minimal ${isAddImageValid ? "" : "opacity-50 pointer-events-none"}`}>
                {datasetImages.map((item) => (
                    <div key={`${item.file.name}-${item.file.lastModified}`} className={`
                                w-full h-12 cursor-pointer rounded transition-all flex justify-between items-center
                                ${selectedIds.has(`${item.file.name}-${item.file.lastModified}`) ? 'bg-light-blue' : 'bg-light-white'}
                                `}
                    onClick={() => toggleImageSelection(`${item.file.name}-${item.file.lastModified}`)}
                    >
                        <div className="w-8 ml-2">
                            <CheckBox isSelected={selectedIds.has(`${item.file.name}-${item.file.lastModified}`)} />
                        </div>
                        {item.file.type.startsWith("image/") ? (
                            <img
                            src={item.url}
                            alt="preview"
                            className="h-full p-1 aspect-square object-contain"
                            />
                        ) : (
                            <div className="w-8 h-8 rounded bg-gray-200 text-gray-500 font-bold flex items-center justify-center text-xxs uppercase shrink-0">
                            Doc
                            </div>
                        )}
                        <div className="pl-4 pr-4 w-full">
                            <p className="text-left truncate text-xs font-dm text-black">{item.file.name}</p>
                            <p className="text-left truncate text-xs font-barlow text-purple-gray">({(item.file.size / 1024).toFixed(1)} KB)</p>
                        </div>

                        {selectedIds.has(`${item.file.name}-${item.file.lastModified}`) && (
                            <div className="pr-2 h-4">
                                <button type="button" className="px-2 py-1 text-xs bg-red-500 text-white" onClick={(e) => handleDeleteIndividual(item.id, e)}>Remove</button>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {isAddImageValid && (
                <div className="w-[30%] bg-light-white pt-[0.5%] pl-1 pr-1 pb-1">
                        <DragNDropBox 
                            importedImages={datasetImages.map(img => img.file)}
                            onFilesSelected={handleFilesSelected} 
                            maxSizeMB={5} 
                            allowedTypes={["image/jpeg", "image/png", "image/jpg"]} 
                        />
                </div>
            )}
        </div>
        </>
    );
}