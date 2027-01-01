import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { Bell, ChevronDown, LogOut, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';
import flagImage from '@/assets/congo_logo.jpg';

export interface PortalNavItem<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
  count?: number;
}

export interface PortalNavGroup<T extends string> {
  title: string;
  items: PortalNavItem<T>[];
}

interface PortalShellProps<T extends string> {
  spaceName: string;
  groups: PortalNavGroup<T>[];
  activeTab: T;
  onSelect: (tab: T) => void;
  userName: string;
  userRole: string;
  unreadCount: number;
  onOpenNotifications: () => void;
  /** Link to the user's other private space, when they have one. */
  otherSpace?: { label: string; to: string };
  menuItems?: { label: string; icon: LucideIcon; onSelect: () => void }[];
  onLogout: () => void;
  hero: { title: string; description: string; actions?: ReactNode; large?: boolean };
  wide?: boolean;
  /** Computers: start the content below the banner instead of over it, for pages that open with plain text. */
  belowBanner?: boolean;
  children: ReactNode;
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

const CountPill = ({ value, className }: { value: number; className?: string }) => (
  <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-congo-red px-1.5 text-xs font-bold leading-none text-white', className)}>
    {value > 99 ? '99+' : value}
  </span>
);

/** Private-space frame that reuses the public site's header, flag hero and card language. */
export const PortalShell = <T extends string>({
  spaceName, groups, activeTab, onSelect, userName, userRole, unreadCount, onOpenNotifications,
  otherSpace, menuItems = [], onLogout, hero, wide, belowBanner, children,
}: PortalShellProps<T>) => {
  const container = wide ? 'mx-auto w-full max-w-[100rem] px-4 sm:px-6 lg:px-8' : 'section-container';
  const mobileNav = useRef<HTMLElement>(null);

  // Keep the selected tab visible in the scrolling mobile menu, without moving the page.
  useEffect(() => {
    const nav = mobileNav.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && active) nav.scrollTo({ left: active.offsetLeft - (nav.clientWidth - active.clientWidth) / 2 });
  }, [activeTab]);

  const select = (tab: T) => {
    onSelect(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-card/95 shadow-sm backdrop-blur-lg">
          <div className="congo-stripe" />
          <div className={cn(container, 'flex h-16 items-center justify-between gap-3 lg:h-20')}>
            <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Retour à l’accueil du site">
              <img src={neuCaLogo} alt="" className="h-11 w-11 shrink-0 rounded-full bg-white object-contain p-0.5 lg:h-14 lg:w-14" />
              <span className="min-w-0">
                <span className="block truncate font-heading text-sm font-bold text-foreground lg:text-lg">Communauté congolaise</span>
                <span className="block truncate text-xs text-muted-foreground">{spaceName}</span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link to="/" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground lg:block">
                Retour au site
              </Link>
              {otherSpace && (
                <Button asChild variant="hero" size="sm" className="hidden md:inline-flex">
                  <Link to={otherSpace.to}>{otherSpace.label}</Link>
                </Button>
              )}
              <button
                type="button"
                onClick={() => { onOpenNotifications(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                aria-label={unreadCount ? `Notifications, ${unreadCount} non lues` : 'Notifications'}
                className="relative flex h-11 w-11 items-center justify-center rounded-xl text-foreground/70 transition-colors hover:bg-accent hover:text-foreground"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && <CountPill value={unreadCount} className="absolute right-0.5 top-0.5" />}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger className="flex h-11 items-center gap-2 rounded-xl px-1.5 transition-colors hover:bg-accent" aria-label="Menu du compte">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{initials(userName)}</span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 rounded-xl p-2">
                  <DropdownMenuLabel>
                    <span className="block truncate font-heading">{userName}</span>
                    <span className="block text-xs font-normal text-muted-foreground">{userRole}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {menuItems.map(({ label, icon: Icon, onSelect: run }) => (
                    <DropdownMenuItem key={label} onSelect={run} className="gap-3 rounded-lg py-2.5"><Icon className="h-4 w-4 text-congo-blue" />{label}</DropdownMenuItem>
                  ))}
                  {otherSpace && <DropdownMenuItem asChild className="rounded-lg py-2.5 md:hidden"><Link to={otherSpace.to}>{otherSpace.label}</Link></DropdownMenuItem>}
                  <DropdownMenuItem asChild className="rounded-lg py-2.5 lg:hidden"><Link to="/">Retour au site</Link></DropdownMenuItem>
                  <DropdownMenuItem onSelect={onLogout} className="gap-3 rounded-lg py-2.5 text-congo-red focus:text-congo-red"><LogOut className="h-4 w-4" />Se déconnecter</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <section className="relative overflow-hidden bg-primary text-primary-foreground">
          <img src={flagImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/80 to-primary/50" />
          <div className={cn(container, 'relative', hero.large ? 'pb-24 pt-12 md:pb-28 md:pt-16' : 'pb-20 pt-9 md:pb-24 md:pt-12')}>
            <motion.div key={hero.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              <div className="congo-stripe mb-5 w-24 rounded-full" />
              <h1 className={cn('max-w-3xl leading-tight', hero.large ? 'text-3xl md:text-5xl' : 'text-2xl md:text-4xl')}>{hero.title}</h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85 md:text-lg">{hero.description}</p>
              {hero.actions && <div className="mt-6 flex flex-wrap gap-3">{hero.actions}</div>}
            </motion.div>
          </div>
        </section>

        <div className={cn(container, 'relative -mt-12 pb-24 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8')}>
          {/* Phones and tablets: one scrolling row */}
          <nav ref={mobileNav} aria-label={spaceName} className="no-scrollbar relative mb-6 flex gap-1 overflow-x-auto rounded-xl bg-card p-2 shadow-[var(--shadow-card)] lg:hidden">
            {groups.flatMap((group) => group.items).map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => select(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={cn('flex h-11 shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors', activeTab === id ? 'bg-primary text-primary-foreground' : 'text-foreground/75 hover:bg-accent')}
              >
                <Icon className="h-4 w-4" />{label}{!!count && <CountPill value={count} />}
              </button>
            ))}
          </nav>

          {/* Desktop: card that stays in view */}
          <aside className="hidden lg:block">
            <nav aria-label={spaceName} className="sticky top-28 max-h-[calc(100vh-8rem)] space-y-4 overflow-y-auto rounded-xl bg-card p-3 [scrollbar-color:hsl(var(--border))_transparent] [scrollbar-width:thin] shadow-[var(--shadow-card)]">
              {groups.map((group) => (
                <div key={group.title}>
                  <p className="mb-1 px-3 text-xs font-semibold text-muted-foreground">{group.title}</p>
                  <div className="space-y-0.5">
                    {group.items.map(({ id, label, icon: Icon, count }) => {
                      const active = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => select(id)}
                          aria-current={active ? 'page' : undefined}
                          className={cn('relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors', active ? 'text-primary-foreground' : 'text-foreground/75 hover:bg-accent hover:text-foreground')}
                        >
                          {active && <motion.span layoutId={`${spaceName}-active`} className="absolute inset-0 rounded-lg bg-primary shadow-md" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                          <Icon className={cn('relative h-4 w-4 shrink-0', active ? 'text-congo-yellow' : 'text-congo-blue')} />
                          <span className="relative flex-1">{label}</span>
                          {!!count && <CountPill value={count} className="relative" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          <motion.main key={activeTab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className={cn('relative min-w-0', belowBanner && 'lg:pt-[4.5rem]')}>
            {children}
          </motion.main>
        </div>
      </div>
    </MotionConfig>
  );
};
