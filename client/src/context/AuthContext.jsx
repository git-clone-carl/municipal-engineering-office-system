import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getAuthToken, setAuthToken, clearAuthToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authLoadingScreen, setAuthLoadingScreen] = useState(false);

  const refreshPermissions = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const permData = await api.getPermissions();
      setPermissions(permData.modules || []);
    } catch {
      /* ignore transient errors */
    }
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      Promise.all([api.getMe(), api.getPermissions()])
        .then(([userData, permData]) => {
          setUser(userData);
          setPermissions(permData.modules || []);
        })
        .catch(() => {
          clearAuthToken();
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Keep permissions synchronized in real time whenever Admin updates RBAC.
  useEffect(() => {
    if (!user) return undefined;

    let es;
    try {
      es = new EventSource(api.getNotificationStreamUrl());
      es.addEventListener('update', (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.event === 'rbac') {
            refreshPermissions();
          }
        } catch {
          /* ignore */
        }
      });
    } catch {
      /* fallback to polling */
    }

    const timer = setInterval(refreshPermissions, 8000);
    return () => {
      clearInterval(timer);
      if (es) es.close();
    };
  }, [user, refreshPermissions]);

  const login = async (username, password) => {
    setAuthLoadingScreen(true);
    try {
      const data = await api.login(username, password);
      setAuthToken(data.token);
      const permData = await api.getPermissions();
      await new Promise((r) => setTimeout(r, 900));
      setUser(data.user);
      setPermissions(permData.modules || []);
      return data;
    } finally {
      setAuthLoadingScreen(false);
    }
  };

  const register = async (userData) => {
    setAuthLoadingScreen(true);
    try {
      const data = await api.register(userData);
      setAuthToken(data.token);
      const permData = await api.getPermissions();
      await new Promise((r) => setTimeout(r, 900));
      setUser(data.user);
      setPermissions(permData.modules || []);
      return data;
    } finally {
      setAuthLoadingScreen(false);
    }
  };

  const logout = () => {
    clearAuthToken();
    setUser(null);
    setPermissions([]);
  };

  const hasAccess = (module) => permissions.includes(module);

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        loading,
        authLoadingScreen,
        login,
        register,
        logout,
        hasAccess,
        refreshPermissions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
