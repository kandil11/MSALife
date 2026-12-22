'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthUser, UserRole } from '@/lib/types';
import { API_GATEWAY_URL } from '@/lib/api';

interface AuthContextValue {
  ready: boolean;
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: (idToken: string) => Promise<{ ok: boolean; error?: string }>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    studentId: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  ready: false,
  user: null,
  token: null,
  login: async () => ({ ok: false }),
  loginWithGoogle: async () => ({ ok: false }),
  register: async () => ({ ok: false }),
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = window.localStorage.getItem('msa-life-token');
    const savedUser = window.localStorage.getItem('msa-life-user');
    if (savedToken && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        setToken(savedToken);
      } catch {
        window.localStorage.removeItem('msa-life-user');
      }
    }
    setReady(true);
  }, []);

  const persistSession = (nextUser: AuthUser, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    window.localStorage.setItem('msa-life-token', nextToken);
    window.localStorage.setItem('msa-life-user', JSON.stringify(nextUser));
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
        return { ok: false, error: msg || 'Invalid email or password' };
      }
      persistSession(json.data.user, json.data.accessToken);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect right now. Please try again in a moment.' };
    }
  };

  const register = async (input: {
    name: string;
    email: string;
    password: string;
    studentId: string;
    role: UserRole;
  }) => {
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
        return { ok: false, error: msg || 'Registration failed' };
      }
      persistSession(json.data.user, json.data.accessToken);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect right now. Please try again in a moment.' };
    }
  };

  const loginWithGoogle = async (idToken: string) => {
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
        return { ok: false, error: msg || 'Google sign-in failed' };
      }
      persistSession(json.data.user, json.data.accessToken);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach MSA Life authentication right now.' };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    window.localStorage.removeItem('msa-life-token');
    window.localStorage.removeItem('msa-life-user');
  };

  return (
    <AuthContext.Provider value={{ ready, user, token, login, loginWithGoogle, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
