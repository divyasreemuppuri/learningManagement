import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('learnhub_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('learnhub_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('learnhub_token')));

  const clearAuth = useCallback(() => {
    localStorage.removeItem('learnhub_token');
    localStorage.removeItem('learnhub_user');
    setToken(null);
    setUser(null);
  }, []);

  const syncUser = useCallback((nextUser, nextToken) => {
    if (nextToken) {
      localStorage.setItem('learnhub_token', nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      localStorage.setItem('learnhub_user', JSON.stringify(nextUser));
      setUser(nextUser);
    }
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth();
    };
    window.addEventListener('learnhub:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('learnhub:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  useEffect(() => {
    const hydrate = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authService.getMe();
        syncUser(res.data.user);
      } catch {
        clearAuth();
      } finally {
        setLoading(false);
      }
    };
    hydrate();
  }, [token, syncUser, clearAuth]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    syncUser(res.data.user, res.data.token);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    if (res.data.token) {
      syncUser(res.data.user, res.data.token);
    }
    return res;
  };

  const logout = async () => {
    try {
      if (token) await authService.logout();
    } catch {
      // Stateless token invalidation handled locally
    } finally {
      clearAuth();
    }
  };

  const refreshProfile = async () => {
    const res = await authService.getMe();
    syncUser(res.data.user);
    return res.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        syncUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
