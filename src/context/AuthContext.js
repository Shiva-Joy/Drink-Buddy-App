import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await api.getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      // User has a token — trust it immediately so they don't see login screen
      setIsAuthenticated(true);
      setLoading(false);

      // Then verify with backend in background (non-blocking)
      try {
        const data = await api.getMe();
        if (data?.user) {
          setUser(data.user);
        } else {
          // Token invalid — force logout
          setIsAuthenticated(false);
          setUser(null);
          await api.clearTokens().catch(() => {});
        }
      } catch (e) {
        console.log('[Auth] Background check failed:', e?.message || e);
        // DON'T clear tokens on network error — user stays logged in
        // Only clear if we got a 401 (unauthorized)
        if (e?.status === 401) {
          setIsAuthenticated(false);
          setUser(null);
          await api.clearTokens().catch(() => {});
        }
      }
    } catch (e) {
      console.log('[Auth] Token read failed:', e?.message || e);
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const data = await api.login(email, password);
    if (data.user) {
      setUser(data.user);
      setIsAuthenticated(true);
    }
    return data;
  };

  const register = async (userData) => {
    const data = await api.register(userData);
    // After registration, email verification is required before login
    // so we do NOT set user/isAuthenticated here — user must verify email first
    // (If backend somehow returns tokens directly, handle that edge case)
    if (data.user && data.accessToken) {
      setUser(data.user);
      setIsAuthenticated(true);
    }
    return data;
  };

  const logout = async () => {
    // Always clear state first so user sees logout immediately
    setUser(null);
    setIsAuthenticated(false);
    // Then try to clean up on backend (non-blocking)
    try { await api.logout(); } catch (e) {
      console.warn('[Auth] Logout cleanup failed:', e?.message);
    }
  };

  const refreshUser = async () => {
    try {
      const data = await api.getMe();
      if (data.user) {
        setUser(data.user);
      }
    } catch (e) {
      console.warn('[Auth] refreshUser failed:', e?.message);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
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

export default AuthContext;
