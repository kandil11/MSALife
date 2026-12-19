import React from 'react';
import Link from 'next/link';

const TABS = [
  { href: '/lost-and-found', label: 'Found items' },
  { href: '/lost-and-found/reports', label: 'Missing items' },
  { href: '/lost-and-found/claims', label: 'My claims' },
  { href: '/lost-and-found/policy', label: 'Desks & how to claim' },
];

/** Simple tab row shared by all Lost & Found pages (server-safe: active tab passed in). */
export function LostFoundNav({ active }: { active: string }) {
  return (
    <nav aria-label="Lost and found sections" className="flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={active === t.href ? 'page' : undefined}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
            active === t.href
              ? 'bg-primary text-on-primary border-primary'
              : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
