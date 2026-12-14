import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiMenu, HiX } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';

import { useTranslation } from 'react-i18next';

const NavLinks = () => {
    const { t } = useTranslation();
    return [
        { name: t('navbar.home'), path: '/' },
        { name: t('navbar.committee'), path: '/committee' },
        { name: t('navbar.gallery'), path: '/gallery' },
        { name: t('navbar.services'), path: '/services' },
        { name: t('navbar.rdc_timeline'), path: '/rdc-timeline' },
        { name: t('navbar.about'), path: '/about' },
        { name: t('navbar.contact'), path: '/contact' },
        { name: 'Portail', path: '/portal' },
        { name: t('navbar.census'), path: '/census', variant: 'hero' },
    ];
};

export const Navbar = () => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const location = useLocation();
    const navLinks = NavLinks();
    const isPortalRoute = location.pathname === '/portal';
    const isDarkHeader = isScrolled || isPortalRoute;

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        setIsOpen(false);
    }, [location.pathname]);

    const allNavLinks = navLinks;

    return (
        <>
            {/* Congo Stripe */}
            <div className="congo-stripe fixed top-0 left-0 right-0 z-50" />

            <motion.header
                initial={{ y: -100 }}
                animate={{ y: 0 }}
                className={`fixed top-1 left-0 right-0 z-40 transition-all duration-300 ${isDarkHeader ? 'bg-primary/95 backdrop-blur-lg shadow-lg' : 'bg-transparent'
                    }`}
            >
                <nav className="section-container">
                    <div className="flex items-center justify-between h-16 lg:h-20">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-3 group">
                            <img
                                src={neuCaLogo}
                                alt={t('navbar.logo_alt')}
                                className="h-12 w-12 lg:h-14 lg:w-14 object-contain bg-white rounded-full p-1"
                            />
                            <div className="hidden sm:block">
                                <p className={`font-heading font-bold text-sm lg:text-lg transition-colors ${isDarkHeader ? 'text-primary-foreground' : 'text-foreground'}`}>{t('navbar.community_name')}</p>
                                <p className={`text-xs transition-colors ${isDarkHeader ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{'NEU'}</p>
                            </div>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden xl:flex items-center gap-1">
                            {allNavLinks.map((link) => {
                                if (link.variant === 'hero') {
                                    return (
                                        <Link key={link.path} to={link.path}>
                                            <Button variant="hero" size="sm">
                                                {link.name}
                                            </Button>
                                        </Link>
                                    );
                                }
                                return (
                                    <Link
                                        key={link.path}
                                        to={link.path}
                                        className={`relative whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors duration-200 rounded-lg ${location.pathname === link.path
                                                ? (isDarkHeader ? 'text-congo-yellow' : 'text-congo-blue')
                                                : (isDarkHeader ? 'text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10' : 'text-foreground/80 hover:text-foreground hover:bg-accent')
                                            }`}
                                    >
                                        {link.name}
                                        {location.pathname === link.path && (
                                            <motion.div
                                                layoutId="activeNav"
                                                className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-full ${isDarkHeader ? 'bg-congo-yellow' : 'bg-congo-blue'}`}
                                            />
                                        )}
                                    </Link>
                                );
                            })}
                        </div>


                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className={`xl:hidden p-2 rounded-lg transition-colors ${isDarkHeader ? 'hover:bg-white/10' : 'hover:bg-accent'}`}
                            aria-label={t('navbar.menu')}
                        >
                            {isOpen ? (
                                <HiX className={`w-6 h-6 ${isDarkHeader ? 'text-primary-foreground' : 'text-foreground'}`} />
                            ) : (
                                <HiMenu className={`w-6 h-6 ${isDarkHeader ? 'text-primary-foreground' : 'text-foreground'}`} />
                            )}
                        </button>
                    </div>
                </nav>

                {/* Mobile Menu */}
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="xl:hidden bg-card border-t border-border overflow-hidden"
                        >
                            <div className="section-container py-4 space-y-1">
                                {allNavLinks.map((link, index) => (
                                    <motion.div
                                        key={link.path}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        {link.variant === 'hero' ? (
                                            <Link to={link.path}>
                                                <Button variant="hero" className="w-full">
                                                    {link.name}
                                                </Button>
                                            </Link>
                                        ) : (
                                            <Link
                                                to={link.path}
                                                className={`block px-4 py-3 rounded-lg text-base font-medium transition-colors ${location.pathname === link.path
                                                        ? 'bg-congo-blue/10 text-congo-blue'
                                                        : 'text-foreground hover:bg-accent'
                                                    }`}
                                            >
                                                {link.name}
                                            </Link>
                                        )}
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.header>
        </>
    );
};
