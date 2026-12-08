import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setOnUnauthorized } from '../services/api';
import {
  loginWithPassword,
  logoutSession,
  restoreSession,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    setOnUnauthorized(() => {
      setIsAuthenticated(false);
    });
    return () => setOnUnauthorized(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function initAuth() {
      try {
        const authed = await restoreSession();
        if (mounted) {
          setIsAuthenticated(authed);
        }
      } catch {
        if (mounted) {
          setIsAuthenticated(false);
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
    setIsAuthenticated(true);
  }, []);

  const signOut = useCallback(async () => {
    await logoutSession();
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isRestoring,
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
