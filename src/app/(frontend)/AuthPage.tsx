import React, { type SyntheticEvent } from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";

export default function AuthPage () {
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    const handleAuth = async (e: SyntheticEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            if (isLogin) {
                const {error} = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (error) throw error;

                navigate("/Model-Library");
            } else {
                const {error} = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        }
                    }
                });
                if (error) throw error;

                setMessage("Registration successful! You can now log in.");
                setIsLogin(true);
            }
        } catch (error: any) {
            setError(error.message || "An error occurred during authentication.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-steel-gray flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-dark-gray p-8 border border-neutral-600 rounded-lg shadow-xl">
                <h2 className="text-2xl font-bold font-mono text-light-white mb-6 text-center">
                    {isLogin ? "Welcome Back" : "Create Account"}
                </h2>

                {error && (
                    <div className="mb-4 p-3 bg-red-900/50 border border-red-500 text-red-200 text-sm rounded">
                        {error}
                    </div>
                )}
                
                {message && (
                    <div className="mb-4 p-3 bg-green-900/50 border border-green-500 text-green-200 text-sm rounded">
                        {message}
                    </div>
                )}

                <form onSubmit={handleAuth} className="space-y-4">
                    {!isLogin && (
                        <div>
                            <label className="block text-xs mb-1 font-mono text-light-white">Full Name:</label>
                            <input 
                                type="text" 
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required={!isLogin}
                                className="w-full p-2 bg-[#e6e6e6] text-black text-xs outline-none rounded"
                                placeholder="John Doe"
                            />
                        </div>
                    )}

                    <div>
                        <label className="block text-xs mb-1 font-mono text-light-white">Email:</label>
                        <input 
                            type="email" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full p-2 bg-[#e6e6e6] text-black text-xs outline-none rounded"
                            placeholder="you@example.com"
                        />
                    </div>

                    <div>
                        <label className="block text-xs mb-1 font-mono text-light-white">Password:</label>
                        <input 
                            type="password" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            className="w-full p-2 bg-[#e6e6e6] text-black text-xs outline-none rounded"
                            placeholder="••••••••"
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full py-3 mt-4 text-light-white text-sm border border-amber-500 bg-moody-blue font-bold hover:bg-light-gray hover:text-black transition-colors disabled:opacity-50"
                    >
                        {loading ? "Processing..." : (isLogin ? "Sign In" : "Sign Up")}
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <button 
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError(null);
                            setMessage(null);
                        }}
                        className="text-xs text-blue-periwinkle hover:text-white transition-colors font-mono"
                    >
                        {isLogin ? "Need an account? Sign Up" : "Already have an account? Sign In"}
                    </button>
                </div>
            </div>
        </div>
    )
}