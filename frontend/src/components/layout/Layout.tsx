import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { pageTitleFor, setPageTitle } from '@/hooks/usePageTitle';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export const Layout = () => {
  const { pathname } = useLocation();
  const isPrivateWorkspace = pathname === '/portal' || pathname === '/president';

  // The browser tab shows the name of the page; detail pages refine it once loaded.
  useEffect(() => { setPageTitle(pageTitleFor(pathname)); }, [pathname]);

  return (
    <div className="flex flex-col min-h-screen">
      {!isPrivateWorkspace && <Navbar />}
      <main className={isPrivateWorkspace ? 'flex-1' : 'flex-1 pt-20'}>
        <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Chargement"><Loader2 className="h-8 w-8 animate-spin text-congo-blue" /></div>}>
          <Outlet />
        </Suspense>
      </main>
      {!isPrivateWorkspace && <Footer />}
    </div>
  );
};
