/* eslint-disable @typescript-eslint/no-explicit-any */
import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";
import Pagination from "../Components/Pagination.tsx";

import tempImage from '../assets/TempImages/tempImage.png'
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase.ts";
import { FiTrash2 } from "react-icons/fi";
import { startTour } from "../Components/Tours/Tours.ts";

const PAGE_SIZE = 20;

export default function SceneLibraryPage() {
    const navigate = useNavigate();
    const [userId, setUserId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'personal' | 'explore'>('explore');
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);

    const [scenes, setScenes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [page, setPage] = useState(1);            // 1-indexed
    const [totalCount, setTotalCount] = useState(0);
    const [reloadToken, setReloadToken] = useState(0); // bump to force a refetch
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleViewModeChange = (mode: 'personal' | 'explore') => {
        if (mode === viewMode) return;
        setViewMode(mode);
        setPage(1);
    };

    const handleDeleteScene = async (e: React.MouseEvent, scene: any) => {
        e.stopPropagation();

        if (!window.confirm(`Are you sure you want to delete "${scene.name || 'Untitled Scene'}"? This cannot be undone.`)) {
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
            };

            const keysToDelete = [
                extractKey(scene.r2_thumbnail_path)
            ].filter(Boolean);

            if (keysToDelete.length > 0) {
                const r2Res = await fetch('/api/deleteR2Files', {
                    method: 'DELETE',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({keys: keysToDelete})
                });

                const r2Data = await r2Res.json();

                if (!r2Data.success) {
                    throw new Error(r2Data.error || "Failed to delete files from R2");
                }
            }

            const { error: dbError } = await supabase.from('scenes')
                                                .delete()
                                                .eq('id', scene.id);
            if (dbError) throw dbError;

            // Refetch so the current page refills to 20 items
            setReloadToken(t => t + 1);
            console.log("Scene deleted successfully.");
        } catch (error) {
            console.error("Error deleting scene: ", error);
            alert("Failed to delete scene.");
        }
    }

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
        };

        checkAuth();

        const {data: {subscription}} = supabase.auth.onAuthStateChange((_event, session) => {
            if (session?.user) {
                setUserId(session.user.id);
                setViewMode('personal');
            } else {
                setUserId(null);
                setViewMode('explore');
            }
        });

        startTour("scene-library", {force: !isLoadingAuth && !loading});
        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (isLoadingAuth) return;

        let ignore = false;
        
        const fetchMyScenes = async () => {
            setLoading(true);

            try {
                const from = (page - 1) * PAGE_SIZE;
                const to = from + PAGE_SIZE - 1;

                let query = supabase.from('scenes')
                    .select('id, public_profiles(name), name, r2_thumbnail_path, modified_at', { count: 'exact' })
                    .order('modified_at', {ascending: false})
                    .order('id', {ascending: true})
                    .range(from, to);

                if (viewMode === 'personal' && userId) {
                    query = query.eq('user_id', userId);
                } else if (viewMode === 'explore') {
                    query = query.eq('visibility', 'public');
                }

                const {data, error, count} = await query;
                if (ignore) return;

                if (error) {
                    if (error.code === 'PGRST103' && page > 1) {
                        setPage(p => Math.max(1, p - 1));
                        return;
                    }
                    throw error;
                }

                setScenes(data || []);
                setTotalCount(count ?? 0);
            } catch (error) {
                console.error("Error fetching scenes: ", error);
            } finally {
                if (!ignore) setLoading(false);
            }
        };

        fetchMyScenes();

        return () => { ignore = true; };
    }, [viewMode, userId, isLoadingAuth, page, reloadToken])

    if (isLoadingAuth) return null;
    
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

    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-4 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div className="w-full h-full text-left">

                    <div className="pt-4 w-full h-full text-center">
                        <h1 className="text-4xl font-bold font-barlow text-dark-black">
                            {viewMode === 'personal' ? 'Scene Creation' : 'Discover Scenes'}
                        </h1>
                        <p className="text-xl text-dark-black">
                            {viewMode === 'personal' 
                                ? 'Create and manage your Augmented Reality scenes here.' 
                                : 'Explore AR scenes created by the community.'}
                        </p>
                    </div>
                    
                    <div data-tour="scene-tabs" className="flex items-center w-full gap-2 mb-4">
                        {userId ? (
                            <button 
                                onClick={() => handleViewModeChange('personal')}
                                className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                    viewMode === 'personal' 
                                    ? "bg-light-gray text-dark-black font-medium" 
                                    : "text-dark-gray font-light hover:bg-gray-100"
                                }`}
                            >
                                Your Scenes
                            </button>
                        ): (
                            <button 
                                onClick={() => window.location.href = "/Auth"}
                                className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                    viewMode === 'personal' 
                                    ? "bg-light-gray text-dark-black font-medium" 
                                    : "text-dark-gray font-light hover:bg-gray-200"
                                }`}
                            >
                                Your Scenes
                            </button>
                        )}
                        <button 
                            onClick={() => handleViewModeChange('explore')}
                            className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                viewMode === 'explore' 
                                ? "bg-light-gray text-dark-black font-medium" 
                                : "text-dark-gray font-light hover:bg-gray-100"
                            }`}
                        >
                            Explore
                        </button>
                    </div>

                    <div className="pt-8 max-w-7xl grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {viewMode === 'personal' && (
                            <div data-tour="scene-create"
                                className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" 
                                onClick={() => navigate("/Scene-Builder")}
                            >
                                <div className="text-center text-dark-purple font-bold text-xl leading-tight">
                                    Create<br/>New
                                </div>
                            </div>
                        )}

                        {loading && <div className="col-span-full text-center py-10">Loading scenes...</div>}

                        {!loading && scenes.length === 0 && viewMode === 'personal' && (
                            <div className="col-span-full text-center py-10 text-gray-500">
                                You haven't created any AR scenes yet.
                            </div>
                        )}
                        {!loading && scenes.length === 0 && viewMode === 'explore' && (
                            <div className="col-span-full text-center py-10 text-gray-500">
                                No public scenes available to explore.
                            </div>
                        )}
                        
                        {!loading && scenes.map((scene, index) => (
                            <div data-tour={index === 0 ? "scene-card" : undefined}
                                key={scene.id} 
                                onClick={() => navigate(`/Scene-Builder/${scene.id}`)}
                                className="cursor-pointer transition-transform hover:scale-105 relative group"
                            >
                                <LibraryContainers 
                                    name={scene.name || "Untitled Scene"} 
                                    last_modified={formatDateTime(scene.modified_at)}
                                    avatar={scene.public_profiles?.name ?? "Unknown"}
                                    imageSrc={scene.r2_thumbnail_path || tempImage} 
                                    ref={null} 
                                />
                                
                                {/* Delete Button - Only shown in personal view */}
                                {viewMode === 'personal' && (
                                    <button
                                        onClick={(e) => handleDeleteScene(e, scene)}
                                        className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-md z-10"
                                        title="Delete Scene"
                                    >
                                        <FiTrash2 size={16} />
                                    </button>
                                )}
                            </div>
                        ))}
                        
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        disabled={loading}
                    />
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}