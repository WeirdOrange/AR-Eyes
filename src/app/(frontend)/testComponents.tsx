import { useState } from "react";
import DragNDropBox from "../Components/DragNDrop";
import Slider from "../Components/Slider";

export default function TestComponent () {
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

    return(
        <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4">
            <div className="max-w-2xl w-full text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-800 mb-2">Image Upload</h1>
                <p className="text-gray-600">Testing Image Upload Component.</p>
            </div>

            <DragNDropBox 
                onFilesSelected={handleFilesSelected} 
                maxSizeMB={5} 
                allowedTypes={["image/jpeg", "image/png", "image/jpg"]} 
            />

            <button
                onClick={handleUploadSubmit}
                className={`mt-8 px-6 py-2 rounded-lg font-semibold text-white transition-colors ${
                selectedFiles.length > 0 
                    ? "bg-blue-600 hover:bg-blue-700" 
                    : "bg-gray-400 cursor-not-allowed"
                }`}
            >
                Submit Files
            </button>
            <div className="w-200 h-200">
                <Slider />
            </div>
        </div>
    )
}