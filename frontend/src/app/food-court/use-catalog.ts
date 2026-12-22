'use client';
import { useEffect, useState } from 'react';
import { get, Item, Outlet } from './data';

type Catalog = {
  scope: string;
  outlets: Outlet[] | null;
  items: Item[] | null;
};

// Keep ISR and SSR for the initial content. Check availability separately
// while students browse, including on return from another tab or the back cache.
export function useCatalog(scope: string | undefined) {
  const [snapshot, setSnapshot] = useState<Catalog>();
  useEffect(() => {
    if (!scope) {
      setSnapshot(undefined);
      return;
    }
    let active = true;
    let loading = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      clearTimeout(timer);
      if (!active || loading || document.hidden || !scope) return;
      loading = true;
      const [outlets, items] = await Promise.all([
        get<Outlet[]>('outlets', true),
        get<Item[]>(
          scope === 'all'
            ? 'menus'
            : 'menus?outletId=' + encodeURIComponent(scope),
          true,
        ),
      ]);
      loading = false;
      if (!active) return;
      setSnapshot({ scope, outlets, items });
      timer = setTimeout(check, 5000);
    }
    void check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
    window.addEventListener('pageshow', check);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      window.removeEventListener('online', check);
      window.removeEventListener('pageshow', check);
    };
  }, [scope]);
  return snapshot?.scope === scope ? snapshot : undefined;
}
