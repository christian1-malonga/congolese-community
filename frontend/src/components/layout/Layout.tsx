import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { pageTitleFor, setPageAddress, setPageTitle } from '@/hooks/usePageTitle';
import { ErrorBoundary } from './ErrorBoundary';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { useScrollOnNavigation } from './useScrollOnNavigation';

export const Layout = () => {
  const { pathname } = useLocation();
  const isPrivateWorkspace = pathname === '/portal' || pathname === '/president';

  // The browser tab shows the name of the page; detail pages refine it once loaded.
  useEffect(() => {
    setPageTitle(pageTitleFor(pathname));
    setPageAddress(pathname);
  }, [pathname]);
  useScrollOnNavigation();

  return (
    <div className="flex flex-col min-h-screen">
      <a href="#contenu" onClick={(event) => { event.preventDefault(); document.getElementById('contenu')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1200] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-black focus:shadow-xl">
        Aller au contenu
      </a>
      {!isPrivateWorkspace && <Navbar />}
      <main id="contenu" tabIndex={-1} className={`flex-1 outline-none ${isPrivateWorkspace ? '' : 'pt-20'}`}>
        <ErrorBoundary page={pathname}>
          <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Chargement"><Loader2 className="h-8 w-8 animate-spin text-congo-blue" /></div>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      {!isPrivateWorkspace && <Footer />}
    </div>
  );
};
