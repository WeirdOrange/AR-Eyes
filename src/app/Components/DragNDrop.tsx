import { useEffect, useRef, useState, type ChangeEvent } from "react";

interface FileUploadProps {
    importedImages: File[];
    onFilesSelected: (files: File[]) => void;
    maxSizeMB?: number;
    allowedTypes?: string[];
}

export default function DragNDropBox ({importedImages, onFilesSelected, maxSizeMB = 5, allowedTypes = []}: FileUploadProps) {
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string|null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFiles = (incomingFiles: FileList|null) => {
        if (!incomingFiles) return;

        setError(null);
        const validFiles: File[] = [];
        const maxSizeBytes = maxSizeMB * 1024 * 1024;

        for (let i = 0; i < incomingFiles.length; i++) {
            const file = incomingFiles[i];

            // Validate File Type
            if (allowedTypes.length > 0 && !allowedTypes?.includes(file.type)) {
                setError(`Unsupported file format: ${file.name}`);
                return;
            }

            if (file.size > maxSizeBytes) {
                setError(`File is too large (Max ${maxSizeMB}MB) : ${file.name}`);
                return;
            }

            validFiles.push(file);
        }

        if (validFiles.length > 0) {
            const updatedFiles = [...validFiles, ...files]; // [new, saved]
            setFiles(updatedFiles);
            onFilesSelected(updatedFiles);
        }
    };

    useEffect(() => {
        if (importedImages) {
            handleFiles(importedImages)
        }
    },[])

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    }

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
    };

    const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        handleFiles(e.target.files);
    }

    const triggerFileInput = () => {
        inputRef.current?.click();
    }

    const removeFile = (removalIndex: number) => {
        const filteredFiles = files.filter((_, idx) => idx !== removalIndex);
        setFiles(filteredFiles);
        onFilesSelected(filteredFiles);
    };

    return (
        <div className="w-full max-w-xl mx-auto p-6 bg-white rounded-xl shadow-md border border-gray-100">
            {/* Drop Zone */}
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`w-full h-48 border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-4 cursor-pointer transition-colors duration-200 ${
                isDragging
                    ? "border-blue-500 bg-blue-5/40"
                    : "border-gray-300 bg-gray-50 hover:bg-gray-100"
                }`}
            >
                <input
                type="file"
                ref={inputRef}
                onChange={handleFileInputChange}
                className="hidden"
                multiple
                accept={allowedTypes.join(",")}
                />

                <svg
                className="w-12 h-12 text-gray-400 mb-3"
                xmlns="http://w3.org"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        path="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                </svg>

                <p className="text-sm text-gray-600 font-medium">
                    {isDragging ? "Drop files here" : "Drag & drop files here or click to browse"}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                    Supports: JPG, PNG, GIF, PDF (Max {maxSizeMB}MB)
                </p>
            </div>

            {/* Error Message */}
            {error && (
                <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-md flex items-center">
                    <span className="font-semibold mr-1">Error:</span> {error}
                </div>
            )}

            {/* File Previews List */}
            {/* {files.length > 0 && (
                <div className="mt-5 space-y-2">
                    <h4 className="text-sm font-semibold text-gray-700">Selected Files:</h4>
                    <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                        {files.map((file, idx) => (
                        <div
                            key={`${file.name}-${idx}`}
                            className="flex items-center justify-between p-3 border border-gray-200 rounded-lg text-sm bg-gray-50"
                        >
                            <div className="flex items-center space-x-3 overflow-hidden">
                                {file.type.startsWith("image/") ? (
                                    <img
                                    src={URL.createObjectURL(file)}
                                    alt="preview"
                                    className="w-8 h-8 object-cover rounded bg-gray-200 shrink-0"
                                    />
                                ) : (
                                    <div className="w-8 h-8 rounded bg-gray-200 text-gray-500 font-bold flex items-center justify-center text-xxs uppercase flex-shrink-0">
                                    Doc
                                    </div>
                                )}
                                <span className="truncate font-medium text-gray-700">{file.name}</span>
                                <span className="text-xs text-gray-400 shrink-0">
                                    ({(file.size / 1024).toFixed(1)} KB)
                                </span>
                            </div>

                            <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation(); // Avoid triggering file selection panel
                                removeFile(idx);
                            }}
                            className="p-1 text-gray-400 hover:text-red-500 rounded-full hover:bg-gray-100 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                    <path
                                    fillRule="evenodd"
                                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                    clipRule="evenodd"
                                    />
                                </svg>
                            </button>
                        </div>
                        ))}
                    </div>
                </div>
            )} */}
        </div>
    )
}