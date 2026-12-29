import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * The open tab of a private space, written in the address (/portal#cotisations): reloading the page keeps it,
 * and the « back » button of a phone returns to the tab before instead of leaving the space.
 */
export const useTabAddress = <T extends string>(names: Record<T, string>, home: T): [T, (tab: T) => void] => {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const tabs = useMemo(() => new Map((Object.entries(names) as [T, string][]).map(([tab, name]) => [name, tab])), [names]);
  const active = tabs.get(decodeURIComponent(hash.slice(1))) ?? home;
  const open = useCallback((tab: T) => {
    if (tab !== active) navigate({ hash: tab === home ? '' : names[tab] });
  }, [active, home, names, navigate]);
  return [active, open];
};
