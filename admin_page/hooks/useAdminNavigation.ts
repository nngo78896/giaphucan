/**
 * @file frontend/admin_page/hooks/useAdminNavigation.ts
 * @description Quản lý định tuyến nội bộ trong /admin/* bằng History API mà không làm tải lại trang.
 */

import { useCallback, useEffect, useState } from 'react';
import { AdminRouteConfig, matchAdminRoute } from '../routes/adminRoutes';

export function useAdminNavigation() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((targetPath: string) => {
    if (window.location.pathname === targetPath) return;
    window.history.pushState(null, '', targetPath);
    setPathname(targetPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToStorefront = useCallback(() => {
    window.history.pushState(null, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  const currentRoute: AdminRouteConfig = matchAdminRoute(pathname);

  return {
    pathname,
    currentRoute,
    navigate,
    navigateToStorefront,
  };
}
