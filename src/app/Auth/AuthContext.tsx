import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../../api/Supabase";

type UserTier = 'free' | 'pro';

export interface UserProfile {
    id: string;
    tier: UserTier;
    name: string | null;
    description: string | null;
    avatar_url?: string | null;
    is_onboarded: boolean | null;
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
    profileError: boolean;
    refreshProfile: () => Promise<void>;
    tempColor: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({children}: {children: React.ReactNode}) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [profileError, setProfileError] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [tempColor] = useState<string>(() => bgColors[Math.floor(Math.random() * bgColors.length)]);

    const profileFor = useRef<string | null>(null);
    const sessionApplied = useRef<boolean>(null);

    const fetchProfile = useCallback(async (userId: string) => {
        try {
            const {data, error} = await supabase.from('profiles')
                .select("*")
                .eq('id', userId)
                .maybeSingle();

            if (profileFor.current !== userId) return; // Sign Out

            if (error) {
                console.error("Failed to fetch profile: ", error);
                setProfile(null);
                setProfileError(true);
            } else {
                setProfile((data as UserProfile | null) ?? null);
                setProfileError(false);
            }

        }catch (error) {
            if (profileFor.current !== userId) return;
            console.error("Failed to fetch profile:", error);
            setProfile(null);
            setProfileError(true);

        } finally {
            if (profileFor.current === userId) setIsLoading(false);
        }
    }, []);

    const applySession = useCallback((next: Session | null) => {
        sessionApplied.current = true;
        setSession(next);
        setUser(next?.user ?? null);

        if (!next?.user) {
            profileFor.current = null;
            setProfile(null);
            setProfileError(false);
            setIsLoading(false);
            return;
        }

        if (profileFor.current === next.user.id) return;

        profileFor.current = next.user.id;
        setIsLoading(true);

        const userId = next.user.id;
        setTimeout(() => {void fetchProfile(userId);}, 0);
    }, [fetchProfile]);

    const refreshProfile = useCallback(async () => {
        const id = profileFor.current;
        if (id) await fetchProfile(id);
    }, [fetchProfile]);

    useEffect(() => {
        let isMounted = true;

        const {data: {subscription}} = supabase.auth.onAuthStateChange((_event, newSession) => {
            if (isMounted) applySession(newSession)
        });

        // Fallback
        supabase.auth.getSession()
            .then(({ data: { session: current } }) => {
                if (isMounted && !sessionApplied.current) applySession(current);
            })
            .catch((error) => {
                console.error("Auth Initialization Error:", error);
                if (isMounted) setIsLoading(false);
            })

        return () => {
            isMounted = false;
            subscription.unsubscribe()
        };
    }, [applySession]);

    return (
        <AuthContext.Provider value={{session, user, profile, isLoading, profileError, refreshProfile, tempColor}}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = (): AuthContextType => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>. Wrap your app (App.tsx or main.tsx) in it.");
    return ctx;
};