import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { RiGalleryLine } from "react-icons/ri";

interface FileUploadProps {
    onFilesSelected: (files: File[]) => void;
    maxSizeMB?: number;
    allowedTypes?: string[];
    isDesktop: boolean;
}

export default function DragNDropBox ({onFilesSelected, maxSizeMB = 5, allowedTypes = [], isDesktop}: FileUploadProps) {
    const [isDragging, setIsDragging] = useState<boolean>(false);
    // const [files, setFiles] = useState<File[]>([]);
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
            onFilesSelected(validFiles);
        }

        if (inputRef.current) {
            inputRef.current.value = ''
        }
    };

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

    useEffect(() => {
        console.log("Is DnD Desktop: ", isDesktop)
    }, [isDesktop])

    return (
        <div className="w-full max-w-xl mx-auto p-6 bg-white rounded-xl shadow-md border border-gray-100">
            {/* Drop Zone */}
            {isDesktop ? (
                <>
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
                </>
            ) : (
                <>
                <p>{isDesktop}</p>
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={triggerFileInput}
                    className={`"flex h-11 items-center justify-center gap-2 rounded-md bg-blue-lavender text-xs font-dm font-bold text-text hover:bg-mooder-blue" ${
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
                    <RiGalleryLine /> Upload from gallery
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-md flex items-center">
                        <span className="font-semibold mr-1">Error:</span> {error}
                    </div>
                )}
                </>
            )}
        </div>
    )
}