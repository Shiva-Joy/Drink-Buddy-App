import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();

    // When any API call gets an unrecoverable 401 (refresh token also invalid),
    // force an immediate logout so the user is taken back to the login screen.
    api.onSessionExpired(() => {
      setUser(null);
      setIsAuthenticated(false);
      api.clearTokens().catch(() => {});
    });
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
          try { require('../services/notifications').registerForPush(); } catch {}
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
      // Fire-and-forget push registration
      try { require('../services/notifications').registerForPush(); } catch {}
    }
    return data;
  };

  const googleLogin = async (accessToken, refreshToken) => {
    const data = await api.googleLogin(accessToken, refreshToken);
    if (data.user) {
      setUser(data.user);
      setIsAuthenticated(true);
      try { require('../services/notifications').registerForPush(); } catch {}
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
    // 1) Clear UI state immediately so the user sees logout right away
    setUser(null);
    setIsAuthenticated(false);

    // 2) Unregister this device's push token BEFORE clearing the auth token
    //    (the unregister endpoint needs auth). Skip in Expo Go — module crashes there.
    try {
      const Constants = require('expo-constants').default;
      const isExpoGo = Constants?.executionEnvironment === 'storeClient'
        || Constants?.appOwnership === 'expo';
      if (!isExpoGo) {
        const Notifications = require('expo-notifications');
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId;
        const tokenObj = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined
        );
        const token = tokenObj?.data;
        if (token) {
          await api.request('/push/unregister', {
            method: 'POST',
            body: { token },
            auth: true,
          });
        }
      }
    } catch (e) {
      // Optional — never block logout on push cleanup
      console.log('[Auth] push unregister skipped:', e?.message);
    }

    // 3) Disconnect socket so we stop receiving live events as the old user
    try {
      const socketService = require('../services/socket').default;
      socketService.disconnect?.();
    } catch (e) { console.log('[Auth] socket disconnect skipped:', e?.message); }

    // 4) Tell the backend to revoke the refresh token + clear local tokens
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
        googleLogin,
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
