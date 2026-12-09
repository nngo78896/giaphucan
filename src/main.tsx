/**
 * [FE-03] Purpose: Loads the shared stylesheet and mounts the React application.
 * Related: index.html, App.tsx, index.css.
 */
// [FE-03-S01] Dependencies: Load React mounting, the root application, and shared styles. File: src/main.tsx; related to App.tsx and index.css.
import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const AdminApp = lazy(() => import('../admin_page/AdminApp'));

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function RootRouter() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (isAdminPath(pathname)) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-sm font-medium text-[#52525B]">
            Đang tải hệ thống quản trị GPA...
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    );
  }

  return <App />;
}

// [FE-03-S02] Mount point: Attach the root React application to the HTML element declared in index.html. File: src/main.tsx; related to index.html and App.tsx.
createRoot(document.getElementById('root')!).render(<RootRouter />);
