'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, readUser, setSession } from '../lib/api';
import { supabase, supabaseEnabled } from '../lib/supabase';

const AuthContext = createContext(null);

const friendly = (message = '') => {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return 'Email or password is not correct.';
  if (text.includes('email not confirmed')) return 'Confirm your email first. Check your inbox.';
  if (text.includes('already registered')) return 'An account with this email already exists.';
  if (text.includes('password should be')) return 'Password must have at least 6 characters.';
  return message || 'Something went wrong.';
};

const profileFromSession = (sessionUser) => {
  const meta = sessionUser?.user_metadata || {};
  const email = sessionUser?.email || '';
  return {
    id: sessionUser?.id,
    name: meta.name || meta.full_name || email.split('@')[0] || 'Member',
    email,
    role: meta.role || 'COMMUNITY',
    headline: meta.headline || null,
  };
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Store the token first, then read the profile row from our database.
  const loadProfile = useCallback(async (token, fallback) => {
    setSession(token, fallback);
    try {
      const data = await api('/auth/me');
      setSession(token, data.user);
      setUser(data.user);
      return data.user;
    } catch {
      setUser(fallback);
      return fallback;
    }
  }, []);

  useEffect(() => {
    if (!supabaseEnabled) {
      const stored = readUser();
      if (stored) setUser(stored);
      setReady(true);
      return undefined;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        loadProfile(data.session.access_token, profileFromSession(data.session.user)).finally(() =>
          setReady(true),
        );
      } else {
        setReady(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT' || !session) {
        clearSession();
        setUser(null);
        return;
      }
      if (event === 'TOKEN_REFRESHED') {
        setSession(session.access_token, readUser());
        return;
      }
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'USER_UPDATED') {
        loadProfile(session.access_token, profileFromSession(session.user));
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const login = useCallback(
    async (email, password) => {
      if (supabaseEnabled) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(friendly(error.message));
        return loadProfile(data.session.access_token, profileFromSession(data.user));
      }
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      setSession(data.token, data.user);
      setUser(data.user);
      return data.user;
    },
    [loadProfile],
  );

  const register = useCallback(
    async (payload) => {
      if (supabaseEnabled) {
        const { data, error } = await supabase.auth.signUp({
          email: payload.email,
          password: payload.password,
          options: {
            data: {
              name: payload.name,
              role: payload.role || 'COMMUNITY',
              headline: payload.headline || null,
            },
          },
        });
        if (error) throw new Error(friendly(error.message));
        if (!data.session) return null; // email confirmation is switched on
        return loadProfile(data.session.access_token, profileFromSession(data.user));
      }
      const data = await api('/auth/register', { method: 'POST', body: payload, auth: false });
      setSession(data.token, data.user);
      setUser(data.user);
      return data.user;
    },
    [loadProfile],
  );

  const refresh = useCallback(async () => {
    try {
      const data = await api('/auth/me');
      setSession(null, data.user);
      setUser(data.user);
    } catch {
      /* stay with the stored session */
    }
  }, []);

  const logout = useCallback(async () => {
    if (supabaseEnabled) {
      try {
        await supabase.auth.signOut();
      } catch {
        /* ignore network errors on sign out */
      }
    }
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, register, logout, refresh, provider: supabaseEnabled ? 'supabase' : 'local' }),
    [user, ready, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
