import { useState } from "react";
import type { DatasetImage } from "./ImageEditing";
import DragNDropBox from "../DragNDrop";
import CheckBox from "../CheckBox";

interface gallery {
    onDataSubmit: (file:File[]) => void;
    onImageSelected: (id:string) => void;
}

export default function ImportedGallery ({onDataSubmit, onImageSelected}: gallery) {    
    const [selectedIds, setSelectedIds] = useState(new Set());

    // const toggleSelection = (id:string) => {
    //     setSelectedIds(prev => {
    //         const newSet = new Set(prev);
    //         if (newSet.has(id)) newSet.delete(id);
    //         else newSet.add(id);
    //         onDataSubmit(id);
    //         return newSet
    //     })
    // }

    const toggleImageSelection = (id:string, url:string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            onImageSelected(url);
            return newSet
        })
    }

    // Drag and Drop Functions
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

    const handleFilesSelected = (files: File[]) => {
        console.log("Files received in test: ", files);
        setSelectedFiles(files);
        onDataSubmit(selectedFiles);
    }

    const handleUploadSubmit = () => {
        if (selectedFiles.length === 0) {
            alert(`Please select files first`);
        };
        alert(`Ready to upload ${selectedFiles.length} files to the server!`);
    }

    // const handleRemoveItem = (id: number) => {
    //     initialImages.splice(id, 1)
    // }
    const handleRemoveImageItem = (id: number) => {
        selectedFiles.splice(id, 1)
    }

    const [closeSelectAll, setCloseSelectAll] = useState<boolean>(false);
    const handleSelectAll = () => {
        if (closeSelectAll) {
            setCloseSelectAll(!closeSelectAll)
            setSelectedIds(() => {
                const newSet = new Set();
                return newSet
            })
        } else {
            setCloseSelectAll(!closeSelectAll)
            onImageSelected(URL.createObjectURL(selectedFiles[0]));
            selectedFiles.map((item, idx) => {
                const id = `${item.name}-${idx}`;

                setSelectedIds(prev => {
                    const newSet = new Set(prev);
                    if (newSet.has(id)) newSet.delete(id);
                    else newSet.add(id);
                    return newSet
                })
            })
        }
    }

    const handleDeleteAll = () => {
        const emptyArray: File[] = []
        setSelectedFiles(emptyArray)
    }

    return (
        <>
        <div className="flex gap-4 bg-light-white border-b h-[16%] p-2 pt-[1%] cursor-grab active:cursor-grabbing text-dark-black text-xs font-mono text-left items-center">
            <p>Selected Images</p>
            <p className="text-purple-gray">{selectedIds.size} /{selectedFiles.length}</p>
            <p className="text-purple-gray hover:text-black" onClick={handleSelectAll}>All</p>
            <div className="ml-auto"></div>
            <button type="button" className="bg-red-300 px-3 mr-1 h-full rounded-lg" onClick={handleDeleteAll}>Delete All</button>
        </div>
        <div className="flex w-full h-[84%]">
            <div className="flex flex-col bg-white p-4 w-[70%] h-full overflow-y-scroll scrollbar-minimal">
                {selectedFiles.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className={`
                                w-full h-[18%] cursor-pointer rounded transition-all flex justify-between items-center
                                ${selectedIds.has(`${item.name}-${idx}`) ? 'bg-light-blue' : 'bg-light-white'}
                                `}
                    onClick={() => toggleImageSelection(`${item.name}-${idx}`, URL.createObjectURL(item))}
                    >
                        <div className="w-8 ml-2">
                            <CheckBox isSelected={selectedIds.has(`${item.name}-${idx}`)} />
                        </div>
                        {item.type.startsWith("image/") ? (
                            <img
                            src={URL.createObjectURL(item)}
                            alt="preview"
                            className="h-full p-1 aspect-square object-contain"
                            />
                        ) : (
                            <div className="w-8 h-8 rounded bg-gray-200 text-gray-500 font-bold flex items-center justify-center text-xxs uppercase shrink-0">
                            Doc
                            </div>
                        )}
                        <div className="pl-4 pr-4 w-full">
                            <p className="text-left truncate text-xs font-dm text-black">{item.name}</p>
                            <p className="text-left truncate text-xs font-barlow text-purple-gray">({(item.size / 1024).toFixed(1)} KB)</p>
                        </div>
                        {selectedIds.has(`${item.name}-${idx}`) && (
                            <div className="pr-2">
                                <button type="button" className="px-2 py-1 text-xs bg-red-500 text-white" onClick={() => handleRemoveImageItem(idx)}>Remove</button>
                            </div>
                        )}
                    </div>
                ))}
                {/* {initialImages.map((item, idx) => (
                    <div key={item.id} className={`
                                w-full h-[18%] cursor-pointer rounded transition-all flex justify-between items-center
                                ${selectedIds.has(item.id) ? 'bg-light-blue' : 'bg-light-white'}
                                `}
                    onClick={() => toggleSelection(item.id)}
                    >
                        <div className="w-8 ml-2">
                            <CheckBox isSelected={selectedIds.has(item.id)} />
                        </div>
                        <img src={item.url} alt={item.name} className="h-full p-1 aspect-square object-contain" />
                        <div className="pl-4 pr-4 w-full">
                            <p className="text-left truncate text-xs font-dm text-black">{item.name}</p>
                            <p className="text-left truncate text-xs font-barlow text-purple-gray">{item.name}</p>
                        </div>

                        {selectedIds.has(item.id) && (
                            <div className="pr-2">
                                <button type="button" className="px-2 py-1 text-xs bg-red-500 text-white" onClick={() => handleRemoveItem(idx)}>Remove</button>
                            </div>
                        )}
                    </div>
                ))} */}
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