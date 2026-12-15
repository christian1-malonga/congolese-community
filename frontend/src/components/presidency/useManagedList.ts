import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { useToast } from '@/hooks/use-toast';

/** The first explanation given by the server, when it is meant for people. */
export const serverMessage = (error: unknown, fallback: string) => {
  const data: unknown = isAxiosError(error) && (error.response?.status ?? 500) < 500 ? error.response?.data : null;
  if (!data || typeof data !== 'object') return fallback;
  const first = Object.values(data)[0];
  return String(Array.isArray(first) ? first[0] : first);
};

/** Loads a list, then runs changes on it: one message for the result, and a fresh list. */
export const useManagedList = <T,>(load: () => Promise<T[]>) => {
  const { toast } = useToast();
  const [items, setItems] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    try {
      setItems(await load());
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  };

  useEffect(() => {
    void refresh();
    // The loader is a module function: it never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const perform = async (action: () => Promise<unknown>, title: string, description: string) => {
    setSaving(true);
    try {
      await action();
      toast({ title, description });
      await refresh();
      return true;
    } catch (error) {
      console.error(error);
      toast({ title: 'Action non enregistrée', description: serverMessage(error, 'Vérifiez votre connexion puis réessayez.'), variant: 'destructive' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { items, failed, saving, perform, refresh };
};
