import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi, TOKEN_KEY, USER_KEY } from '../services/api';

const AuthContext = createContext(null);

export function getHomeRouteForRole(role) {
  if (role === 'Admin') return '/dashboard';
  if (role === 'Client') return '/portal';
  if (role === 'Developer') return '/developer';
  return '/';
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    const onUnauthorized = () => {
      logout();
    };
    window.addEventListener('stackpulse:unauthorized', onUnauthorized);
    return () => window.removeEventListener('stackpulse:unauthorized', onUnauthorized);
  }, []);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.account));
    setToken(data.token);
    setUser(data.account);
    return data.account;
  };

  const registerClient = async (payload) => {
    return authApi.register(payload);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        login,
        registerClient,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
