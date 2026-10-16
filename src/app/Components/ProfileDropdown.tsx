import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";
import { FiUser, FiSettings, FiLogOut } from "react-icons/fi";
import { UserIcon } from "@heroicons/react/24/outline";

export default function ProfileDropdown () {
    const [isOpen, setIsOpen] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUserProfile = async () => {
            const {data: {session}} = await supabase.auth.getSession();
            
            if (session?.user) {
                setUser(session?.user || null);
                
                const {data: profileData, error} = await supabase.from('profiles')
                                                            .select('name', description)
                                                            .eq("id", session.user.id)
                                                            .single();
                
                if (!error && profileData) {
                    setProfile(profileData);
                }
            } else {
                setUser(null);
                setProfile(null);
            }
        };
        fetchUserProfile();

        const {data: {subscription}} = supabase.auth.onAuthStateChange((_event, session) => {
            if (session?.user) {
                fetchUserProfile();
            } else {
                setUser(null);
                setProfile(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [])

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        setIsOpen(false);
        navigate("/");
    }

    if (!user) {
        return (
            <button 
                onClick={() => navigate("/auth")}
                className="bg-purple text-light-white w-[90%] py-2 font-dm text-xs rounded-full shadow-xs justify-items-right hover:bg-dark-purple"
            >
                Sign In
            </button>
        );
    };

    const displayName = profile?.name || user.email.split('@')[0];
    const description = profile?.description || "3D Creator & AR Enthusiast";

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Avatar Button */}
            <button className="bg-purple text-light-white w-full py-2 rounded-full justify-items-center hover:bg-dark-purple"
                onClick={() => window.location.href = "/Auth"}>
                <UserIcon className="h-6 w-6 m-0 p-0" />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-100 z-50 overflow-hidden">
                    {/* Header Section */}
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                            {displayName}
                        </p>
                        <p className="text-xs text-gray-500 truncate mt-1">
                            {user.email}
                        </p>
                    </div>

                    {/* Body Section */}
                    <div className="p-4 border-b border-gray-100">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                            About
                        </p>
                        <p className="text-sm text-gray-700">
                            {description}
                        </p>
                    </div>

                    {/* Footer Section (Actions) */}
                    <div className="p-2">
                        <button 
                            onClick={() => {
                                setIsOpen(false);
                                navigate("/settings"); // Add a settings page later if you want
                            }}
                            className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition"
                        >
                            <FiSettings className="mr-3 text-gray-400" />
                            Account Settings
                        </button>
                        <button 
                            onClick={handleSignOut}
                            className="flex items-center w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition mt-1"
                        >
                            <FiLogOut className="mr-3 text-red-400" />
                            Log Out
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}