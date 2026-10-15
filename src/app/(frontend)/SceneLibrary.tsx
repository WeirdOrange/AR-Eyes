import NavigationBar from "../Components/NavigationBar.tsx";
import LibraryContainers from "../Components/LibraryContainers.tsx";
import Footer from "../Components/Footer.tsx";

import tempImage from '../assets/TempImages/tempImage.png'
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase.ts";

const tempData = [
    { name: "Scene A", imageSrc: tempImage },
    { name: "Scene B", imageSrc: tempImage },
    { name: "Scene A", imageSrc: tempImage },
    { name: "Scene B", imageSrc: tempImage },
    { name: "Scene A", imageSrc: tempImage },
    { name: "Scene B", imageSrc: tempImage },
];

export default function SceneLibraryPage() {
    const navigate = useNavigate();
    const [userId, setUserId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'personal' | 'explore'>('explore');
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);

    const [scenes, setScenes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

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

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (isLoadingAuth) return;
        
        const fetchMyScenes = async () => {
            setLoading(true);

            try {
                let query = supabase.from('scenes')
                    .select('id, name, r2_thumbnail_path, modified_at')
                    .order('modified_at', {ascending: false});

                if (viewMode === 'personal' && userId) {
                    query = query.eq('user_id', userId);
                } else if (viewMode === 'explore') {
                    query = query.eq('visibility', 'public');
                }

                console.log("Scene Lib Query: ", query);
                const {data, error} = await query;
                console.log("Fetched Data: ", data);

                if (error) throw error;
                setScenes(data || []);
            } catch (error) {
                console.error("Error fetching scenes: ", error);
            } finally {
                setLoading(false);
            }
        };

        fetchMyScenes();
    }, [viewMode, userId, isLoadingAuth])

    if (isLoadingAuth) return null;
    
    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-4 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div className="w-full h-full text-left">
                    <div className="flex items-center w-full gap-2 mb-4">
                        {userId && (
                            <button 
                                onClick={() => setViewMode('personal')}
                                className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                    viewMode === 'personal' 
                                    ? "bg-light-gray text-dark-black font-medium" 
                                    : "text-dark-gray font-light hover:bg-gray-100"
                                }`}
                            >
                                Your Scenes
                            </button>
                        )}
                        <button 
                            onClick={() => setViewMode('explore')}
                            className={`text-md p-4 pt-1 pb-1 font-barlow rounded-lg transition-colors ${
                                viewMode === 'explore' 
                                ? "bg-light-gray text-dark-black font-medium" 
                                : "text-dark-gray font-light hover:bg-gray-100"
                            }`}
                        >
                            Explore
                        </button>
                    </div>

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

                    <div className="pt-8 max-w-7xl grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {viewMode === 'personal' && (
                            <div 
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
                        
                        {tempData.map((item, index) => (
                            <>
                            {/* {index < 4 && (
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            )} */}
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            </>
                        ))}

                        {/* {scenes.map((scene) => (
                            <div 
                                key={scene.id} 
                                className="bg-gray-800 rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                                onClick={() => navigate(`/editor/${scene.id}`)}
                            >
                                
                                <div className="h-48 bg-gray-700 w-full relative">
                                {scene.screenshot_url ? (
                                    <img src={scene.screenshot_url} alt={scene.name} className="object-cover w-full h-full" />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-gray-500">No Image</div>
                                )}
                                </div>
                                
                                <div className="p-4">
                                <h2 className="text-white font-semibold truncate">{scene.name || "Untitled Scene"}</h2>
                                <p className="text-gray-400 text-sm mt-1">
                                    Last edited: {new Date(scene.modified_at).toLocaleDateString()}
                                </p>
                                </div>
                            </div>
                        ))}
                         */}
                    </div>
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}
