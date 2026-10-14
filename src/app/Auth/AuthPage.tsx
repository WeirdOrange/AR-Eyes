import { useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";

export default function AuthenticationPage () {
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from?.pathname || "/dashboard";
    const [isLogin, setIsLogin] = useState(true);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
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

                navigate(from, {replace: true});
            } else {
                if (password === confirmPassword) return setError("Both password must be the same.")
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
        <div className="w-dvw h-dvh relative bg-white overflow-hidden flex">
            <div className="absolute w-92 h-108 bg-dark-black rounded-xl rotate-[-16deg] -bottom-20 -left-10"></div>
            <div className="absolute w-92 h-108 bg-trendy-blue rounded-xl rotate-[-16deg] -top-10 -left-10"></div>
            <div className="absolute w-92 h-108 bg-soft-purple rounded-xl rotate-[-150deg] -top-10 left-52"></div>
            <div className="absolute w-92 h-108 bg-soft-purple rounded-xl rotate-[-30deg] -bottom-40 left-72"></div>
            <div className="absolute w-92 h-108 bg-trendy-blue rounded-xl rotate-[-170deg] bottom-10 left-52"></div>
            <div className="absolute w-92 h-108 bg-blue-periwinkle rounded-xl rotate-[-16deg] top-32 -left-10"></div>
            <div className="absolute w-120 h-88 bg-soft-purple rounded-xl rotate-[-16deg] opacity-10 -top-30 right-50"></div>
            <div className="absolute w-42 h-68 bg-blue-300 rounded-xl rotate-12 bottom-20 right-8"></div>
            <div className="absolute w-36 h-40 bg-purple-400 rounded-xl rotate-80 bottom-4 right-84"></div>

            <div className={`flex flex-col min-w-125 w-[48%] h-fit ml-auto z-20 self-center ${isLogin ? " top-24 h-[73%]" : "top-20 h-[80%"} bg-white rounded-3xl shadow-2xl mr-16`}>

                <div className="p-8 pr-16 text-right justify-start">
                    {isLogin ? (
                        <>
                        <span className="text-black text-6xl font-semibold font-['Barlow_Condensed']">
                            GLAD TO SEE YOU<br/> IN</span>
                        <span className="text-violet-400 text-6xl font-semibold font-['Barlow_Condensed']"> AR-EYES</span>
                        </>
                    ): (
                        <>
                        <span className="text-black text-6xl font-semibold font-['Barlow_Condensed']">
                            Start YOUR JOURNEY<br/> WITH</span>
                        <span className="text-violet-400 text-6xl font-semibold font-['Barlow_Condensed']"> AR-EYES</span>
                        </>
                    )}
                </div>
                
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

                <div className="w-[60%] self-end mr-16">
                    <form onSubmit={handleAuth}>
                        {!isLogin && (
                            <>
                            <div className="text-left justify-start text-black text-xs font-light font-dm pb-2">Username</div>
                            <input 
                                type="text" 
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required={!isLogin}
                                className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                                placeholder="John Doe"
                            />
                            </>
                        )}

                        <div className="text-left justify-start text-black text-xs font-light font-dm pb-2">Email</div>
                        <input 
                            type="email" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                            placeholder="you@example.com"
                        />

                        <div className="text-left justify-start text-black text-xs font-light font-dm pb-2">Password</div>
                        <input 
                            type="password" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                            placeholder="••••••••"
                        />
                        
                        {!isLogin && (
                            <>
                            <div className="text-left justify-start text-black text-xs font-light font-dm pb-2">Confirm Password</div>
                            <input 
                                type="password" 
                                value={password}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                minLength={6}
                                className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                                placeholder="••••••••"
                            />
                            </>
                        )}
            
                        <div className="justify-self-end mt-4">
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="w-32 h-8 bg-violet-200 rounded-lg text-sm text-dark-blue shadow-lg hover:bg-purple"
                            >
                                {loading ? "Processing..." : (isLogin ? "Sign In" : "Sign Up")}
                            </button>
                        </div>
                    </form>
                    
                    <div className="justify-self-end mt-4">
                        <button className="justify-start text-black text-xs text-right hover:bg-red-400 p-2 pl-8 -mr-2 mb-4 rounded">Forgot Password?</button> 
                    </div>
                </div>

                <div className="justify-self-start mt-auto pb-2 pl-4 mb-1 text-left"
                    onClick={() => {
                        setIsLogin(!isLogin);
                        setError(null);
                        setMessage(null);
                    }}
                >
                    <button className="text-black text-xs font-dm mt-auto hover:bg-red-400 p-2 rounded">New Here?  Sign Up</button>
                </div>

            </div>
            
        </div>
    )
}