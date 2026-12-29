import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronRight, Trash2, Vote } from 'lucide-react';
import { deleteAllNotifications, deleteNotification, markNotificationRead, type Notification } from '@/api/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RemovalDialog, type Removal } from '@/components/presidency/ManagerKit';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { EmptyPanel, IconTile, Panel, Pill } from './PortalUI';

const fullDate = (value: string) => new Date(value).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

/** Links inside a message: site pages (« /portal#votes ») and web addresses become clickable. */
const withLinks = (text: string): ReactNode[] =>
  text.split(/((?:https?:\/\/[^\s)]+)|(?:\/(?:portal|president|calendrier|contact|login|evenements|actualites|faq)(?:#[\w-]+)?))/g).map((part, index) => {
    if (/^https?:\/\//.test(part)) return <a key={index} href={part} target="_blank" rel="noreferrer" className="font-semibold text-primary underline">{part}</a>;
    if (/^\/[a-z]/.test(part)) return <Link key={index} to={part} className="font-semibold text-primary underline">{part}</Link>;
    return <Fragment key={index}>{part}</Fragment>;
  });

const isVote = (notification: Notification) => /portal#votes/.test(notification.body);

/** The member's notifications: open one to read it all, delete one, or delete them all. */
export const NotificationsList = ({ notifications, onChange, before, emptyText }: {
  notifications: Notification[];
  onChange: (next: Notification[]) => void;
  before?: ReactNode;
  emptyText: string;
}) => {
  const { toast } = useToast();
  const [open, setOpen] = useState<Notification | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);

  const show = (notification: Notification) => {
    setOpen(notification);
    if (!notification.is_read) {
      onChange(notifications.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)));
      markNotificationRead(notification.id).catch(() => undefined);
    }
  };

  const remove = async (notification: Notification) => {
    try {
      await deleteNotification(notification.id);
      onChange(notifications.filter((item) => item.id !== notification.id));
      if (open?.id === notification.id) setOpen(null);
    } catch {
      toast({ variant: 'destructive', title: 'Suppression impossible', description: 'Réessayez dans un instant.' });
    }
  };

  const removeAll = () => setRemoval({
    title: 'Supprimer toutes les notifications ?',
    description: `Les ${notifications.length} notifications seront effacées. Cela ne peut pas être annulé.`,
    run: async () => {
      try {
        await deleteAllNotifications();
        onChange([]);
        toast({ title: 'Notifications supprimées' });
      } catch {
        toast({ variant: 'destructive', title: 'Suppression impossible', description: 'Réessayez dans un instant.' });
      }
      setRemoval(null);
    },
  });

  if (notifications.length === 0 && !before) return <EmptyPanel icon={Bell} title="Aucune notification" description={emptyText} />;

  return (
    <>
      <Panel className="overflow-hidden">
        {notifications.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3 md:px-6">
            <p className="text-sm text-muted-foreground">{`${notifications.length} notification${notifications.length > 1 ? 's' : ''} · cliquez sur une notification pour la lire en entier`}</p>
            <Button type="button" variant="ghost" size="sm" className="text-congo-red hover:text-congo-red" onClick={removeAll}>
              <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />Tout supprimer
            </Button>
          </div>
        )}
        <div className="divide-y divide-border">
          {before}
          {notifications.map((notification) => (
            <div key={notification.id} className={cn('flex items-start gap-2 pr-2 transition-colors hover:bg-muted/40', !notification.is_read && 'bg-congo-yellow/5')}>
              <button type="button" onClick={() => show(notification)} className="flex min-w-0 flex-1 items-start gap-4 p-5 text-left md:p-6">
                <IconTile icon={isVote(notification) ? Vote : Bell} tone={notification.is_read ? 'blue' : 'yellow'} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold">{notification.title}</span>
                    {!notification.is_read && <Pill tone="red">Nouveau</Pill>}
                  </span>
                  <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{notification.body}</span>
                  <span className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">{fullDate(notification.created_at)}<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span className="font-semibold text-primary">Lire</span></span>
                </span>
              </button>
              <Button type="button" variant="ghost" size="icon" className="mt-4 shrink-0 text-muted-foreground hover:text-congo-red" aria-label={`Supprimer « ${notification.title} »`} onClick={() => void remove(notification)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      <Dialog open={open !== null} onOpenChange={(value) => !value && setOpen(null)}>
        {open && (
          <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-xl">
            <DialogHeader className="text-left">
              <DialogTitle className="break-words pr-6">{open.title}</DialogTitle>
              <DialogDescription>{fullDate(open.created_at)}</DialogDescription>
            </DialogHeader>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">{withLinks(open.body)}</p>
            <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
              {isVote(open) ? <Button asChild variant="hero" size="sm" onClick={() => setOpen(null)}><Link to="/portal#votes"><Vote className="mr-1 h-4 w-4" aria-hidden="true" />Aller voter</Link></Button> : <span />}
              <Button type="button" variant="ghost" size="sm" className="text-congo-red hover:text-congo-red" onClick={() => void remove(open)}><Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />Supprimer</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </>
  );
};
