import { useEffect, useState, type SyntheticEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../../api/Supabase";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { useAuth } from "./AuthContext";
import { pathFromState } from "./AuthRedirect";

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

export default function AuthenticationPage () {
    const navigate = useNavigate();
    const location = useLocation();
    const from = pathFromState(location.state, "/");
    const { user, isLoading: authLoading } = useAuth();

    useEffect(() => {
        if (!authLoading && user) navigate(from, { replace: true });
    }, [authLoading, user, from, navigate]);

    const [isLogin, setIsLogin] = useState(true);
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [isMagicLogin, setIsMagicLogin] = useState(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
    const [fullName, setFullName] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    const isAllPassed = passwordRules.every((rule) => rule.test(password));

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
                if (password !== confirmPassword) return setError("Both password must be the same.")
                const {data, error} = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        },
                        emailRedirectTo: `${window.location.origin}/onboarding`,
                    }
                });
                if (error) throw error;

                if (data.user && !data.session) {
                    setMessage("Registration successful! Please check your email to verify your account.");
                    setIsLogin(true)
                }
            }
        } catch (error: any) {
            setError(error.message || "An error occurred during authentication.");
        } finally {
            setLoading(false);
        }
    };

    const handleMagicLinkLogin = async (e: SyntheticEvent) => {
        e.preventDefault();
        if (!email) return setError("Please enter your email first to send a magic link.");

        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            const {error} = await supabase.auth.signInWithOtp({
                email,
                options: {
                    emailRedirectTo: `${window.location.origin}/onboarding`
                },
            });
            if (error) throw error;
            setMessage("Magic link sent! Check your email to log in.");

        } catch (error: any) {
            setError(error.message || "Failed to send magic link.");
        } finally {
            setLoading(false);
        }
    }

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError(null);
        try {
            const {error} = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/onboarding`,
                },
            });
            if (error) throw error;
        } catch (error: any) {
            setError(error.message || "An error occurred with Google login.");
            setLoading(false);
        }
    }

    const handleLeaveForgotPassword = () => {
        setIsForgotPassword(false);
        setIsLogin(true);
    }

    const handleForgotPassword = async () => {
        if (!email) {
            return setError("Please enter your email address first");
        }

        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            const {error} = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/update-password`,
            });
            if (error) throw error;
            
            setMessage("Password reset instructions have been sent to your email.");

        } catch (error: any) {
            setError(error.message || "Failed to send reset email.");
        } finally {
            setLoading(false);
        }
    }

    const handleSubmit = (e: SyntheticEvent) => {
        if (isForgotPassword) return handleForgotPassword(e);
        if (isMagicLogin) return handleMagicLinkLogin(e);
        return handleAuth(e);
    }
    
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

            <div className={`flex flex-col min-w-80 md:min-w-125 md:w-[50%] h-fit ml-auto mr-auto z-20 self-center ${isLogin ? " top-24 h-[73%]" : "top-20 h-[80%"} bg-white rounded-3xl shadow-2xl md:mr-16`}>

                <div className="p-4 pl-8 pr-8 pt-6 md:p-8 md:pr-16 md:text-right justify-start">
                    {isLogin && !isForgotPassword ? (
                        <>
                        <span className="text-black text-3xl md:text-6xl font-semibold font-['Barlow_Condensed']">
                            GLAD TO SEE YOU<br/> IN</span>
                        <span className="text-violet-400 text-3xl md:text-6xl font-semibold font-['Barlow_Condensed']"> AR-EYES</span>
                        </>
                    ): (
                        <>
                        <span className="text-black text-3xl md:text-6xl font-semibold font-['Barlow_Condensed']">
                            Start YOUR JOURNEY<br/> WITH</span>
                        <span className="text-violet-400 text-3xl md:text-6xl font-semibold font-['Barlow_Condensed']"> AR-EYES</span>
                        </>
                    )}
                </div>
                
                {error && (
                    <div className="mb-4 p-3 bg-red-900/50 border border-red-500 text-red-200 text-sm rounded">
                        {error}
                    </div>
                )}
                {!isAllPassed && (
                    <div className="mb-4 p-3 bg-red-900/50 border border-red-500 text-red-200 text-sm rounded">
                        {isAllPassed ? "" : "Password does not meet the requirements."}
                    </div>
                )}
                
                {message && (
                    <div className="mb-4 p-3 bg-green-900/50 border border-green-500 text-green-200 text-sm rounded">
                        {message}
                    </div>
                )}

                <div className="w-[70%] md:w-[60%] self-center md:self-end md:mr-16">
                    <form onSubmit={handleAuth}>
                        {!isLogin && !isForgotPassword && !isMagicLogin && (
                            <>
                            <div className="text-left justify-start text-text text-[0.65rem] font-light font-dm">Username</div>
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

                        {(isForgotPassword || isMagicLogin) && (
                            <>
                            <div className="text-left justify-start text-text text-[0.65rem] font-light font-dm">Email</div>
                            <input 
                                type="email" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                                placeholder="you@example.com"
                            />
                            </>
                        )}

                        {!isForgotPassword && !isMagicLogin && (
                            <>
                            <div className="text-left justify-start text-text text-[0.65rem] font-light font-dm">Email</div>
                            <input 
                                type="email" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                                placeholder="you@example.com"
                            />

                            <div className="text-left justify-start text-text text-[0.65rem] font-light font-dm">Password</div>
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
                            
                            {!isLogin && !isMagicLogin && (
                                <>
                                <div className="text-left justify-start text-text text-[0.65rem] font-light font-dm">Confirm Password</div>
                                <div className="relative">
                                    <input 
                                        type={showConfirmPassword ? 'text' : 'password'} 
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        minLength={6}
                                        className="w-full h-8 p-2 text-black bg-white rounded-lg text-xs border-[0.50px] border-slate-500 mb-4"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 hover:text-gray-700"
                                    >
                                        {showConfirmPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>

                                <div className="space-y-1 text-sm">
                                    <p className="font-semibold text-gray-700">Password Requirements:</p>
                                    <ul className="space-y-1">
                                    {passwordRules.map((rule) => {
                                        const passed = rule.test(password);
                                        return (
                                        <li
                                            key={rule.id}
                                            className={`flex items-center gap-2 ${
                                            passed ? 'text-green-600' : 'text-gray-500'
                                            }`}
                                        >
                                            <span>{passed ? '✓' : '•'}</span>
                                            <span>{rule.label}</span>
                                        </li>
                                        );
                                    })}
                                    </ul>
                                </div>
                                </>
                            )}
                            </>
                        )}
                        
                        {!isForgotPassword && !isMagicLogin && isLogin && (
                            <div className="flex flex-col gap-3 md:mt-6">
                                <button 
                                    type="submit" 
                                    disabled={loading}
                                    className="w-full h-10 bg-violet-200 rounded-lg text-sm text-dark-blue shadow-md hover:bg-violet-300 transition-colors"
                                >
                                    {loading ? "Processing..." : "Sign In"}
                                </button>

                                <div className="flex items-center gap-2 my-2">
                                    <div className="h-px bg-slate-300 flex-1"></div>
                                    <span className="text-xs text-slate-500 font-light">OR</span>
                                    <div className="h-px bg-slate-300 flex-1"></div>
                                </div>
                                
                                {/* Magic Link Button */}
                                <button 
                                    type="button" 
                                    onClickCapture={() => setIsMagicLogin(true)}
                                    // onClick={handleMagicLinkLogin}
                                    disabled={loading}
                                    className="w-full h-10 border border-violet-300 text-violet-700 bg-transparent rounded-lg text-sm shadow-sm hover:bg-violet-50 transition-colors"
                                >
                                    Send Magic Link
                                </button>

                                {/* Google OAuth Button */}
                                <button 
                                    type="button" 
                                    onClick={handleGoogleLogin}
                                    disabled={loading}
                                    className="w-full h-10 border border-slate-300 text-slate-700 bg-white rounded-lg text-sm shadow-sm flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                                >
                                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                    </svg>
                                    Sign in with Google
                                </button>
                            </div>
                        )}

                        {!isForgotPassword && !isMagicLogin && !isLogin && (
                            <div className="flex flex-col gap-3 mt-6 mb-6">
                                <button 
                                    type="submit" 
                                    disabled={!isAllPassed || loading}
                                    className="w-full h-10 bg-violet-200 rounded-lg text-sm text-dark-blue shadow-md hover:bg-violet-300 transition-colors"
                                >
                                    {(loading) ? "Processing..." : "Sign In"}
                                </button>
                            </div>
                        )}

                        {isMagicLogin && (
                            <div className="flex flex-col gap-3 mt-6 mb-6">
                                <button 
                                    onClick={handleMagicLinkLogin}
                                    disabled={loading}
                                    className="w-full h-10 bg-violet-100 rounded-lg text-sm text-violet-700 shadow-md hover:bg-violet-300 transition-colors"
                                >
                                    Send Magic Link
                                </button>
                                <button 
                                    onClick={() => {
                                        setIsMagicLogin(false);
                                        setIsLogin(true);
                                    }}
                                    disabled={loading}
                                    className="w-[90%] h-8 flex bg-transparent items-center justify-center ml-auto mr-auto rounded-lg text-sm text-dark-blue hover:bg-blue-300 transition-colors"
                                >
                                    <ArrowLeftIcon className="h-full p-2.5"/> Back To Login
                                </button>
                            </div>
                        )}

                        {isForgotPassword && !isMagicLogin && (
                            <div className="flex flex-col gap-3 mt-6 mb-6">
                                <button 
                                    onClick={handleForgotPassword}
                                    disabled={loading}
                                    className="w-full h-10 bg-violet-200 rounded-lg text-sm text-dark-blue shadow-md hover:bg-violet-300 transition-colors"
                                >
                                    Submit
                                </button>
                                <button 
                                    onClick={handleLeaveForgotPassword}
                                    disabled={loading}
                                    className="w-[90%] h-8 flex bg-transparent items-center justify-center ml-auto mr-auto rounded-lg text-sm text-dark-blue hover:bg-blue-300 transition-colors"
                                >
                                    <ArrowLeftIcon className="h-full p-2.5"/> Back To Login
                                </button>
                            </div>
                        )}
                    </form>
                    
                    {!isForgotPassword && isLogin && (
                        <div className="justify-self-end mt-4">
                            <button 
                                type="button"
                                onClick={() => setIsForgotPassword(true)}
                                disabled={loading}
                                className="justify-start text-text text-[0.65rem] text-right hover:bg-blue-200 p-2 pl-8 -mr-2 rounded transition-colors disabled:opacity-50"
                            >
                                Forgot Password?
                            </button> 
                        </div>
                    )}
                    
                </div>

                <div className="justify-self-start mt-8 ml-2 pl-4 mb-1 text-left"
                    onClick={() => {
                        setIsLogin(!isLogin);
                        setError(null);
                        setMessage(null);
                    }}
                >
                    <button className="text-text text-[0.65rem] font-dm mt-auto hover:bg-light-purple p-2 rounded">{isLogin ? "New Here?  Sign Up" : "Already have an Account? Log in "}</button>
                </div>

            </div>
            
        </div>
    )
}