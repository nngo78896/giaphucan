/**
 * @file frontend/admin_page/hooks/useAdminAuth.tsx
 * @description Quản lý phiên đăng nhập Admin (Bearer token giữ trong bộ nhớ React, không lưu localStorage),
 * kiểm tra trạng thái khởi tạo lần đầu và hỗ trợ phân quyền RBAC.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminFetch, setAdminAuthToken } from '../services/apiClient';
import {
  AdminAuthStatus,
  AdminModuleId,
  AdminSessionUser,
  PermissionAction,
} from '../types/admin';
import { canAccessModule, hasPermission } from '../utils/permissions';

interface AdminAuthContextValue {
  user: AdminSessionUser | null;
  authStatus: AdminAuthStatus | null;
  loading: boolean;
  setupSuperAdmin: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  can: (moduleId: AdminModuleId, action: PermissionAction) => boolean;
  canView: (moduleId: AdminModuleId) => boolean;
  refreshAuthStatus: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminSessionUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await adminFetch<AdminAuthStatus>('/auth/status');
      setAuthStatus(status);
    } catch {
      setAuthStatus({ needsSetup: false, envPasscodeConfigured: false });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  const setupSuperAdmin = useCallback(
    async (payload: { name: string; email: string; phone: string; password: string }) => {
      const res = await adminFetch<{ token: string; user: AdminSessionUser }>('/auth/setup', {
        method: 'POST',
        body: payload,
      });
      setAdminAuthToken(res.token);
      setUser(res.user);
      setAuthStatus({ needsSetup: false, envPasscodeConfigured: false });
    },
    []
  );

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await adminFetch<{ token: string; user: AdminSessionUser }>('/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    setAdminAuthToken(res.token);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất
    } finally {
      setAdminAuthToken(null);
      setUser(null);
    }
  }, []);

  const can = useCallback(
    (moduleId: AdminModuleId, action: PermissionAction) =>
      hasPermission(user?.effectivePermissions, moduleId, action),
    [user]
  );

  const canView = useCallback(
    (moduleId: AdminModuleId) => canAccessModule(user?.effectivePermissions, moduleId),
    [user]
  );

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        authStatus,
        loading,
        setupSuperAdmin,
        login,
        logout,
        can,
        canView,
        refreshAuthStatus,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth phải được sử dụng bên trong AdminAuthProvider.');
  }
  return ctx;
}
