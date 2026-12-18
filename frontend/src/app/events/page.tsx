import React from 'react';
import { fetchEvents } from '@/lib/api';
import { LiveEventsClient } from '@/components/LiveEventsClient';

/**
 * SSR (Server-Side Rendering) — fresh event schedule and seat counts on every request
 */
export const dynamic = 'force-dynamic';

export default async function CampusEventsPage() {
  const { events, source } = await fetchEvents({ cache: 'no-store' });

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-medium text-secondary mb-1">What&apos;s On at MSA</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Campus Events</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Reserve your seat for upcoming workshops, tech talks, pitch nights, and campus
          activities. Seat availability updates in real time.
        </p>
      </section>

      <LiveEventsClient initialEvents={events} dataSource={source} />
    </div>
  );
}
