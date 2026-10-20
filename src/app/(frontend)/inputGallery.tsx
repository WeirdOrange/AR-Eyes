import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from "react-icons/md";
import { LuDownload } from "react-icons/lu";
import ShortNavBar from "../Components/ShortNavBar.tsx"
import {
  FiEdit,
  FiTrash,
  FiShare,
  FiPlusSquare,
} from "react-icons/fi";

import { supabase } from '../../api/Supabase.ts';
import { useEffect, useRef, useState } from "react";
import ImageEditing, { DEFAULT_EDITS, type DatasetImage } from "../Components/ModelComponents/ImageEditing.tsx";
import ImportedGallery from "../Components/ModelComponents/ImportedGallery.tsx";
import TabSelect from "../Components/SelectorTabs.tsx";
import StaggeredDropDown from "../Components/Dropdown.tsx";
import ImageSlider from "../Components/ModelComponents/ImageSlider.tsx";
import { Rnd } from "react-rnd";
import { ArrowLeftIcon } from "@heroicons/react/20/solid";
import { useLocation, useNavigate } from "react-router-dom";
import LoadingTerminal from "../Components/ModelComponents/LoadingTerminal.tsx";
import PointCloudViewer from "./testPointCloudViewer.tsx";
import ToolTipButton from "../Components/TooltipButton.tsx";
import { useImageStore } from "../Components/ModelComponents/ModelStore.ts";
import { uploadImagesToProcessor } from "../../api/nodeODMClient.ts";

const tabs = [
    {
        id: "Properties",
        name: "Properties",
    },
    {
        id: "Images",
        name: "Images",
    }
]

const fileTypes = [
  {
    id: "OBJ",
    name: "OBJ",
  },
  {
    id: "GLB",
    name: "GLB",
  },
];

const options = [
    {icon: FiEdit, text: "Edit"},
    {icon: FiPlusSquare, text: "Duplicate"},
    {icon: FiShare, text: "Share"},
    {icon: FiTrash, text: "Remove"},
]

const MAX_IMAGES = 200;


