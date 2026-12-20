'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Calculator, Package } from 'lucide-react';
import { CATEGORIES, egp, Listing } from '@/lib/marketplace';
import { cardClass } from './MarketplaceNav';

const categoryIcon = { Textbooks: BookOpen, Electronics: Calculator, Supplies: Package };

export function ListingBrowser({ listings }: { listings: Listing[] }) {
  const [category, setCategory] = useState<string>('All items');
  const visible = listings.filter((listing) => category === 'All items' || listing.category === category);
  return (
    <section className="space-y-4" aria-label="Available listings">
      <div className="flex flex-wrap gap-2" aria-label="Filter by category">
        {['All items', ...CATEGORIES].map((name) => (
          <button key={name} type="button" aria-pressed={name === category} onClick={() => setCategory(name)}
            className={`rounded-full border px-4 py-2 text-sm ${name === category
              ? 'border-secondary bg-secondary text-white dark:border-blue-700 dark:bg-blue-700' : 'border-border bg-card hover:bg-muted'}`}>
            {name}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className={`${cardClass} text-sm text-muted-foreground`}>No items in this category yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((listing) => {
            const Icon = categoryIcon[listing.category];
            return (
              <li key={listing._id}>
                <Link href={`/marketplace/${listing._id}`}
                  className={`${cardClass} block h-full space-y-3 transition-colors hover:border-secondary`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-lg bg-muted p-2.5 text-secondary"><Icon size={20} aria-hidden="true" /></span>
                    <span className="text-sm text-muted-foreground">{listing.condition}</span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{listing.category}</p>
                    <h2 className="break-words text-lg font-semibold">{listing.title}</h2>
                    <p className="line-clamp-2 break-words text-sm text-muted-foreground">{listing.description}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{egp(listing.priceEgp)}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
