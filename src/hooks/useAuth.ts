import { useState, useEffect, useCallback, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface UserProfile {
  id: string;
  display_name: string;
  bio?: string;
  avatar_url: string;
  role: 'admin' | 'editor' | 'author';
  created_at: string;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const userRef = useRef<User | null>(null);

  const fetchProfile = useCallback(async (userId: string) => {
    console.log('Fetching profile for user:', userId);
    
    // Prevent multiple simultaneous profile fetches
    if (!userId) return;
    
    console.log('Profile fetch starting, loading state:', loading);
    
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        // Profile doesn't exist, create one
        console.log('Creating new profile for user:', userId);
        
        // First check if user exists in auth.users
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          console.error('User not found in auth.users:', userError);
          throw new Error('User authentication failed');
        }
        
        // Check if this user should be an admin (you can customize this logic)
        const shouldBeAdmin = user.email === 'admin@example.com' || user.email?.includes('admin');
        
        const { data: newProfile, error: insertError } = await supabase
          .from('user_profiles')
          .insert([
            {
              id: userId,
              display_name: user.email?.split('@')[0] || 'User',
              role: shouldBeAdmin ? 'admin' : 'author'
            }
          ])
          .select()
          .single();

        if (insertError) {
          console.error('Profile creation failed:', insertError);
          setError('Failed to create user profile');
          return;
        }
        
        console.log('Profile created successfully:', newProfile);
        setProfile(newProfile);
      } else if (error) {
        console.error('Profile fetch error:', error);
        setError('Failed to load user profile');
        return;
      } else {
        console.log('Profile loaded successfully:', data);
        setProfile(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load profile';
      setError(errorMessage);
    } finally {
      // Always set loading to false after profile fetch completes
      console.log('Profile fetch completed, setting loading to false');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Prevent multiple initializations
    if (initialized) return;
    
    // Get initial session first
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Initial session:', session?.user?.id);
        
        if (session?.user) {
          setUser(session.user);
          userRef.current = session.user;
          await fetchProfile(session.user.id);
        }
      } catch (error) {
        console.error('Error getting initial session:', error);
      } finally {
        console.log('Initial auth setup completed');
        setLoading(false);
        setInitialized(true);
      }
    };

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id);
        
        // Only update if the user state actually changed and we're initialized
        if (session?.user?.id !== userRef.current?.id && initialized) {
          console.log('Auth state change detected:', {
            newUser: session?.user?.id,
            currentUser: userRef.current?.id,
            event
          });
          
          setUser(session?.user ?? null);
          userRef.current = session?.user ?? null;
          setError(null);
          if (session?.user) {
            console.log('Fetching profile for auth state change');
            setLoading(true); // Set loading while fetching profile
            await fetchProfile(session.user.id);
          } else {
            setProfile(null);
            setLoading(false);
          }
        }
      }
    );

    // Add a timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      console.log('Auth initialization timeout, forcing loading to false');
      setLoading(false);
      setInitialized(true);
    }, 10000); // 10 second timeout

    initializeAuth();

    return () => {
      console.log('Cleaning up auth effect');
      clearTimeout(timeoutId);
      subscription.unsubscribe();
      setInitialized(false);
    };
  }, [fetchProfile, initialized])

  const signIn = async (email: string, password: string) => {
    console.log('Attempting sign in for:', email);
    setError(null);
    setLoading(true); // Set loading during sign in
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      console.error('Sign in error:', error);
      setLoading(false); // Stop loading on error
    } else {
      console.log('Sign in successful for user:', data.user?.id);
      // Loading will be set to false by the auth state change listener
    }
    
    return { data, error };
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    console.log('Attempting sign up for:', email);
    setError(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (data.user && !error) {
      try {
        console.log('Creating profile for new user:', data.user.id);
        await supabase.from('user_profiles').insert([
          {
            id: data.user.id,
            display_name: displayName,
            role: 'author'
          }
        ]);
        console.log('Profile created during signup');
      } catch (profileError) {
        console.error('Error creating profile during signup:', profileError);
      }
    } else if (error) {
      console.error('Sign up error:', error);
    }

    return { data, error };
  };

  const signOut = async () => {
    console.log('Signing out user');
    setError(null);
    setProfile(null);
    setUser(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Sign out error:', error);
    }
    return { error };
  };

  // Temporary function to promote user to admin (remove this in production)
  const promoteToAdmin = async () => {
    if (!user) return;
    
    try {
      console.log('Promoting user to admin:', user.id);
      const { error } = await supabase
        .from('user_profiles')
        .update({ role: 'admin' })
        .eq('id', user.id);

      if (error) throw error;

      // Refresh the profile
      console.log('Profile updated, refreshing...');
      await fetchProfile(user.id);
      console.log('User promoted to admin successfully');
    } catch (error) {
      console.error('Error promoting user to admin:', error);
    }
  };

  // Add debugging for role-based access
  const isAdmin = profile?.role === 'admin';
  const isEditor = profile?.role === 'admin' || profile?.role === 'editor';
  
  console.log('Auth state:', {
    user: user?.id,
    profile: profile?.id,
    profileRole: profile?.role,
    isAdmin,
    isEditor,
    loading,
    initialized
  });

  return {
    user,
    profile,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    promoteToAdmin, // Temporary - remove in production
    isAdmin,
    isEditor,
  };
}