import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { pathFromState } from "./AuthRedirect";
import { supabase } from "../../api/Supabase";

const FullScreenMessage = ({ children }: { children: React.ReactNode }) => (
    <div className="w-dvw h-dvh flex flex-col gap-3 items-center justify-center bg-white text-dark-blue">
        {children}
    </div>
);

export const AuthGuard = () => {
    const { user, profile, profileError, isLoading, refreshProfile } = useAuth();
    const location = useLocation();
    const path = location.pathname.toLowerCase().replace(/\/+$/, "");

    if (isLoading) return <FullScreenMessage>Loading AR-EYES...</FullScreenMessage>;
    if (!user) return <Navigate to="/auth" replace state={{ from: location }} />;

    if (profileError) {
        return (
            <FullScreenMessage>
                <p>We couldn't load your profile.</p>
                <button
                    onClick={() => { void refreshProfile(); }}
                    className="px-4 py-2 rounded-lg bg-violet-200 hover:bg-violet-300 text-sm"
                >
                    Try again
                </button>
            </FullScreenMessage>
        )
    }

    const isOnboarded = !!profile?.is_onboarded;

    if (!isOnboarded && path !== "/onboarding") {
        return <Navigate to="/onboarding" replace state={{ from: location.state?.from ?? location }} />;
    }
 
    if (isOnboarded && path === "/onboarding") {
        return <Navigate to={pathFromState(location.state, "/model-library")} replace />;
    }

    return <Outlet />;
}