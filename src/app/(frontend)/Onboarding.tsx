import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase.ts";

export default function Onboarding() {
    const navigate = useNavigate();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchInitialData = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const { data } = await supabase
                .from('profiles')
                .select('name')
                .eq('id', session.user.id)
                .single();

            if (data?.name) {
                setName(data.name);
            }
        };

        fetchInitialData();
    }, []);

    const handleCompleteOnboarding = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsSaving(true);

        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error("No active session found.");

            // Update the profile and flag as onboarded
            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    name: name,
                    description: description,
                    is_onboarded: true,
                    updated_at: new Date().toISOString()
                })
                .eq('id', session.user.id);

            if (updateError) throw updateError;

            // Redirect to the main library page
            navigate("/model-library", { replace: true });

        } catch (err: any) {
            console.error("Onboarding error:", err);
            setError(err.message || "Failed to save profile details.");
            setIsSaving(false);
        }
    };

    return (
        <div className="w-dvw h-dvh flex items-center justify-center bg-light-white bg-linear-to-br from-indigo-50 to-white">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold font-barlow text-dark-black">Welcome to AR-EYES</h1>
                    <p className="text-gray-500 mt-2 text-sm">Let's set up your creator profile before you start building 3D scenes.</p>
                </div>

                <form onSubmit={handleCompleteOnboarding} className="space-y-6">
                    {error && (
                        <div className="p-3 rounded-md bg-red-50 text-red-600 text-sm font-medium">
                            {error}
                        </div>
                    )}

                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                            Display Name
                        </label>
                        <input
                            id="name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="How should we call you?"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                            maxLength={50}
                        />
                    </div>

                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                            Bio (Optional)
                        </label>
                        <textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="3D Creator, AR Enthusiast..."
                            rows={3}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all resize-none"
                            maxLength={150}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isSaving || !name.trim()}
                        className={`w-full py-3 rounded-lg font-bold text-white transition-all ${
                            isSaving || !name.trim()
                            ? "bg-indigo-300 cursor-not-allowed"
                            : "bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg"
                        }`}
                    >
                        {isSaving ? "Saving..." : "Start Creating"}
                    </button>
                </form>
            </div>
        </div>
    );
}