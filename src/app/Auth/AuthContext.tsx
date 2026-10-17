import React, { createContext, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../../api/Supabase";

type UserTier = 'free' | 'pro';

interface UserProfile {
    id: string;
    username: string;
    tier: UserTier;
}

const bgColors = [
  'bg-red-500',
  'bg-blue-500',
  'bg-green-500',
  'bg-yellow-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-indigo-500',
  'bg-teal-500',
];

interface AuthContextType {
    session: Session | null;
    user: User | null;
    profile: UserProfile | null;
    isLoading: boolean;
    tempColor: string | "";
}

const AuthContext = createContext<AuthContextType>({
    session: null,
    user: null,
    profile: null,
    isLoading: false,
    tempColor: ""
})

export const AuthProvider = ({children}: {children: React.ReactNode}) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [tempColor, setTempColor] = useState<string>("");

    const fetchProfile = async (userId: string) => {
        try {
            const {data, error} = await supabase.from('profiles')
                .select("*")
                .eq('id', userId)
                .single();

            if (error) throw error;
            if (data) setProfile(data as UserProfile);

        }catch (error) {
            console.error("Failed to fetch profile:", error);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        let isMounted = true;

        console.log("isLoading: ", isLoading);
        const initiializeAuth = async () => {
            try {
                const {data: {session}, error} = await supabase.auth.getSession();

                if (error) throw error;

                if (isMounted) {
                    setSession(session);
                    setUser(session?.user ?? null);
                    if (session?.user) {
                        fetchProfile(session.user.id);
                    } else {
                        setIsLoading(false);
                    }
                }
            } catch (error) {
                console.error("Auth Initialization Error:", error);
                if (isMounted) setIsLoading(false);
            }
        }

        initiializeAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, newSession) => {
                if (!isMounted) return;
                
                setSession(newSession);
                setUser(newSession?.user ?? null);
                
                if (newSession?.user) {
                    await fetchProfile(newSession.user.id);
                } else {
                    setProfile(null);
                    setIsLoading(false);
                }
            }
        );

        console.log("isLoading: ", isLoading)
        setTempColor(bgColors[Math.floor(Math.random() * bgColors.length)]);

        return () => {
            isMounted = false;
            subscription.unsubscribe()
        };
    }, []);

    return (
        <AuthContext.Provider value={{session, user, profile, isLoading, tempColor}}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext);