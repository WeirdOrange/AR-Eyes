import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase.ts";
import { useAuth } from "../Auth/AuthContext.tsx";
// Adjust these two paths to wherever you keep the tours folder.
import { startTour, stopTour } from "../Components/Tours/Tours.ts";
import TourButton from "../Components/Tours/TourButton.tsx";

export default function Onboarding() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, profile, refreshProfile } = useAuth();

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
       const suggested = profile?.name || user?.user_metadata?.name || "";
       setName((current) => current || suggested);
       setDescription((current) => current || profile?.description || "");

    }, [profile, user]);

    // Show the intro sequence the first time this page opens. startTour() does nothing if it
    // has already been seen; the replay button below forces it.
    useEffect(() => {
        const timer = window.setTimeout(() => startTour("onboarding"), 600); // let the form render first
        return () => {
            window.clearTimeout(timer);
            stopTour(); // don't leave the overlay behind when navigating away
        };
    }, []);

    const handleCompleteOnboarding = async (e: React.SyntheticEvent) => {
        e.preventDefault();
        setError(null);
        setIsSaving(true);

        try {
            if (!user) throw new Error("No active session found.");

            // Update the profile and flag as onboarded
            const { data, error: updateError } = await supabase
                .from('profiles')
                .upsert({
                    id: user.id,
                    email: user.email,
                    name: name.trim(),
                    description: description.trim(),
                    is_onboarded: true,
                    modified_at: new Date().toISOString()
                }, {
                    onConflict: 'id'
                })
                .select('is_onboarded')
                .maybeSingle();

            if (updateError) throw updateError;
            if (!data?.is_onboarded) {
                throw new Error("Your profile could not be saved. Please try again.");
            }
            await refreshProfile();

            // Redirect to the main library page
            navigate("/model-library", { replace: true });

        } catch (err: any) {
            console.error("Onboarding error:", err);
            setError(err.message || "Failed to save profile details.");
        } finally {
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
 
                    <div data-tour="onboarding-name">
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
                            className="w-full px-4 py-3 bg-gray-50 text-dark-blue border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                            maxLength={50}
                        />
                    </div>
 
                    <div data-tour="onboarding-bio">
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                            Bio (Optional)
                        </label>
                        <textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="3D Creator, AR Enthusiast..."
                            rows={3}
                            className="w-full px-4 py-3 bg-gray-50 text-dark-blue border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all resize-none"
                            maxLength={150}
                        />
                    </div>
 
                    <button
                        type="submit"
                        data-tour="onboarding-submit"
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

                <div className="mt-6 flex justify-center">
                    <TourButton tour="onboarding" label="Replay intro" />
                </div>
            </div>
        </div>
    );
}