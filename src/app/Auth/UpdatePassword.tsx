import { useState, type SyntheticEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";
import { useAuth } from "./AuthContext";

export default function UpdatePassword() {
    const navigate = useNavigate();
    const {user, isLoading} = useAuth();

    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // if (isLoading) {
    //     return <div className="flex justify-center items-center h-screen">Verifying link...</div>;
    // }
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const handleUpdatePassword = async (e: SyntheticEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const {error} = await supabase.auth.updateUser({
                password: password
            });
            if (error) throw error;

            navigate('/model-library', {replace: true});

        } catch (error: any) {
            setError(error.message || "Failed to update password.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
            <div className="bg-white p-8 rounded-xl shadow-lg w-96">
                <h2 className="text-2xl font-semibold mb-4">Set New Password</h2>
                {error && <div className="mb-4 p-2 bg-red-100 text-red-600 rounded text-sm">{error}</div>}
                
                <form onSubmit={handleUpdatePassword}>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        placeholder="Enter new password"
                        className="w-full p-2 border border-gray-300 rounded mb-4"
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-violet-500 text-white p-2 rounded hover:bg-violet-600 disabled:opacity-50"
                    >
                        {loading ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>
        </div>
    )
}