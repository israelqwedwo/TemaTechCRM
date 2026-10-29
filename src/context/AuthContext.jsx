/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => {
    try {
      return !!localStorage.getItem('token');
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.auth.me()
        .then(({ user: u }) => setUser(u))
        .catch(() => {
          localStorage.removeItem('token');
        })
        .finally(() => setLoading(false));
    }
  }, []);

  // Any authenticated API call that comes back 401 means the session expired or was revoked.
  useEffect(() => {
    const onExpired = () => {
      localStorage.removeItem('token');
      setUser(null);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = async (email, password) => {
    const { user: u, token } = await api.auth.login(email, password);
    localStorage.setItem('token', token);
    setUser(u);
    return u;
  };

  const register = async (name, email, password, requestedRole) => {
    const result = await api.auth.register(name, email, password, requestedRole);
    if (result.token) { localStorage.setItem('token', result.token); setUser(result.user); }
    return result;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('token')) await api.auth.logout();
    } catch {
      // Local logout still succeeds if the session has already expired.
    } finally {
      setUser(null);
      localStorage.removeItem('token');
    }
  };

  const updateUser = (nextUser) => setUser(nextUser);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, isAuthenticated: !!user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
