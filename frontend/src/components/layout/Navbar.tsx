import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiMenu, HiX } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';

const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Committee', path: '/committee' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Services', path: '/services' },
    { name: 'RDC Timeline', path: '/rdc-timeline' },
    { name: 'Faculties', path: '/faculties' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
];

export const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const location = useLocation();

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

    return (
        <>
            {/* Congo Stripe */}
            <div className="congo-stripe fixed top-0 left-0 right-0 z-50" />

            <motion.header
                initial={{ y: -100 }}
                animate={{ y: 0 }}
                className={`fixed top-1 left-0 right-0 z-40 transition-all duration-300 ${isScrolled ? 'bg-card/95 backdrop-blur-lg shadow-lg' : 'bg-transparent'
                    }`}
            >
                <nav className="section-container">
                    <div className="flex items-center justify-between h-16 lg:h-20">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-3 group">
                            <img
                                src={neuCaLogo}
                                alt="NEUCA Logo"
                                className="h-12 lg:h-14 object-contain"
                            />
                            <div className="hidden sm:block">
                                <p className="font-heading font-bold text-foreground text-sm lg:text-base">NEAR EAST CONGOLESE COMMUNITY</p>
                                <p className="text-xs text-muted-foreground">NEUCA</p>
                            </div>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden lg:flex items-center gap-1">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className={`relative px-4 py-2 text-sm font-medium transition-colors duration-200 rounded-lg ${location.pathname === link.path
                                            ? 'text-congo-blue'
                                            : 'text-foreground/80 hover:text-foreground hover:bg-accent'
                                        }`}
                                >
                                    {link.name}
                                    {location.pathname === link.path && (
                                        <motion.div
                                            layoutId="activeNav"
                                            className="absolute bottom-0 left-2 right-2 h-0.5 bg-congo-blue rounded-full"
                                        />
                                    )}
                                </Link>
                            ))}
                        </div>

                        {/* Auth/CTA Section */}
                        <div className="hidden lg:flex items-center gap-4">
                            <Link to="/census">
                                <Button variant="hero" size="sm">
                                    Join
                                </Button>
                            </Link>
                        </div>


                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="lg:hidden p-2 rounded-lg hover:bg-accent transition-colors"
                            aria-label="Menu"
                        >
                            {isOpen ? (
                                <HiX className="w-6 h-6 text-foreground" />
                            ) : (
                                <HiMenu className="w-6 h-6 text-foreground" />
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
                            className="lg:hidden bg-card border-t border-border overflow-hidden"
                        >
                            <div className="section-container py-4 space-y-1">
                                {navLinks.map((link, index) => (
                                    <motion.div
                                        key={link.path}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <Link
                                            to={link.path}
                                            className={`block px-4 py-3 rounded-lg text-base font-medium transition-colors ${location.pathname === link.path
                                                    ? 'bg-congo-blue/10 text-congo-blue'
                                                    : 'text-foreground hover:bg-accent'
                                                }`}
                                        >
                                            {link.name}
                                        </Link>
                                    </motion.div>
                                ))}
                                <motion.div
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: (navLinks.length + 2) * 0.05 }}
                                    className="pt-2"
                                >
                                    <Link to="/census">
                                        <Button variant="hero" className="w-full">
                                            Join the Community
                                        </Button>
                                    </Link>
                                </motion.div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.header>
        </>
    );
};