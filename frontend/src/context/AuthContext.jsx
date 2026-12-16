import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api.js';
import {
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredEmail,
  setStoredToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(logout);
    return () => registerUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const token = getStoredToken();
      if (!token) {
        if (active) setInitializing(false);
        return;
      }

      try {
        const data = await authApi.me();
        if (active) setUser(data.user);
      } catch (err) {
        if (!err?.status || err.status >= 500) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          if (!active) return;
          try {
            const retryData = await authApi.me();
            if (active) setUser(retryData.user);
            return;
          } catch (retryErr) {
            if (retryErr?.status === 401 || retryErr?.status === 403) {
              setStoredToken(null);
            }
            if (active) setUser(null);
            return;
          }
        }
        if (err?.status === 401 || err?.status === 403) {
          setStoredToken(null);
        }
        if (active) setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    setStoredToken(data.token);
    setStoredEmail(data.user?.email || credentials.email);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    setStoredToken(data.token);
    setStoredEmail(data.user?.email || payload.email);
    setUser(data.user);
    return data.user;
  }, []);

  return (
    <AuthContext.Provider value={{ user, initializing, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
