import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService } from '../services/authService';
import { registerUnauthorizedHandler } from '../services/apiClient';
import { getToken, saveToken, removeToken } from '../storage/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await removeToken();
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
    });

    (async () => {
      try {
        const token = await getToken();
        if (token) {
          const profile = await authService.getProfile();
          setUser(profile);
        }
      } catch {
        await removeToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    await saveToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authService.login(email, password);
    await saveToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await authService.getProfile();
    setUser(profile);
    return profile;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
