import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getMe, isAuthenticated as hasToken, logout as clearSession } from '../services/authService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// Modo demostración: el panel de administración se puede mirar sin cuenta. Los
// cambios siguen exigiendo una cuenta del personal, que valida el servidor.
const DEMO = (import.meta.env.VITE_AUTH_DISABLED ?? 'false') === 'true';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasToken);

  /** Lee del servidor de quién es la sesión guardada. */
  const refresh = useCallback(async () => {
    try {
      setUser(hasToken() ? await getMe() : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const expired = () => setUser(null);
    const otherTab = (e) => { if (e.key === 'accessToken' || e.key === null) refresh(); };
    window.addEventListener('session-expired', expired);
    window.addEventListener('storage', otherTab);
    return () => {
      window.removeEventListener('session-expired', expired);
      window.removeEventListener('storage', otherTab);
    };
  }, [refresh]);

  const logout = useCallback(() => { clearSession(); setUser(null); }, []);

  const value = useMemo(() => ({
    user, loading, refresh, logout,
    isAuthenticated: Boolean(user),
    isStaff: Boolean(user?.is_staff),
    canSeeAdmin: DEMO || Boolean(user?.is_staff),
  }), [user, loading, refresh, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
