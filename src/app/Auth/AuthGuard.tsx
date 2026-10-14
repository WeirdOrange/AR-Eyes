import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export const RequireAuth = () => {
    const {user, isLoading} = useAuth();

    if (isLoading) return <div>Loading...</div>;
    if (!user) return <Navigate to='auth' replace/>;

    return <Outlet />;
};

export const RequirePro = () => {
    const {user, profile, isLoading} = useAuth();

    if (isLoading) return <div>Loading...</div>;
    if (!user) return <Navigate to='auth' replace/>;
    if (profile?.tier !== 'pro') return <Navigate to="/upgrade" replace/>

    return <Outlet />;
};