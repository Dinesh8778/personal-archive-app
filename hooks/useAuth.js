import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NetworkError, setOnNetworkStatus, setOnUnauthorized } from '../services/api';
import {
  loginWithPassword,
  logoutSession,
  restoreSession,
} from '../services/authService';
import { getStoredToken } from '../services/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    setOnUnauthorized(() => {
      setSessionExpiredMessage('Session expired, sign in again.');
      setIsAuthenticated(false);
    });
    setOnNetworkStatus((offline) => {
      setIsOffline(Boolean(offline));
    });
    return () => {
      setOnUnauthorized(null);
      setOnNetworkStatus(null);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function initAuth() {
      try {
        const authed = await restoreSession();
        if (mounted) {
          setIsAuthenticated(authed);
        }
      } catch (err) {
        if (mounted) {
          if (err instanceof NetworkError) {
            const token = await getStoredToken();
            setIsAuthenticated(Boolean(token));
          } else {
            setIsAuthenticated(false);
          }
        }
      } finally {
        if (mounted) {
          setIsRestoring(false);
        }
      }
    }
    initAuth();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (password) => {
    await loginWithPassword(password);
    setSessionExpiredMessage('');
    setIsOffline(false);
    setIsAuthenticated(true);
  }, []);

  const signOut = useCallback(async () => {
    setSessionExpiredMessage('');
    await logoutSession();
    setIsAuthenticated(false);
  }, []);

  const clearSessionExpiredMessage = useCallback(() => {
    setSessionExpiredMessage('');
  }, []);

  const dismissOffline = useCallback(() => {
    setIsOffline(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isRestoring,
        sessionExpiredMessage,
        clearSessionExpiredMessage,
        isOffline,
        dismissOffline,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
