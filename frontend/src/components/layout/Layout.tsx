import { Outlet } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export const Layout = () => {
  const { pathname } = useLocation();
  const isPrivateWorkspace = pathname === '/portal' || pathname === '/president';

  return (
    <div className="flex flex-col min-h-screen">
      {!isPrivateWorkspace && <Navbar />}
      <main className={isPrivateWorkspace ? 'flex-1' : 'flex-1 pt-20'}>
        <Outlet />
      </main>
      {!isPrivateWorkspace && <Footer />}
    </div>
  );
};
