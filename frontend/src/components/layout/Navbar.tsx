import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiChevronDown, HiMenu, HiX } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';

import { useTranslation } from 'react-i18next';

interface NavItem { name: string; path: string; variant?: 'hero' }

/** The links always visible on a computer, then those under « Plus ». A phone shows them all in one list. */
const useNavLinks = (): { main: NavItem[]; more: NavItem[]; account: NavItem[] } => {
    const { t } = useTranslation();
    const main = [
        { name: t('navbar.home'), path: '/' },
        { name: t('navbar.committee'), path: '/committee' },
        { name: t('navbar.gallery'), path: '/gallery' },
        { name: t('navbar.services'), path: '/services' },
        { name: t('navbar.newcomers'), path: '/guide' },
        { name: t('navbar.about'), path: '/about' },
        { name: t('navbar.contact'), path: '/contact' },
    ];
    const more = [
        { name: t('navbar.events'), path: '/events' },
        { name: t('navbar.news'), path: '/news' },
        { name: t('navbar.faq'), path: '/faq' },
        { name: t('navbar.emergency'), path: '/urgences' },
        { name: t('navbar.marketplace'), path: '/marketplace' },
        { name: t('navbar.documents'), path: '/documents' },
        { name: t('navbar.rdc_timeline'), path: '/rdc-timeline' },
    ];
    const account: NavItem[] = [
        { name: t('navbar.portal'), path: '/portal' },
        { name: t('navbar.census'), path: '/census', variant: 'hero' },
    ];
    return { main, more, account };
};

export const Navbar = () => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const location = useLocation();
    const { main, more, account } = useNavLinks();
    const inMore = more.some((link) => location.pathname.startsWith(link.path));
    const isPortalRoute = location.pathname === '/portal';
    const isDarkHeader = isScrolled || isPortalRoute;

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        setIsOpen(false);
    }, [location.pathname]);

    const desktopLink = (active: boolean) => `relative whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors duration-200 rounded-lg ${active
        ? (isDarkHeader ? 'text-congo-yellow' : 'text-congo-blue')
        : (isDarkHeader ? 'text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10' : 'text-foreground/80 hover:text-foreground hover:bg-accent')}`;
    const underline = <motion.div layoutId="activeNav" className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-full ${isDarkHeader ? 'bg-congo-yellow' : 'bg-congo-blue'}`} />;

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
                                <p className={`text-xs transition-colors ${isDarkHeader ? 'text-primary-foreground/70' : 'text-muted-foreground'}`} translate="no">NEU</p>
                            </div>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden xl:flex items-center gap-1">
                            {main.map((link) => (
                                <Link key={link.path} to={link.path} aria-current={location.pathname === link.path ? 'page' : undefined} className={desktopLink(location.pathname === link.path)}>
                                    {link.name}
                                    {location.pathname === link.path && underline}
                                </Link>
                            ))}
                            <DropdownMenu modal={false}>
                                <DropdownMenuTrigger className={`${desktopLink(inMore)} inline-flex items-center gap-1`}>
                                    {t('navbar.more')}<HiChevronDown className="h-4 w-4" aria-hidden="true" />
                                    {inMore && underline}
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56 rounded-xl p-2">
                                    {more.map((link) => (
                                        <DropdownMenuItem key={link.path} asChild className={`cursor-pointer rounded-lg py-2.5 font-medium ${location.pathname === link.path ? 'text-congo-blue' : ''}`}>
                                            <Link to={link.path}>{link.name}</Link>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            {account.map((link) => (
                                link.variant === 'hero'
                                    ? <Button key={link.path} asChild variant="hero" size="sm"><Link to={link.path}>{link.name}</Link></Button>
                                    : <Link key={link.path} to={link.path} className={desktopLink(location.pathname === link.path)}>{link.name}</Link>
                            ))}
                        </div>


                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className={`xl:hidden flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${isDarkHeader ? 'hover:bg-white/10' : 'hover:bg-accent'}`}
                            aria-label={t(isOpen ? 'navbar.menu_close' : 'navbar.menu')}
                            aria-expanded={isOpen}
                            aria-controls="menu-telephone"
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
                            id="menu-telephone"
                            // Longer than a small screen, or than a phone held sideways: the menu scrolls by itself.
                            className="xl:hidden max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain bg-card border-t border-border"
                        >
                            <div className="section-container py-4 space-y-1">
                                {[...main, ...more, ...account].map((link, index) => (
                                    <motion.div
                                        key={link.path}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.02 }}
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
