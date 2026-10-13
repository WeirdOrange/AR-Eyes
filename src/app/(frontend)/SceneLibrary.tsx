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
    const [scenes, setScenes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchMyScenes = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const { data, error } = await supabase
            .from("scenes")
            .select("id, name, r2_thumbnail_path, modified_at")
            .eq("user_id", session.user.id)
            .order("modified_at", { ascending: false });

        if (error) console.error("Error fetching scenes:", error);
        else setScenes(data || []);
        
        setLoading(false);
        };

        fetchMyScenes();
    }, []);
    
    return (
        <>
        <NavigationBar />
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <div className="pt-4 pl-8 pr-8 pb-32 w-full h-full text-center">
                <div className="w-full h-full text-left">
                    <div className="flex items-center w-full">
                        <h2 className="text-md p-4 pt-1 pb-1 font-barlow rounded-lg text-dark-black bg-light-gray font-medium">Your Scenes</h2>
                        <h2 className="text-md p-4 pt-1 pb-1 font-barlow rounded-lg text-dark-gray font-light">Explore</h2>
                    </div>

                    <div className="pt-4 w-full h-full text-center">
                        <h1 className="text-4xl font-bold font-barlow text-dark-black">Scene Creation</h1>
                        <p className="text-xl text-dark-black">Create and manage your Augmented Reality scenes here.</p>
                    </div>

                    <div className="pt-8 max-w-7xl grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        <div className="flex items-center justify-center w-full aspect-4/3 bg-blue-periwinkle rounded-3xl cursor-pointer shadow-sm hover:bg-[#D6DBFF] transition-colors duration-300 ease-in-out" 
                        onClick={() => window.location.href = "/Scene-Builder"}>
                            <div className="text-center text-dark-purple font-bold text-xl leading-tight">
                                Create<br/>New
                            </div>
                        </div>

                        {tempData.map((item, index) => (
                            <>
                            {/* {index < 4 && (
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            )} */}
                                <LibraryContainers key={index} name={item.name} imageSrc={item.imageSrc} ref={null} />
                            </>
                        ))}

                        {scenes.map((scene) => (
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
                        
                    </div>
                </div>
            </div>

            <Footer />
        </div>
        </>
    )
}
