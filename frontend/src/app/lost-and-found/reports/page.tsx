import React from 'react';
import { fetchLostReports } from '@/lib/api';
import { LostFoundNav } from '@/components/lost-and-found/LostFoundNav';
import { LostReportsBoard } from '@/components/lost-and-found/LostReportsBoard';

/**
 * SSR (Server-Side Rendering) — the missing-items board is rendered fresh on
 * every request so students always see the latest notices and resolutions.
 */
export const dynamic = 'force-dynamic';

export default async function MissingItemsPage() {
  const { reports, source } = await fetchLostReports({ cache: 'no-store' });

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div>
          <p className="text-xs font-medium text-secondary mb-1">Lost &amp; Found</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Missing Items Board</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Things fellow students have lost around campus. If you spot one, hand it to the nearest
            Lost &amp; Found desk. Lost something yourself? Post a notice below.
          </p>
        </div>
        <LostFoundNav active="/lost-and-found/reports" />
      </section>

      <LostReportsBoard initialReports={reports} offline={source === 'fallback'} />
    </div>
  );
}
