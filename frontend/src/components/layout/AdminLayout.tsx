import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiHome, HiPhotograph, HiShoppingBag, HiBriefcase,
  HiNewspaper, HiCalendar, HiDocumentText, HiMail,
  HiLogout, HiMenu, HiX, HiUsers,
} from 'react-icons/hi';
import { useAdminStore } from '@/store/adminStore';
import congoLogo from '@/assets/congo_logo.jpg';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: HiHome },
  { label: 'Gallery Highlights', path: '/admin/gallery', icon: HiPhotograph },
  { label: 'Gallery Images', path: '/admin/gallery-images', icon: HiPhotograph },
  { label: 'Marketplace Brands', path: '/admin/marketplace', icon: HiShoppingBag },
  { label: 'Marketplace Articles', path: '/admin/marketplace-articles', icon: HiShoppingBag },
  { label: 'Opportunities', path: '/admin/opportunities', icon: HiBriefcase },
  { label: 'Events', path: '/admin/events', icon: HiCalendar },
  { label: 'News', path: '/admin/news', icon: HiNewspaper },
  { label: 'Documents', path: '/admin/documents', icon: HiDocumentText },
  { label: 'Messages', path: '/admin/messages', icon: HiMail },
  { label: 'Census Data', path: '/admin/census', icon: HiUsers },
];

const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useAdminStore((s) => s.logout);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img
            src={congoLogo}
            alt="CCNEU"
            className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
          />
          <div>
            <p className="font-bold text-white text-sm font-heading leading-tight">CCNEU Admin</p>
            <p className="text-white/40 text-xs">Content Manager</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                  : 'text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
        >
          <HiLogout className="w-5 h-5" />
          Sign Out
        </button>
        <p className="text-white/20 text-xs text-center mt-3">
          Built by Christian Malonga
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col bg-slate-900 border-r border-white/10 flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed left-0 top-0 bottom-0 w-64 bg-slate-900 border-r border-white/10 z-50 lg:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-slate-900/80 backdrop-blur-sm border-b border-white/10 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-white/60 hover:bg-white/10 hover:text-white transition-colors"
            >
              <HiMenu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-white font-semibold text-sm">
                {navItems.find((n) => n.path === location.pathname)?.label ?? 'Admin'}
              </h2>
              <p className="text-white/40 text-xs">Congolese Community · NEU</p>
            </div>
          </div>
          <Link
            to="/"
            target="_blank"
            className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
          >
            View Site →
          </Link>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
