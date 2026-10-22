import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export const RequireAuth = () => {
    const {user, isLoading} = useAuth();
    const location = useLocation();

    if (isLoading) return <div>Loading Auth...</div>

    if (!user) {
        return <Navigate to="/auth" state={{from: location}} replace/>
    }

    return <Outlet />
}