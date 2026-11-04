/* eslint-disable @typescript-eslint/no-explicit-any */
import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";
import Pagination from "../Components/Pagination.tsx";

import tempImage from '../assets/TempImages/temp2.png'
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { FiTrash2 } from "react-icons/fi";

import { supabase } from "../../api/Supabase.ts";
import { startTour } from "../Components/Tours/Tours.ts";
import { uploadModelAssets } from "../Components/UploadModelAssets.ts";

const PAGE_SIZE = 20;

export default function ModelLibraryPage() {
    const navigate = useNavigate();
    
    const [userId, setUserId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'personal' | 'explore'>('explore');
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);

    const [models, setModels] = useState<any[]>([]);
    const [isLoadingData, setIsLoadingData] = useState(true);

    const [page, setPage] = useState(1);            // 1-indexed
    const [totalCount, setTotalCount] = useState(0);
    const [reloadToken, setReloadToken] = useState(0); // bump to force a refetch
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

    const tourStarted = useRef(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [uploadProgress, setUploadProgress] = useState<number | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleViewModeChange = (mode: 'personal' | 'explore') => {
        if (mode === viewMode) return;
        setViewMode(mode);
        setPage(1);
    };

    const uploadModel = async (file: File) => {
        setUploadError(null);
        setUploadProgress(0);
        try {
            await uploadModelAssets(file, { onProgress: setUploadProgress });
            setPage(1);
            setReloadToken(t => t + 1);
        } catch (error) {
            console.error("Model upload failed:", error);
            setUploadError(error instanceof Error ? error.message : "Upload failed.");
        } finally {
            setUploadProgress(null);
        }
    }

    const handleModelUploadButton = (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.currentTarget;
        const file = input.files?.[0];
        input.value = ""; // allow re-selecting the same file later
        if (!file || !userId || uploadProgress !== null) return;
        void uploadModel(file);
    }

    const handleDeleteModel = async (e: React.MouseEvent, model: any) => {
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

            // Refetch so the current page refills to 20 items
            setReloadToken(t => t + 1);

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

    useEffect(() => {
        if (isLoadingAuth) return;

        let ignore = false; // drops stale responses if page/viewMode changes mid-request

        const fetchModels = async () => {
            setIsLoadingData(true);

            try {
                const from = (page - 1) * PAGE_SIZE;
                const to = from + PAGE_SIZE - 1;

                let query = supabase
                    .from('models')
                    .select('*, public_profiles(name)', { count: 'exact' })
                    .order('modified_at', {ascending: false})
                    .order('id', {ascending: true}) // tie-breaker keeps page boundaries stable
                    .range(from, to);

                if (viewMode === 'personal' && userId) {
                    query = query.eq('user_id', userId);
                } else if (viewMode === 'explore') {
                    query = query.eq('visibility', 'public');
                }

                const {data, error, count} = await query;
                if (ignore) return;

                if (error) {
                    // Page is past the end (e.g. last item on the last page was deleted)
                    if (error.code === 'PGRST103' && page > 1) {
                        setPage(p => Math.max(1, p - 1));
                        return;
                    }
                    throw error;
                }

                setModels(data || []);
                setTotalCount(count ?? 0);
            } catch (error) {
                console.error("Error fetching models:", error);
            } finally {
                if (!ignore) setIsLoadingData(false);
            }
        }

        fetchModels();

        return () => { ignore = true; };
    }, [viewMode, userId, isLoadingAuth, page, reloadToken]);

    // Start the tour once, after the first load - not on every page change
    useEffect(() => {
        if (isLoadingAuth || isLoadingData || tourStarted.current) return;
        tourStarted.current = true;

        const timer = window.setTimeout(() => startTour("model-library"), 600);
        return () => window.clearTimeout(timer);
    }, [isLoadingAuth, isLoadingData]);

    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-4 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div className="w-full h-full text-left">

                    <div className="pt-4 w-full h-full text-center">
                        <h1 className="text-4xl font-bold font-barlow text-dark-black">
                            {viewMode === 'personal' ? 'Model Creation' : 'Discover Models'}
                        </h1>
                        <p className="text-xl text-dark-black">
                            {viewMode === 'personal' ? 'Create and manage your 3D models here.' : 'Explore 3D creations from the community.'}
                        </p>
                    </div>
                    
                    <div data-tour="model-tabs" className="flex items-center w-full gap-2 mb-4">
                        {userId ? (
                            <button 
                                onClick={() => handleViewModeChange('personal')}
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
                            onClick={() => handleViewModeChange('explore')}
                            className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                viewMode === 'explore' 
                                ? "bg-light-gray text-dark-black font-medium hover:bg-gray-400" 
                                : "text-dark-gray font-light hover:bg-gray-300"
                            }`}
                        >
                            Explore
                        </button>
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
                                        disabled={uploadProgress !== null}
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        {uploadProgress !== null ? `Uploading… ${uploadProgress}%` : <>Import<br/>Models</>}
                                    </button>
                                    <input
                                        type="file"
                                        accept=".glb"
                                        ref={fileInputRef}
                                        className="hidden"
                                        onChange={handleModelUploadButton}
                                    />
                                </div>
                            </>
                        )}
                        {uploadError && <p role="alert" className="col-span-full text-sm text-red-700">{uploadError}</p>}
                        {isLoadingData && <div className="col-span-full text-center py-10">Loading models...</div>}

                        {!isLoadingData && models.map((model) => (
                            <div data-tour="model-card" className="relative group" key={model.id} onClick={() => navigate(`/Model-Viewer/${model.id}`)}>
                                <LibraryContainers 
                                    name={model.name} 
                                    last_modified={formatDateTime(model.modified_at)}
                                    avatar={model.public_profiles?.name ?? "Unknown"}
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
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        disabled={isLoadingData}
                    />
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}