import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { isLandingMode } from '@/lib/appMode';

interface Profile {
  id: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  location: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: 'client' | 'tasker' | 'admin';
  rating: number | null;
  total_reviews: number | null;
  user_type: string | null;
  kyc_status: 'unverified' | 'pending' | 'verified' | null;
  tradesafe_token_id: string | null;
}

type ProfileStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileStatus: ProfileStatus;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (data: SignUpData) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  retryProfileLoad: () => Promise<void>;
}

interface SignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  location: string;
  userType: string;
  role: 'client' | 'tasker';
  referralCode?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Helper to clear Supabase auth from localStorage
const clearSupabaseLocalStorage = () => {
  // Clear all Supabase auth keys for this project
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.startsWith('sb-') || key.includes('supabase'))) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach(key => localStorage.removeItem(key));
};

// Helper to clear service worker caches on logout
const clearServiceWorkerCaches = async () => {
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      // Clear caches that might contain user-sensitive data
      const cachesToClear = cacheNames.filter(name => 
        name.includes('supabase') || 
        name.includes('api') || 
        name.includes('runtime') ||
        name.includes('workbox')
      );
      await Promise.all(cachesToClear.map(name => caches.delete(name)));
      console.log('[Auth] Cleared SW caches:', cachesToClear);
    } catch (error) {
      console.error('[Auth] Failed to clear SW caches:', error);
    }
  }
};

// Null auth context for landing mode - no session checks, no auth operations
const nullAuthContext: AuthContextType = {
  user: null,
  session: null,
  profile: null,
  loading: false,
  profileStatus: 'idle',
  profileError: null,
  signIn: async () => ({ error: { message: 'Auth disabled in landing mode' } }),
  signUp: async () => ({ error: { message: 'Auth disabled in landing mode' } }),
  signOut: async () => {},
  retryProfileLoad: async () => {},
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // Landing mode: Skip all auth - public pages only, no session checks
  if (isLandingMode) {
    return (
      <AuthContext.Provider value={nullAuthContext}>
        {children}
      </AuthContext.Provider>
    );
  }

  return <AuthProviderInternal>{children}</AuthProviderInternal>;
};

// Internal provider with full auth logic (used for app and admin modes)
const AuthProviderInternal = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loadProfile = useCallback(async (userId: string): Promise<boolean> => {
    setProfileStatus('loading');
    setProfileError(null);
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error loading profile:', error);
        setProfileStatus('error');
        setProfileError(error.message || 'Failed to load profile');
        setProfile(null);
        return false;
      }
      
      setProfile(data);
      setProfileStatus('loaded');
      setProfileError(null);
      return true;
    } catch (error: any) {
      console.error('Error loading profile:', error);
      setProfileStatus('error');
      setProfileError(error.message || 'Failed to load profile');
      setProfile(null);
      return false;
    }
  }, []);

  const clearAuthState = useCallback(() => {
    setUser(null);
    setSession(null);
    setProfile(null);
    setProfileStatus('idle');
    setProfileError(null);
    setLoading(false);
    queryClient.clear();
  }, [queryClient]);

  const retryProfileLoad = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Try to refresh the session first
      const { data: { session: refreshedSession } } = await supabase.auth.refreshSession();
      
      if (refreshedSession?.user) {
        await loadProfile(refreshedSession.user.id);
      } else {
        // Session refresh failed, force sign out
        await signOutInternal();
        toast({
          title: 'Session expired',
          description: 'Please sign in again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Failed to retry profile load:', error);
    } finally {
      setLoading(false);
    }
  }, [user, loadProfile, toast]);

  // Internal signOut that doesn't show toast (used for session recovery)
  const signOutInternal = useCallback(async () => {
    // Clear app state immediately (local-first logout)
    clearAuthState();
    
    try {
      // Use local scope to ensure logout works even with network issues
      await supabase.auth.signOut({ scope: 'local' });
    } catch (error) {
      console.error('Supabase signOut error (continuing anyway):', error);
    }
    
    // Forcefully clear localStorage as safety net for PWAs
    clearSupabaseLocalStorage();
  }, [clearAuthState]);

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('[Auth] Event:', event);
        
        // Handle token refresh failure - common in PWAs with stale tokens
        if (event === 'TOKEN_REFRESHED' && !session) {
          console.log('[Auth] Token refresh produced no session, treating as signed out');
          clearAuthState();
          clearSupabaseLocalStorage();
          return;
        }
        
        // Handle explicit sign out
        if (event === 'SIGNED_OUT') {
          clearAuthState();
          return;
        }
        
        // Handle sign in
        if (event === 'SIGNED_IN' && session?.user) {
          setSession(session);
          setUser(session.user);
          setLoading(true);
          
          // Defer profile load to avoid deadlock
          setTimeout(() => {
            loadProfile(session.user.id).finally(() => setLoading(false));
          }, 0);
          return;
        }
        
        // Handle token refresh success
        if (event === 'TOKEN_REFRESHED' && session?.user) {
          setSession(session);
          setUser(session.user);
          return;
        }
        
        // Default: update session state
        setSession(session);
        setUser(session?.user ?? null);
        
        if (!session?.user) {
          setProfile(null);
          setProfileStatus('idle');
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('[Auth] getSession error:', error);
        // Clear invalid session state
        clearAuthState();
        clearSupabaseLocalStorage();
        return;
      }
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        loadProfile(session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [queryClient, loadProfile, clearAuthState]);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        toast({
          title: 'Login failed',
          description: error.message,
          variant: 'destructive',
        });
      }
      
      return { error };
    } catch (error: any) {
      toast({
        title: 'Login failed',
        description: error.message,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signUp = async (data: SignUpData) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            first_name: data.firstName,
            last_name: data.lastName,
            phone: data.phone,
            location: data.location,
            user_type: data.userType,
            role: data.role,
            referral_code: data.referralCode,
          },
        },
      });

      if (error) {
        toast({
          title: 'Signup failed',
          description: error.message,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Success!',
          description: 'Please check your email to verify your account.',
        });
        
        // Process referral if code was provided
        if (data.referralCode && authData.user) {
          try {
            await supabase.rpc('process_referral', {
              p_referral_code: data.referralCode,
              p_referred_user_id: authData.user.id
            });
          } catch (refError) {
            console.error('Failed to process referral:', refError);
          }
        }
      }

      return { error };
    } catch (error: any) {
      toast({
        title: 'Signup failed',
        description: error.message,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signOut = async () => {
    try {
      // Clear ALL React Query cache first to prevent stale data
      queryClient.clear();
      
      // Clear local state immediately (local-first logout)
      setUser(null);
      setSession(null);
      setProfile(null);
      setProfileStatus('idle');
      setProfileError(null);
      
      // Use local scope for reliable logout in PWAs
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      
      // Forcefully clear localStorage as safety net
      clearSupabaseLocalStorage();
      
      // Clear service worker caches for robust PWA logout
      await clearServiceWorkerCaches();
      
      if (error) {
        console.error('Sign out error (continuing anyway):', error);
      }
      
      toast({
        title: 'Signed out',
        description: 'You have been successfully signed out.',
      });
    } catch (error: any) {
      // Even if there's an error, ensure local state is cleared
      clearSupabaseLocalStorage();
      await clearServiceWorkerCaches();
      
      toast({
        title: 'Signed out',
        description: 'You have been signed out.',
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        profileStatus,
        profileError,
        signIn,
        signUp,
        signOut,
        retryProfileLoad,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
