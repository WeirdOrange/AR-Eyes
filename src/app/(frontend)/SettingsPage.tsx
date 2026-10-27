import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";
import NavigationBar from "../Components/NavigationBar";
import Footer from "../Components/Footer";

export default function AccountSettingsPage () {
    const navigate = useNavigate();
    const [userId, setUserId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        const fetchProfile = async () => {
            const {data: {session}} = await supabase.auth.getSession();

            if (!session || !session.user) {
                navigate("/auth");
                return;
            }

            setUserId(session.user.id);

            const {data, error} = await supabase.from('profiles')
                                                .select('name, description')
                                                .eq('id', session.user.id)
                                                .single();
            if (error) {
                console.error("Error fetching profile: ", error);
            } else if (data) {
                setName(data.name || "");
                setDescription(data.description || "");
            }

            setIsLoading(false);
        }

        fetchProfile();
    }, [navigate]);

    const handleSave = async () => {
        if (!userId) return;

        setIsSaving(true);
        setStatusMessage(null);

        const {error} = await supabase.from('profiles')
                                    .update({
                                        name: name,
                                        description: description,
                                        modified_at: new Date().toISOString()
                                    })
                                    .eq('id', userId);
        setIsSaving(false);

        if (error) {
            console.error("Update error: ", error);
            setStatusMessage({type: 'success', text: "Failed to update profile. Please try again."});
        } else {
            setStatusMessage({type: 'success', text: "Profile updated successfully!"});
            setTimeout(() => setStatusMessage(null), 3000);
        }
    };

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center">Loading settings...</div>;
    }
    
    return (
        <>
            <NavigationBar />
            
            <div className="w-svw h-svh flex items-center justify-center bg-light-white bg-linear-to-br from-indigo-50 to-white pt-4 pb-4">
                <div className="w-full max-w-2xl px-8 bg-white">
                    <h1 className="text-3xl font-bold font-barlow text-dark-black mb-2">Account Settings</h1>
                    <p className="text-gray-600 mb-8">Update your public profile details.</p>

                    <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-6">
                        
                        {/* Status Message */}
                        {statusMessage && (
                            <div className={`p-4 rounded-md text-sm font-medium ${
                                statusMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                            }`}>
                                {statusMessage.text}
                            </div>
                        )}

                        {/* Name Input */}
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                                Display Name
                            </label>
                            <input
                                id="name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Your username"
                                className="w-full px-4 py-2 font-mono text-dark-gray border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                                maxLength={50}
                            />
                        </div>

                        {/* Description Textarea */}
                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                                About You
                            </label>
                            <textarea
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="3D Creator & AR Enthusiast..."
                                rows={4}
                                className="w-full px-4 py-2 font-mono text-dark-gray border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition resize-y"
                                maxLength={250}
                            />
                            <p className="text-xs text-gray-400 mt-1 text-right">
                                {description.length}/250 characters
                            </p>
                        </div>

                        {/* Submit Button */}
                        <div className="pt-4 flex justify-end">
                            <button
                                type="submit"
                                disabled={isSaving}
                                className={`px-6 py-2 rounded-md font-medium text-white transition-colors ${
                                    isSaving 
                                    ? "bg-indigo-400 cursor-not-allowed" 
                                    : "bg-indigo-600 hover:bg-indigo-700 shadow-sm"
                                }`}
                            >
                                {isSaving ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <Footer />
        </>
    );
}