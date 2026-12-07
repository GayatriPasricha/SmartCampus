import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  authService,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
  clearAuthSession,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [token, setToken] = useState(getStoredToken());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener('sc:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sc:unauthorized', onUnauthorized);
  }, []);

  const login = async (loginId, password, rememberMe = true) => {
    setLoading(true);
    try {
      const res = await authService.login(loginId, password);
      const { token: newToken, data: userData } = res.data;
      saveAuthSession(newToken, userData, rememberMe);
      setToken(newToken);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Unable to sign in. Please try again.',
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearAuthSession();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
