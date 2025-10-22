import React, { createContext, useContext, useState, useEffect } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { autoSync } from '@/lib/measurements';
import { profileDB, UserProfile as ProfileType, syncProfileToCloud } from '@/lib/profile';

interface UserProfile {
  id: string;
  email: string;
  profilePhoto?: string;
  weightUnit: 'kg' | 'lbs';
  isPremium: boolean;
  hasCompletedOnboarding: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user || null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user || null);
      if (session?.user) {
        loadProfile(session.user.id);
        // Auto-sync measurements on auth state change
        try {
          await autoSync(session.user.id);
          console.log('Auto-sync completed on auth state change');
        } catch (error) {
          console.error('Auto-sync failed:', error);
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      const profileData = await profileDB.getOrCreate(userId);
      
      if (profileData) {
        const userProfile: UserProfile = {
          id: profileData.id,
          email: user?.email || '',
          profilePhoto: profileData.profilePhoto,
          weightUnit: profileData.weightUnit,
          isPremium: profileData.isPremium,
          hasCompletedOnboarding: profileData.hasCompletedOnboarding,
        };
        setProfile(userProfile);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user || !profile) return;

    const updatedProfile = { ...profile, ...updates };
    setProfile(updatedProfile);
    
    await profileDB.update(profile.id, updates);
    
    const fullProfile: ProfileType = {
      id: profile.id,
      userId: user.id,
      profilePhoto: updatedProfile.profilePhoto,
      weightUnit: updatedProfile.weightUnit,
      isPremium: updatedProfile.isPremium,
      hasCompletedOnboarding: updatedProfile.hasCompletedOnboarding,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    
    await syncProfileToCloud(fullProfile);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, loading, signIn, signUp, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
