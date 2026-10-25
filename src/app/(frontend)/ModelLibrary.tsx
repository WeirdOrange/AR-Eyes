/* eslint-disable @typescript-eslint/no-explicit-any */
import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";

import tempImage from '../assets/TempImages/temp2.png'
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase.ts";
import { generateThumbnail } from "../Components/ModelComponents/generateThumbnail.tsx";
import { FiTrash2 } from "react-icons/fi";
import { useTour } from "../Components/Tours/useTours.tsx";

export default function ModelLibraryPage() {
    const navigate = useNavigate();
    
    const [userId, setUserId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'personal' | 'explore'>('explore');
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);

    const [models, setModels] = useState<any[]>([]);
    const [isLoadingData, setIsLoadingData] = useState(true);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const uploadModel = async (file: File) => {
        console.log("Uploading model:", file);
        try {
            const {data: {session}} = await supabase.auth.getSession();
            const authHeaders = { Authorization: `Bearer ${session?.access_token}` };
            if (!session) {
                alert("You must log in to upload models.")
                return;
            }

            const thumbnailBLOB = await generateThumbnail(file);
            const thumbnailFile = new File([thumbnailBLOB], `${file.name}_thumb.jpg`, {type: 'image/jpeg'});

            console.log("Uploading model and thumbnail to R2...");

            const res = await fetch(`/api/uploadModel?fileName=${encodeURIComponent(file.name)}`, {
                method: "POST",
                body: file,
                headers: { ...authHeaders, 'Content-Type': 'model/gltf' }
            });
            console.log("Upload response:", res);
            const uploadData = await res.json();
            console.log("Upload response status:", uploadData);

            const thumbRes = await fetch(`/api/uploadModel?fileName=${encodeURIComponent(thumbnailFile.name)}`, {
                method: "POST",
                body: thumbnailFile,
                headers: { ...authHeaders, 'Content-Type': 'application/octet-stream' }
            });
            const thumbData = await thumbRes.json();

            if (!uploadData.success) {
                throw new Error(uploadData.error || "MODEL R2 Upload failed");
            }
            if (!thumbData.success) {
                throw new Error(thumbData.error || "THUMBNAIL R2 Upload failed");
            }

            const modelPayload = {
                user_id: session.user.id,
                name: file.name.split('.')[0], // Name without extension
                description: "",
                r2_model_path: uploadData.url,
                r2_thumbnail_path: thumbData.url,
                file_size_bytes: file.size,
                visibility: 'public'
            }
            
            const {data, error} = await supabase.from('models')
                .insert([modelPayload])
                .select()
                .single();

            console.log("Upload response data:", data);

            if (data.success) {
                console.log("Model uploaded successfully:", data.url);
                setModels(prev => [data, ...prev]);
            } else {
                console.error("Error uploading model:", error);
            }
        } catch (error) {
            console.error("Error parsing JSON:", error);
        }
    }

    const handleModelUploadButton = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.currentTarget.files?.[0];
        console.log("Selected file:", file);
        if (!file || !userId) return;

        if (file) {
            uploadModel(file);
        }
        if (e.currentTarget) {
            e.currentTarget.value = ""; // Reset the input value to allow re-uploading the same file
        }
    }
    
    // const handleLoadModelViewer = async (model: any) => {
    //     try {
    //         // const modelUrl = encodeURIComponent(url.r2_model_path);
    //         // const plyUrl = encodeURIComponent(url.r2_ply_path || "");
    //         const dataToPass: ModelViewerProps = {
    //             id: model.id,
    //             mode: "edit"
    //         };

    //         navigate(`/model-viewer`, {state: dataToPass});
            
    //     } catch (error) {
    //         console.error("Error loading model:", error);
    //     }
    // }

    const handleDeleteModel = async (e: MouseEvent, model: any) => {
        e.stopPropagation();

        if (!window.confirm(`Are you sure you want to delete ${model.name}? This cannot be undone.`)) {
            return;
        }

        try {
            const extractKey = (url: string) => {
                if (!url) return null;

                try {
                    return new URL(url).pathname.substring(1);
                } catch {
                    return null;
                }
            }

            const keysToDelete = [
                extractKey(model.r2_model_path),
                extractKey(model.r2_thumbnail_path),
                extractKey(model.r2_ply_path)
            ].filter(Boolean)
            
            if (keysToDelete.length > 0) {
                const r2Res = await fetch ('/api/deleteR2Files', {
                    method: 'DELETE',
                    headers: {'Content-Type':  'application/json'},
                    body: JSON.stringify({keys: keysToDelete})
                })

                const r2Data = await r2Res.json();

                if (!r2Data.success) {
                    throw new Error(r2Data.error || "Failed to delete files from R2");
                }
            }

            const {error: dbError} = await supabase.from('models')
                                                .delete()
                                                .eq('id', model.id);
            if (dbError) throw dbError;

            setModels(prev => prev.filter(m => m.id !== model.id));
            console.log("Model deleted successfully.");

        } catch (error) {
            console.error("Error deleting model: ", error);
            alert("Failed to delete the model");
        }
    }
    
    const formatDateTime = (dateString: string) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        
        // 'undefined' automatically uses the viewer's browser locale
        return date.toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    useEffect(() => {
        const checkAuth = async () => {
            const {data: {session}} = await supabase.auth.getSession();

            if (session?.user) {
                setUserId(session.user.id);
                setViewMode('personal');
            } else {
                setUserId(null);
                setViewMode('explore');
            }
            setIsLoadingAuth(false);
        }

        checkAuth();

        const {data: {subscription}} = supabase.auth.onAuthStateChange((_event, session) => {
            if (session?.user) {
                setUserId(session.user.id);
                setViewMode('personal');
            } else {
                setUserId(null);
                setViewMode('explore');
            }
        })

        return () => subscription.unsubscribe();
    }, [])

    useTour("model-library");
    useEffect(() => {
        if (isLoadingAuth) return;
        console.log("Library Mode: ", viewMode)

        const fetchModels = async () => {
            try {
                let query = supabase.from('models').select('*, public_profiles(name)').order('modified_at', {ascending: false});

                if (viewMode === 'personal' && userId) {
                    query = query.eq('user_id', userId);
                } else if (viewMode === 'explore') {
                    query = query.eq('visibility', 'public');
                }

                console.log("Model Lib Query: ", query);
                const {data, error} = await query;
                console.log("Fetched Data: ", data);

                if (error) throw error;
                setModels(data || []);

                // const response = await fetch("/api/fetchModel");
                // const data = await response.json();

                // if (error) {
                //     const modelFiles = data.files.filter((f) => f.key.endsWith('.gltf') || f.key.endsWith('.glb') || f.key.endsWith('.obj'));
                //     setModels(modelFiles);
                // }
            } catch (error) {
                console.error("Error fetching models:", error);
            } finally {
                setIsLoadingData(false);
            }
        }

        fetchModels();
    }, [viewMode, userId, isLoadingAuth]);

    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-4 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div className="w-full h-full text-left">
                    <div data-tour="model-tabs" className="flex items-center w-full gap-2 mb-4">
                        {userId ? (
                            <button 
                                onClick={() => setViewMode('personal')}
                                className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                    viewMode === 'personal' 
                                    ? "bg-light-gray text-dark-black font-medium" 
                                    : "text-dark-gray font-light hover:bg-gray-100"
                                }`}
                            >
                                Your Models
                            </button>
                        ) : (
                            <button 
                                onClick={() => window.location.href = "/Auth"}
                                className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                    viewMode === 'personal' 
                                    ? "bg-purple-gray text-dark-black font-medium" 
                                    : "text-dark-gray font-light hover:bg-gray-200"
                                }`}
                            >
                                Your Models
                            </button>
                        )}
                        <button 
                            onClick={() => setViewMode('explore')}
                            className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                viewMode === 'explore' 
                                ? "bg-light-gray text-dark-black font-medium hover:bg-gray-400" 
                                : "text-dark-gray font-light hover:bg-gray-300"
                            }`}
                        >
                            Explore
                        </button>
                    </div>

                    <div className="pt-4 w-full h-full text-center">
                        <h1 className="text-4xl font-bold font-barlow text-dark-black">
                            {viewMode === 'personal' ? 'Model Creation' : 'Discover Models'}
                        </h1>
                        <p className="text-xl text-dark-black">
                            {viewMode === 'personal' ? 'Create and manage your 3D models here.' : 'Explore 3D creations from the community.'}
                        </p>
                    </div>

                    <div className="pt-8 max-w-7xl grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {viewMode === 'personal' && (
                            <>
                                <div data-tour="model-create" className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" 
                                    onClick={() => {
                                        if (!userId) return <Navigate to="/auth" replace />
                                        navigate("/model-creation")
                                        }}>
                                    <div className="text-center text-dark-purple font-bold text-xl leading-tight">
                                        Create<br/>New
                                    </div>
                                </div>
                                
                                <div data-tour="upload-card" className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" >
                                    <button type="button" 
                                        className="text-center text-dark-purple w-full aspect-4/3 font-bold text-xl leading-tight"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        Import<br/>Models
                                    </button>
                                    <input
                                        type="file"
                                        accept=".gltf,.glb"
                                        ref={fileInputRef}
                                        className="hidden"
                                        onChange={handleModelUploadButton}
                                    />
                                </div>
                            </>
                        )}
                        {isLoadingData && <div className="col-span-full text-center py-10">Loading models...</div>}

                        {!isLoadingData && models.map((model) => (
                            <div data-tour="model-card" key={model.id} onClick={() => navigate(`/Model-Viewer/${model.id}`)}>
                                <LibraryContainers 
                                    name={model.name} 
                                    last_modified={formatDateTime(model.modified_at)}
                                    avatar={model.public_profiles.name}
                                    // Use stored thumbnail or fallback to temp image
                                    imageSrc={model.r2_thumbnail_path || tempImage} 
                                    ref={null} 
                                />
                                {viewMode === 'personal' && (
                                    <button
                                        onClick={(e) => handleDeleteModel(e, model)}
                                        className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-md"
                                        title="Delete Model"
                                    >
                                        <FiTrash2 size={16} />
                                    </button>
                                )}
                            </div>
                        ))}
                        
                        {!isLoadingData && models.length === 0 && viewMode === 'personal' && (
                            <div className="col-span-full text-center py-10 text-gray-500">
                                You haven't created any models yet.
                            </div>
                        )}
                        {!isLoadingData && models.length === 0 && viewMode === 'explore' && (
                            <div className="col-span-full text-center py-10 text-gray-500">
                                No public models available to explore.
                            </div>
                        )}

                        {/* {models.length > 0 && (
                            (models.map((model) => {
                                const fullUrl = `${r2_Bucket_Url}/${model.key}`;
                                const modelName = model.key.split(/_(.+)/);
                                
                                return (
                                    <button 
                                    key={model.key}
                                    onClick={() => handleLoadModelViewer(fullUrl, modelName)}
                                    className="mb-2 h-12 w-full bg-blue-500 text-white text-xs pl-2 pr-2 border rounded-lg"
                                    >
                                    {modelName}
                                    </button>
                                );
                            }))
                        )} */}

                        {/* {tempData.map((item, index) => (
                            <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                        ))} */}
                        
                        
                    </div>
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}