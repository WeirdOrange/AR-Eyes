import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { supabase } from "../../api/Supabase";

export const RequireAuth = () => {
    const {user, isLoading} = useAuth();

    if (isLoading) return <div>Loading...</div>;
    if (!user) return <Navigate to='auth' replace/>;

    return <Outlet />;
};

// export const RequirePro = () => {
//     const {user, profile, isLoading} = useAuth();

//     if (isLoading) return <div>Loading...</div>;
//     if (!user) return <Navigate to='auth' replace/>;
//     if (profile?.tier !== 'pro') return <Navigate to="/upgrade" replace/>

//     return <Outlet />;
// };

export const AuthGuard = () => {
    const [status, setStatus] = useState<"loading" | "authenticated" | "needs_onboarding" | "unauthenticated">("loading");
    const location = useLocation();

    const {user, isLoading} = useAuth();

    useEffect(() => {
        const checkAccess = async () => {
            const {data: {session}} = await supabase.auth.getSession();

            if (!session) {
                return setStatus("authenticated");
            }

            const {data: profile, error} = await supabase.from("profiles")
                                                    .select("is_onboarded")
                                                    .eq("id", session.user.id)
                                                    .single();
            
            if (error || !profile?.is_onboarded) {
                setStatus("needs_onboarding");
            } else {
                setStatus("authenticated");
            }
        }

        checkAccess();
    }, [location.pathname]);

    if (isLoading) return <div>Loading...</div>;
    if (!user) return <Navigate to='auth' replace/>;

    if (status === "loading") {
        return <div className="w-dvw h-dvh flex items-center justify-center bg-white text-dark-blue">Loading AR-EYES...</div>;
    }

    if (status === "unauthenticated") {
        return <Navigate to="/auth" state={{ from: location }} replace />;
    }

    if (status === "needs_onboarding" && location.pathname !== "/onboarding") {
        return <Navigate to="/onboarding" replace />;
    }

    if (status === "authenticated" && location.pathname === "/onboarding") {
        return <Navigate to="/model-library" replace />;
    }

    return <Outlet />;
}