export default function InputGallery() {
    // Centralize Image State Management
    const imageFiles = useImageStore((state) => state.imageFiles);
    const setImageFiles = useImageStore((state) => state.setImages);
    const addImageFiles = useImageStore((state) => state.addImages);

    const [datasetImages, setDatasetImages] = useState<DatasetImage[]>(
        imageFiles.map((file) => ({
            id: `${file.name}-${file.lastModified}`,
            file: file,
            url: URL.createObjectURL(file),
            edits:  {...DEFAULT_EDITS}
        })) || []);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const activeImage = datasetImages.find(img => selectedIds.has(img.id)) || datasetImages[0];

    // Upload New Images
    useEffect(() => {
        if (imageFiles && imageFiles.length > 0) {
            setDatasetImages(prev => {
                const existingIds = new Set(prev.map(img => img.id));
                const newImages = imageFiles
                .filter((file) => !existingIds.has(`${file.name}-${file.lastModified}`))
                .map((file) => ({
                    id: `${file.name}-${file.lastModified}`,
                    file: file,
                    url: URL.createObjectURL(file),
                    edits:  {...DEFAULT_EDITS}
                }));
                return [...prev, ...newImages];
            });
        }
    }, [imageFiles]);

    // Temporary Variable Viewing
    // useEffect(() => {
    //     console.log("Selected IDs: ", selectedIds);
    //     console.log("Finding: ", datasetImages.find(img => selectedIds.has(img.id)));
    //     console.log("Active Image Variable: ", activeImage);
    //     console.log(datasetImages);
    // },[selectedIds])
    
    // Rnd Properties
    const imageRndrRef = useRef<Rnd | null>(null);
    const [rndHeight, setRndHeight] = useState<number>(window.innerHeight*0.4);
    const [elementHeight, setEleHeight] = useState<number>(window.innerHeight*0.6);
    const [startY, setStartY] = useState<number>(0);

    // ImportedGallery Functions
    const handleDeleteImages = (idsToRemove: string[]) => {
        const remainingImages = datasetImages.filter(img => !idsToRemove.includes(img.id));
        datasetImages.filter(img => idsToRemove.includes(img.id)).forEach(img => URL.revokeObjectURL(img.url));

        // Bug fix: this used to return the File[] as the new state, which broke the gallery after any delete.
        setDatasetImages(remainingImages);
        setImageFiles(remainingImages.map(img => img.file));

        setSelectedIds(prev => {
            const newSelected = new Set(prev);
            idsToRemove.forEach(id => newSelected.delete(id));
            return newSelected;
        });
    }

    const handleSaveUploadedImages = (files:File[]) => {
        addImageFiles(files)
    }

    const [fileData, setFileData] = useState<number>(0);
    const handleFromFile = (data) => {
        setFileData(parseInt(data));
        // console.log("File: ", tabs[fileData]);
    }

    // Uploading
    const [status, setStatus] = useState<string>('Idle');
    const [taskId, setTaskId] = useState<string | null>(null);

    const [progress, setProgress] = useState<number>(0);
    const [statusCode, setStatusCode] = useState<number | null>(null);

    const [showCLP, setShowCLP] = useState<boolean>(true);
    const [compressedModelUrl, setCompressedModelUrl] = useState<string | null>(null);
    const [completeModelUrl, setCompleteModelUrl] = useState<string | null>(null);

    const abortControllerRef = useRef<AbortController | null>(null);
    const compressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const runIdRef = useRef(0);

    const previewRef = useRef<HTMLDivElement | null>(null);
    const [submittedImageCount, setSubmittedImageCount] = useState<number>(0);
    
    const [modelName, setModelName] = useState<string>("");
    const [modelDescription, setModelDescription] = useState<string>("");
    const [visibility, setVisibility] = useState<"private" | "public">("private");

    const handleUpload = async () => {
        if (!datasetImages || datasetImages.length === 0) {
            console.error("No images found to upload!");
            setStatus('Error: No images selected');
            return;
        };
        console.log("Uploading to NodeODM")

        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;
        setSubmittedImageCount(datasetImages.length);
        setStatus('Uploading images to NodeODM...');
        setStatusCode(0);
        
        try {
            const formData = new FormData();
            console.log("Starting FormData", formData)

            // Cloud Point Generation Options
            const odmOptions = [
                { name: "skip-orthophoto", value: true},
                { name: "use-3dmesh", value: true},

                { name: "feature-quality", value: "ultra"},
                { name: "min-num-features", value: 30000},
                // { name: "feature-type", value: "sift"},

                { name: "bg-removal", value: true},
                { name: "auto-boundary", value: true},
                { name: "pc-quality", value: "ultra"},
                { name: "pc-geometric", value: true},
                { name: "pc-filter", value: 5},

                { name: "depthmap-resolution", value: 2016},
                { name: "mesh-octree-depth", value: 12},
                { name: "orthophoto-resolution", value: 0.05},

                { name: "max-concurrency", value: 4},
                { name: "resize-to", value: 2048 },
                { name: "mesh-size", value: 300000},
            ];
            formData.append('options', JSON.stringify(odmOptions));

            const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/init?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                method: 'POST',
                body: formData,
                signal: signal
            });

            if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);
            console.log("Upload Complete 1", response)
            
            const data = await response.json();
            console.log("data: ", data);
            const taskuuid = data.uuid;
            setTaskId(taskuuid);
            // console.log("TaskID: ", taskuuid)

            const fileArray = Array.from(datasetImages);
            const CHUNK_SIZE = 10;
            const totalChunks = Math.ceil(fileArray.length / CHUNK_SIZE);

            for (let i = 0; i < fileArray.length; i += CHUNK_SIZE) {
                const chunkNumber = Math.floor(i / CHUNK_SIZE) + 1;
                setStatus(`Uploading chunk ${chunkNumber} of ${totalChunks}...`);

                const chunk = fileArray.slice(i, i + CHUNK_SIZE);
                const uploadFormData = new FormData();

                chunk.forEach(file => {
                    uploadFormData.append('images', file.file);
                    uploadFormData.append(`edits_${file.file.name}`, JSON.stringify(file.edits));
                })

                const uploadRes = await uploadImagesToProcessor(taskuuid, uploadFormData, signal)
                console.log(`Chunk ${chunkNumber} Uploaded response: `, uploadRes)
            }

            setStatus('Committing task to engine...');
            const commitRes = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/new/commit/${taskuuid}?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                method: 'POST',
                signal: abortControllerRef.current?.signal
            });
            console.log("Upload response: ", commitRes)
            // console.log("Saved TaskID: ", taskuuid)

            if (!commitRes.ok)  {
                    const errData = await commitRes.text().catch(() => ({}));
                    throw new Error(`Commit failed: ${commitRes.status} - ${errData}`);
                }

            setStatus(`Upload Complete! Task queued with UUID: ${taskuuid}`);
            setStatusCode(10);
        } catch (error: any) {
            if (error.name === 'AbortError') {
                console.log("Upload process aborted by user.");
            } else {
                console.error("Upload process error:", error);
                setStatus(`Error: ${error.message}`);
                setStatusCode(30);
            }
        }
    }

    const stopTask = async () => {
        if (!taskId) return;
        try {
            const removeData = new FormData();
            removeData.append('uuid', taskId); 
            const commitRes = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/remove?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                method: 'POST',
                body: removeData
            });
            if (!commitRes.ok) throw new Error(`Upload failed: ${commitRes.statusText}`);
            console.log('Successfully Removed Task: ', taskId);
            abortControllerRef.current = null
        } catch (error) {
            console.error(error);
        }
    }
    
    useEffect(() => {
        // console.log("Status Code: ", statusCode);

        if (!taskId) return;
        console.log("Task ID: ", taskId)

        if (statusCode === 40 && taskId && imageFiles) {
            setStatusCode(45);
            const runId = runIdRef.current;

            const triggerCompression = async () => {
                try {
                    setStatus('Optimizing point cloud...');

                    const response = await fetch(`${import.meta.env.VITE_CLOUDCOMPARE_URL}/compress`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            taskId: taskId,
                            imageCount: submittedImageCount
                        })
                    });

                    if (!response.ok) {
                        const errData = await response.json();
                        throw new Error(errData.error || 'Compression failed');
                    }

                    if (runId !== runIdRef.current) return; // Stop was pressed while compressing

                    const data = await response.json();
                    const plyUrl = `${import.meta.env.VITE_CLOUDCOMPARE_URL}${data.relativeDownloadUrl}`;
                    const modelUrl = `${import.meta.env.VITE_CLOUDCOMPARE_URL}${data.modelDownloadUrl}`;

                    setCompressedModelUrl(plyUrl);
                    setCompleteModelUrl(modelUrl);

                    setStatusCode(50);
                    setStatus('Optimization Complete! 3D Model is Ready to View.');
                    
                    imageRndrRef.current?.updateSize({width: "50vw", height: "20vh"})
                    imageRndrRef.current?.updatePosition({x: 0, y: window.innerHeight * 0.8})
                    setRndHeight(window.innerHeight * 0.2);
                } catch (error: any) {
                    if (runId !== runIdRef.current) return;
                    console.error("Compression error: ", error);
                    setStatus(`Compression Error: ${error.message}`);
                    setStatusCode(30);
                }
            }

            // Hold until NodeODM releases RAM
            compressTimerRef.current = setTimeout(() => {
                triggerCompression();
            }, 2000);
        }

        if (statusCode === null || (statusCode < 40 && statusCode !== 30)) {
            const intervalId = setInterval(async () => {
                try {
                    if (statusCode === null || statusCode >= 40) return;
                    const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/info?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`);
                    if (!response.ok) throw new Error('Failed to fetch status');

                    const data = await response.json();
                    setProgress(data.progress || 0);

                    // NodeODM codes: 10 queued, 20 running, 30 failed, 40 completed, 50 CANCELED.
                    if (data.status.code === 50) {
                        setStatus('Task was cancelled.');
                        setStatusCode(30);
                        return;
                    }
                    setStatusCode(data.status.code);

                    if (data.status.code === 20) {
                        setStatus(`Processing: ${data.progress.toFixed(2)}% complete...`);
                    } else if (data.status.code === 30) {
                        setStatus(`Task Failed: ${data.status.errorMessage || 'Unknown error'}`);
                    }
                } catch (error) {
                    console.error("Polling error: ", error);
                }
            }, 3000)

            return () => clearInterval(intervalId);
        }
    }, [taskId, statusCode, submittedImageCount]);
    
    const [isPropOpen, setIsPropOpen] = useState(true);
    const togglePropDrawer = () => {
        setIsPropOpen(!isPropOpen);
    };
    // const [isGallerySelected, setIsGallerySelected] = useState(false);
    // const handleTabChange = (tabId:number) => {
    //     if (tabId === 0) {
    //         setIsGallerySelected(false);
    //     } else if (tabId === 1) {
    //         setIsGallerySelected(true);
    //     }
    // };
    
    const [isEditOpen, setIsEditOpen] = useState(true);
    const toggleEditDrawer = () => {
        setIsEditOpen(!isEditOpen);
    };

    // const [activeDropdown, setActiveDropdown] = useState<string>("");
    // const toggleDropdown = (data:string) => {
    //     setActiveDropdown((prev) => (prev === data ? "" : data));
    // };
    // const closeDropdown = () => {
    //     setActiveDropdown("");
    // };

    const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

    const navigate = useNavigate();
    const handleReturn = () => {
        navigate(-1);
    };

    const handleStopReconstruction = async () => {
        console.log("Aborting ongoing upload or processing...", abortControllerRef);
        runIdRef.current += 1;
        if (compressTimerRef.current) clearTimeout(compressTimerRef.current);
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }

        if (taskId) {
            try {
                const cancelData = new FormData();
                cancelData.append('uuid', taskId); 
                await fetch(`${import.meta.env.VITE_NODEODM_URL}/task/cancel?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
                    method: 'POST',
                    body: cancelData
                });
                console.log(`Task ${taskId} cancelled successfully.`);

                stopTask();
            } catch (error) {
                console.error("Error canceling task:", error);
            }
        }
        
        setIsSubmitted(false);
        setIsEditOpen(true);
        setIsPropOpen(true);

        setTaskId(null);
        setStatusCode(null);
        setProgress(0);
        setStatus('Idle');
        setCompressedModelUrl(null);
        setCompleteModelUrl(null);
        setShowCLP(true);

        imageRndrRef.current?.updateSize({width: "100vw", height: "40vh"})
    };

    const handleToModelViewer = async () => {
        if (!completeModelUrl || !compressedModelUrl) {
            console.error("Model URLs are not available for navigation.");
            return;
        }

        setStatus('Saving model to Cloudflare R2 & Supabase...');

        try {
            const {data: {session}, error: sessionError} = await supabase.auth.getSession();
            if (sessionError || !session) {
                throw new Error("You must be logged in to save models.");
            }
            console.log("Sending access token for user:", session.user);

            // Only look inside the preview panel: document.querySelector('canvas') could grab any canvas on the page.
            // NOTE: a WebGL canvas read outside its render frame often comes out blank unless its engine was created
            // with preserveDrawingBuffer: true. If thumbnails are black, capture through the viewer's engine instead
            // (ModelSceneManager.captureThumbnail) rather than canvas.toDataURL.
            const canvas = previewRef.current?.querySelector('canvas') ?? null;
            const screenshotBase64 = canvas ? canvas.toDataURL('image/jpeg', 0.8) : null;

            const response = await fetch(`${import.meta.env.VITE_CLOUDCOMPARE_URL}/save-model`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    taskId: taskId,
                    name: modelName,
                    description: modelDescription,
                    // (was: activeDropdown === "visibility" ? ..., i.e. "is the dropdown currently OPEN", not what was chosen)
                    visibility,
                    screenshotBase64: screenshotBase64
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Failed to save model data');
            }

            const savedData = await response.json();
            
            navigate('/model-viewer', { 
                state: { 
                    modelUrl: savedData.modelUrl, 
                    pointCloudUrl: savedData.plyUrl 
                }});
        } catch (error) {
            console.error("Save error: ", error);
            setStatus(`Save Error: ${error instanceof Error ? error.message : error}`);
        }

    };

    const handleStartReconstruction = () =>{
        if (!modelName) return;
        setIsSubmitted(true);
        setIsEditOpen(false);
        setIsPropOpen(false);
        imageRndrRef.current?.updateSize({width: "50vw", height: "40vh"})
        
        console.log("Ready to handle upload")
        handleUpload();
    };

    useEffect(() => {
        const setInitialPosition = () => {
            const screenHeight = window.innerHeight;
            setStartY(screenHeight * 0.6);

            if (!imageRndrRef.current) return;
            setEleHeight(screenHeight * 1.01 - rndHeight);
        };

        setInitialPosition();
        // console.log("Current Image Files: ", imageFiles);
        
    }, [rndHeight, imageFiles]);

    return (
        <div className="relative bg-steel-gray w-full h-screen items-center justify-center overflow-hidden">
            <ShortNavBar />
            
            <div className={`absolute top-[1%] z-50 ${isEditOpen ? 'left-[2%]' : 'left-[5%]'}`}>
                <button type="button" className="font-dm text-xs flex text-normal-gray px-2 py-2 -ml-2" 
                onClick={isSubmitted ? () => handleStopReconstruction() : () => handleReturn()}
                >
                    <ArrowLeftIcon className="w-4 mr-2" style={isSubmitted ? { strokeWidth: "20" } : {}}/>
                    <p className={`${isSubmitted ? "font-bold" : "font-normal"}`}>Return</p>
                </button>
            </div>

            <div className="Main-Image-Viewer pt-8">
                <ImageSlider 
                    imageUrl={activeImage?.url || ""} 
                    edits={activeImage?.edits || DEFAULT_EDITS}
                    />
            </div>

            <div className="Editing" >
                <ImageEditing 
                    elementHeight={elementHeight} 
                    isEditOpen={isEditOpen} 
                    toggleEditDrawer={toggleEditDrawer}
                    selectedIds={selectedIds}
                    activeImage={activeImage}
                    datasetImages={datasetImages}
                    setDatasetImages={setDatasetImages}
                    />
            </div>


            <div className="Properties" >

                <button onClick={togglePropDrawer}
                    className="fixed top-0 bottom-0 -right-20 bg-blue-lavender text-light-white hover:bg-mooder-blue hover:right-0 transition-colors"
                    style={{height: elementHeight}}
                >
                    <div className="flex items-center pr-2">
                        <MdKeyboardDoubleArrowLeft className="w-8 h-8"/>
                        Properties  
                    </div>
                </button>

                <div className={isPropOpen ? 
                    "fixed top-0 right-0 w-[23vw] bg-trendy-blue transition-transform transform translate-x-0" : 
                    "fixed top-0 -right-8 w-[23vw] bg-trendy-blue transition-transform transform translate-x-full"}
                    style={{height: elementHeight}}
                >
                    <button onClick={togglePropDrawer}
                        className="fixed -left-8 bg-mooder-blue text-light-white hover:bg-anastasia transition-colors"
                        style={{height: elementHeight}}
                    >
                        <MdKeyboardDoubleArrowRight className="w-8 h-8"/>
                    </button>

                    <div className="w-full h-full flex flex-col space-y-4">
                        <div className="p-2 text-light-white font-dm text-xs text-center font-bold">
                            {/* <TabSelect items={tabs} selectedItem={handleTabChange} bg_primary="bg-trendy-blue" bg_selected="bg-blue-lavender" bg_hover="bg-blue-lavender-hover" text_color="text-purple-gray" selected_text_color="text-light-white"/> */}
                            Properties
                        </div>
                        
                        {/* {isGallerySelected ? (
                            <div className="w-full h-full">
                                <p>Add Camera Points In Babylonjs</p>
                            </div>
                            
                        ):(
                            <> */}
                            <form>
                            <div className="w-full h-full pl-6 pr-6 text-white overflow-y-auto overflow-x-hidden flex flex-col text-left gap-4 scrollbar-minimal">
                                <div>
                                    <label className="block text-xs mb-1 font-mono">Name:</label>
                                    <input type="text" 
                                        value={modelName}
                                        required
                                        onChange={(e) => setModelName(e.target.value)}
                                        className="w-full p-2 bg-[#e6e6e6] text-black text-xs outline-none" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs mb-1 font-mono">Description:</label>
                                    <textarea 
                                        value={modelDescription}
                                        onChange={(e) => setModelDescription(e.target.value)}
                                        className="w-full h-15 pt-1 pb-1 pl-2 pr-2 bg-[#e6e6e6] text-black text-xs outline-none resize-none"></textarea>
                                </div>
                                <div>
                                    <label className="block text-xs mb-1 font-mono">File Type:</label>
                                    <TabSelect items={fileTypes} selectedItem={handleFromFile} text_color="text-light-white" selected_text_color="text-light-white"/>
                                </div>
                                
                                {/* <div className="w-full flex justify-between items-center">
                                    <label className="block text-xs mb-1 font-mono">Object Quality:</label>
                                    <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "quality"} onToggle={() => toggleDropdown("quality")} onClose={closeDropdown} />
                                </div>
                                
                                <div className="w-full flex justify-between items-center">
                                    <label className="block text-xs mb-1 font-mono">Poly Counts:</label>
                                    <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "polyCounts"} onToggle={() => toggleDropdown("polyCounts")} onClose={closeDropdown} />
                                </div> */}
                                
                                <div className="w-full flex justify-between items-center">
                                    <label className="block text-xs mb-1 font-mono">Number of Images:</label>
                                    <p className="text-sm font-mono">{datasetImages.length}/{MAX_IMAGES}</p>
                                </div>
                                
                                {/* <div className="w-full flex justify-between items-center">
                                    <label className="block text-xs mb-1 font-mono">Texture Resolution:</label>
                                    <StaggeredDropDown options={options} selectedItem={options[0].text} isOpen={activeDropdown === "resolution"} onToggle={() => toggleDropdown("resolution")} onClose={closeDropdown} />
                                </div> */}

                                <div className="w-full flex justify-between items-center">
                                    <label className="block text-xs mb-1 font-mono">Visibility:</label>
                                    <TabSelect items={[{id:"private", name:"Private"}, {id:"public", name:"Public"}]} selectedItem={(i: number) => setVisibility(Number(i) === 1 ? "public" : "private")} text_color="text-light-white" selected_text_color="text-light-white"/>
                                </div>

                            </div>

                            <div className="mt-auto h-[20%]">
                                <button 
                                type="submit"
                                onSubmit={() => handleStartReconstruction()}
                                className="w-[90%] py-3 h-[60%] bg-blue-periwinkle text-black font-semibold text-sm tracking-widest hover:bg-light-gray transition-colors">
                                    Create Model Now
                                </button>
                            </div>
                            </form>
                            {/* </>
                        )} */}
                    </div>
                </div>
            </div>

            {isSubmitted && (
                <>
                <div className={`absolute min-w-screen ${statusCode === 50 ? "h-[80vh]" : "h-[60vh]"} top-0 left-0 bg-shadow-semi-transparent text-light-white z-5 content-center`} style={{height: elementHeight}}>
                    {statusCode != null && statusCode >= 0 && statusCode < 50 && (
                        <div className="w-[50%] h-[50%] bg-light-white rounded-xl justify-self-center p-4">
                            <p className="text-2xl font-bold text-text mt-4">Starting 3D Reconstruction</p>
                            <div className="mt-4 text-sm font-mono text-gray-700 bg-gray-50 p-2 rounded">
                                Status: {status}
                            </div>

                            {taskId && statusCode === 20 && (
                                <div className="mt-4 w-full bg-gray-200 rounded-full h-2.5">
                                    <div 
                                    className="bg-blue-600 h-3 rounded-full transition-all duration-500" 
                                    style={{ width: `${progress}%` }}
                                    ></div>
                                </div>
                            )}
                            <button className="w-48 h-8 text-light-white text-sm border border-amber-500 bg-moody-blue font-bold mt-4" onClick={() => handleStopReconstruction()}>
                                Stop Reconstruction
                            </button>
                        </div>
                    )}
                    
                    {statusCode === 50 && (
                        <div ref={previewRef} className="w-full h-full z-100 content-center place-items-center">

                            {showCLP ? (
                                <div className="w-[80%] h-[90%] bg-dark-gray">
                                    <h3 className="text-xl font-bold mb-2 font-mono text-light-white mt-4">Point Cloud Preview</h3>

                                    <PointCloudViewer assetUrl={compressedModelUrl} />
                                    
                                    <div className="flex gap-4 mb-0 grid-cols-3 mt-4">
                                        <div className="w-full"></div>

                                        <div className="w-full flex gap-4">
                                            <button className="w-48 h-8 text-light-white text-sm border border-amber-500 bg-moody-blue font-bold" onClick={() => setShowCLP(!showCLP)}>
                                                Process 3D Reconstruction
                                            </button>
                                            <button className="w-48 h-8 text-light-white text-sm border border-amber-500 bg-moody-blue font-bold" onClick={() => handleToModelViewer()}>
                                                Save and View in Model Viewer
                                            </button>
                                        </div>
                                        
                                        <div className="w-full h-full">
                                            <a 
                                                href={`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/download/all.zip?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`}
                                                download
                                                className="inline-block text-sm  text-white rounded bg-trendy-blue px-2 py-1 hover:bg-text transition"
                                            >
                                                <ToolTipButton text={"Download ZIP file"} children={<LuDownload />} position={'top'}/>
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="w-[80%] h-[90%] bg-dark-gray">
                                    <h3 className="text-xl font-bold mb-2 font-mono text-light-white mt-4">3D Preview</h3>

                                    <PointCloudViewer assetUrl={completeModelUrl} />
                                    
                                    <div className="flex gap-4 mb-0 grid-cols-3 mt-4">
                                        <div className="w-full"></div>

                                        <div className="w-full flex gap-4">
                                            <button className="w-48 h-8 text-light-white text-sm border border-amber-500 bg-moody-blue font-bold" onClick={() => setShowCLP(!showCLP)}>
                                                Process 3D Reconstruction
                                            </button>
                                            <button className="w-48 h-8 text-light-white text-xs border border-amber-500 bg-moody-blue font-bold" onClick={() => handleToModelViewer()}>
                                                Save and View in Model Viewer
                                            </button>
                                        </div>
                                        
                                        <div className="w-full h-full">
                                            <a 
                                                href={`${import.meta.env.VITE_NODEODM_URL}/task/${taskId}/download/all.zip?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`}
                                                download
                                                className="inline-block text-sm  text-white rounded bg-trendy-blue px-2 py-1 hover:bg-text transition"
                                            >
                                                <ToolTipButton text={"Download ZIP file"} children={<LuDownload />} position={'top'}/>
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="absolute bottom-0 right-0 w-[50vw] h-[40vh] bg-light-white z-6" style={{height:rndHeight}}> 
                    <LoadingTerminal 
                    progress={progress}
                    imageCount={submittedImageCount}
                    statusCode={statusCode}/>
                </div>
                </>
            )}
            
            {startY !== 0 && (
                <Rnd
                    ref={imageRndrRef}
                    default={{ x: 0, y: startY, width: "100vw", height: "40vh" }}
                    bounds="parent"
                    dragHandleClassName="window-drag-handle"
                    className="mt-auto relative flex-col overflow-hidden border border-neutral-300 z-7"
                    onResizeStop={(e, direction, ref, delta, position) => {
                        setRndHeight(ref.offsetHeight);
                    }}
                    enableResizing={{
                        top: true,
                        right: false,      // Disable right resize
                        bottom: false,
                        left: false,       // Disable left resize
                        topRight: false,   // Disable diagonal width change
                        bottomRight: false,// Disable diagonal width change
                        bottomLeft: false, // Disable diagonal width change
                        topLeft: false,    // Disable diagonal width change
                    }}
                >
                    <ImportedGallery 
                        datasetImages={datasetImages} 
                        onDataSubmit={handleSaveUploadedImages} 
                        selectedIds={selectedIds}
                        setSelectedIds={setSelectedIds}
                        isAddImageValid={!isSubmitted}
                        onDeleteImages={handleDeleteImages}
                        />
                </Rnd>
            )}
        </div>
    )
}