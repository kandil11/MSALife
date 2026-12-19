import React from 'react';
import Link from 'next/link';
import { ArrowRight, PackageSearch, ShieldCheck } from 'lucide-react';
import { fetchFoundItems } from '@/lib/api';
import { LostFoundNav } from '@/components/lost-and-found/LostFoundNav';
import { FoundItemsBrowser } from '@/components/lost-and-found/FoundItemsBrowser';
import { LogFoundItemForm } from '@/components/lost-and-found/LogFoundItemForm';

/**
 * ISR (Incremental Static Regeneration) — the found-items board is cached and
 * regenerated in the background at most once every 60 seconds.
 */
export const revalidate = 60;

export default async function LostAndFoundPage() {
  const { items, source } = await fetchFoundItems({ next: { revalidate: 60 } });
  const waiting = items.filter((i) => i.status === 'unclaimed').length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium text-secondary mb-1">Lost &amp; Found</p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Found Around Campus</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Items handed in to campus security desks. See something that is yours? Send a claim and pick it
              up once it is approved.
            </p>
          </div>
          <LostFoundNav active="/lost-and-found" />
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl border border-border bg-card px-4 py-3 min-w-36">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <PackageSearch className="w-3.5 h-3.5 text-primary dark:text-secondary" aria-hidden="true" />
              Waiting for owners
            </p>
            <p className="text-2xl font-semibold tabular-nums">{waiting}</p>
          </div>
          <div className="rounded-xl border border-border bg-card px-4 py-3 min-w-36">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Returned
            </p>
            <p className="text-2xl font-semibold tabular-nums">{items.length - waiting}</p>
          </div>
        </div>
      </section>

      {source === 'fallback' && (
        <p className="text-xs rounded-lg border border-border bg-muted/60 px-4 py-2.5 text-muted-foreground">
          Showing recent examples while the list refreshes. Check back in a minute for the latest items.
        </p>
      )}

      <FoundItemsBrowser items={items} />

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <LogFoundItemForm />
        </div>
        <div className="rounded-xl border border-border bg-muted/50 p-5 space-y-3 h-fit">
          <p className="text-sm font-semibold">Can&apos;t see your item?</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            New items are added throughout the day. Post a missing item notice so anyone who finds it knows
            who to look out for.
          </p>
          <Link
            href="/lost-and-found/reports"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:underline"
          >
            Report a missing item
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
