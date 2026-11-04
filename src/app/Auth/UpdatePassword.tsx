import { useState, type SyntheticEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";
import { useAuth } from "./AuthContext";

interface PasswordRule {
  id: string;
  label: string;
  test: (password: string) => boolean;
}

const passwordRules: PasswordRule[] = [
  { id: 'length', label: 'At least 8 characters', test: (val) => val.length >= 8 },
  { id: 'uppercase', label: 'Includes an uppercase letter', test: (val) => /[A-Z]/.test(val) },
  { id: 'lowercase', label: 'Includes a lowercase letter', test: (val) => /[a-z]/.test(val) },
  { id: 'number', label: 'Includes a number', test: (val) => /\d/.test(val) },
  { id: 'special', label: 'Includes a special character (!@#$%^&*)', test: (val) => /[!@#$%^&*(),.?":{}|<>]/.test(val) },
];

export default function UpdatePassword() {
    const navigate = useNavigate();
    const {user, isLoading} = useAuth();

    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState<boolean>(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

   if (isLoading) {
        return <div className="flex justify-center items-center h-screen">Verifying link...</div>;
    }
    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
                <div className="bg-white p-8 rounded-xl shadow-lg w-96 text-center">
                    <h2 className="text-2xl font-semibold mb-2">Link expired</h2>
                    <p className="text-sm text-gray-600 mb-4">
                        This password reset link is invalid or has already been used.
                    </p>
                    <Link to="/auth" className="text-violet-600 underline text-sm">Back to sign in</Link>
                </div>
            </div>
        );
    }

    const handleUpdatePassword = async (e: SyntheticEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSubmitted(true);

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
                    <div className="relative mb-4">
                        <input 
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500"
                            placeholder="••••••••"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 hover:text-gray-700"
                        >
                            {showPassword ? 'Hide' : 'Show'}
                        </button>
                    </div>
                    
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