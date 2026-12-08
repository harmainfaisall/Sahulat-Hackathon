import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from '@/contexts/contextInstances';
import { DEMO_USERS_BY_ROLE } from '@/data/demoData';
import { onUnauthorizedSession } from '@/services/api/apiClient';
import { authApi, type LoginRequest, type RegisterRequest } from '@/services/api/authApi';
import type { User, UserRole } from '@/types';
import { authStorage, type SessionMode } from '@/utils/storage';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => authStorage.getUser());
  const [token, setToken] = useState<string | null>(() => authStorage.getToken());
  const [sessionMode, setSessionMode] = useState<SessionMode>(() => authStorage.getSessionMode());
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    authStorage.clear();
    setUser(null);
    setToken(null);
    setSessionMode('api');
  }, []);

  useEffect(() => {
    const unsubscribe = onUnauthorizedSession(() => {
      clearSession();
    });
    return unsubscribe;
  }, [clearSession]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const storedToken = authStorage.getToken();
      const mode = authStorage.getSessionMode();

      if (!storedToken) {
        if (active) setIsInitializing(false);
        return;
      }

      if (mode === 'demo_preview') {
        if (active) setIsInitializing(false);
        return;
      }

      try {
        const res = await authApi.getCurrentUser();
        if (!active) return;
        setUser(res.user);
        authStorage.setUser(res.user);
      } catch {
        if (!active) return;
        clearSession();
      } finally {
        if (active) setIsInitializing(false);
      }
    }

    void verifySession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (payload: LoginRequest): Promise<User> => {
    const response = await authApi.login(payload);
    authStorage.setSessionMode('api');
    authStorage.setToken(response.token);
    authStorage.setUser(response.user);
    setSessionMode('api');
    setToken(response.token);
    setUser(response.user);
    return response.user;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<User> => {
    const response = await authApi.register(payload);
    authStorage.setSessionMode('api');
    authStorage.setToken(response.token);
    authStorage.setUser(response.user);
    setSessionMode('api');
    setToken(response.token);
    setUser(response.user);
    return response.user;
  }, []);

  /**
   * Temporary UI preview switcher for exploring role-specific dashboards
   * before backend authentication endpoints are live.
   */
  const enterDemoPreview = useCallback((role: UserRole): User => {
    const demoUser = DEMO_USERS_BY_ROLE[role];
    const previewToken = `demo_preview_${role}_session`;
    authStorage.setSessionMode('demo_preview');
    authStorage.setToken(previewToken);
    authStorage.setUser(demoUser);
    setSessionMode('demo_preview');
    setToken(previewToken);
    setUser(demoUser);
    return demoUser;
  }, []);

  const logout = useCallback(async () => {
    const currentMode = authStorage.getSessionMode();
    if (currentMode === 'api' && authStorage.getToken()) {
      try {
        await authApi.logout();
      } catch {
        // Always clear client session state even if backend is offline
      }
    }
    clearSession();
  }, [clearSession]);

  const updateSessionUser = useCallback((partial: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      authStorage.setUser(updated);
      return updated;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      sessionMode,
      isAuthenticated: Boolean(user && token),
      isInitializing,
      login,
      register,
      enterDemoPreview,
      logout,
      updateSessionUser,
    }),
    [user, token, sessionMode, isInitializing, login, register, enterDemoPreview, logout, updateSessionUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
