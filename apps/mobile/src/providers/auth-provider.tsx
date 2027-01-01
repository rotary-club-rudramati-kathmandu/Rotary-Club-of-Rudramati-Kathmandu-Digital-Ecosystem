import type { Session, User } from '@supabase/supabase-js';
import { memberProfileSchema, type MemberProfile } from '@rotary/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from '@/lib/supabase';

export type AccessKind =
  | 'loading'
  | 'unauthenticated'
  | 'pending'
  | 'rejected'
  | 'revoked'
  | 'missing'
  | 'active'
  | 'error';

type AuthContextValue = {
  loading: boolean;
  access: AccessKind;
  session: Session | null;
  user: User | null;
  profile: MemberProfile | null;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<{ error?: string }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [access, setAccess] = useState<AccessKind>('loading');

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setProfileError(null);
      setAccess('unauthenticated');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('member_profiles')
        .select('id,email,display_name,role,status,created_at,updated_at,approved_at')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        setProfile(null);
        setProfileError(error.message);
        setAccess('error');
        return;
      }
      if (!data) {
        setProfile(null);
        setProfileError(null);
        setAccess('missing');
        return;
      }
      const parsed = memberProfileSchema.safeParse(data);
      if (!parsed.success) {
        setProfile(null);
        setProfileError('The membership profile has an unexpected shape.');
        setAccess('error');
        return;
      }
      setProfile(parsed.data);
      setProfileError(null);
      setAccess(parsed.data.status);
    } catch (error) {
      setProfile(null);
      setProfileError(error instanceof Error ? error.message : 'Unable to load profile.');
      setAccess('error');
    }
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        setSession(data.session);
        await loadProfile(data.session?.user ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadProfile(nextSession?.user ?? null).finally(() => setLoading(false));
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await loadProfile(data.user ?? null);
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        return { error: error.message || 'Sign in failed.' };
      }
      setSession(data.session);
      setLoading(true);
      await loadProfile(data.user);
      setLoading(false);
      return {};
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setAccess('unauthenticated');
  }, []);

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!session?.user) return { error: 'You are not signed in.' };
      const trimmed = name.trim();
      if (trimmed.length < 1 || trimmed.length > 120) {
        return { error: 'Enter a display name between 1 and 120 characters.' };
      }
      const { error } = await supabase
        .from('member_profiles')
        .update({ display_name: trimmed })
        .eq('id', session.user.id);
      if (error) return { error: 'Your profile could not be updated.' };
      await refreshProfile();
      return {};
    },
    [refreshProfile, session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      access,
      session,
      user: session?.user ?? null,
      profile,
      profileError,
      signIn,
      signOut,
      refreshProfile,
      updateDisplayName,
    }),
    [
      loading,
      access,
      session,
      profile,
      profileError,
      signIn,
      signOut,
      refreshProfile,
      updateDisplayName,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
