'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, MapPin, Search, Store } from 'lucide-react';
import { ITEM_CATEGORIES } from '@/lib/api';
import { FoundItem } from '@/lib/types';
import { formatDay } from './LostFoundNav';

export function FoundItemsBrowser({ items }: { items: FoundItem[] }) {
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [showReturned, setShowReturned] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => showReturned || i.status === 'unclaimed')
      .filter((i) => category === 'All' || i.category === category)
      .filter(
        (i) =>
          !q ||
          i.itemName.toLowerCase().includes(q) ||
          i.foundLocation.toLowerCase().includes(q),
      );
  }, [items, category, query, showReturned]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Search found items</span>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by item or place, e.g. laptop, library"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
          />
        </label>
        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={showReturned}
            onChange={(e) => setShowReturned(e.target.checked)}
            className="rounded border-border"
          />
          Show items already returned
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {['All', ...ITEM_CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              category === c
                ? 'bg-secondary text-white border-secondary'
                : 'border-border bg-card text-muted-foreground hover:bg-muted'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-1">
          <p className="text-sm font-medium">No items match your search</p>
          <p className="text-xs text-muted-foreground">Try another category, or check again later today.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((item) => {
            const returned = item.status === 'claimed';
            return (
              <article
                key={item._id}
                className={`rounded-xl border bg-card p-5 flex flex-col justify-between gap-4 ${
                  returned ? 'border-border opacity-75' : 'border-border hover:border-secondary/60 transition-colors'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary">
                      {item.category}
                    </span>
                    {returned ? (
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Returned
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-accent">Waiting for owner</span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold leading-snug">{item.itemName}</h3>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    <li className="flex gap-2">
                      <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      Found at {item.foundLocation}
                    </li>
                    <li className="flex gap-2">
                      <CalendarDays className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      {formatDay(item.foundDate)}
                    </li>
                    <li className="flex gap-2">
                      <Store className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      Kept at {item.dropoffDesk}
                    </li>
                  </ul>
                </div>
                {!returned && (
                  <Link
                    href={`/lost-and-found/claims?item=${item._id}`}
                    className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95"
                  >
                    This is mine — claim it
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
