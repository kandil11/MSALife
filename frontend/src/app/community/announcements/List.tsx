'use client';

import { useState } from 'react';
import State from '../State';
import Link from 'next/link';
import { feed } from '../feed';



export type Notice = { _id: string; title: string; body: string; createdAt: string; priority: string; referenceEventId?: string };

export default function List({ initial }: { initial: Notice[] | null }) {
  const [notices, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    setItems(await feed<Notice>('announcements', { cache: 'no-store' }));
    setBusy(false);
  }

  if (busy) return <State loading title="Loading notices..." />;
  if (!notices) return <State title="We couldn't load notices" detail="Check your connection and try again." retry={retry} />;
  if (!notices.length) return <State title="No announcements yet" detail="University updates and club invitations will appear here." />;
  return <>
    <h2 className="text-xl font-bold">Campus noticeboard</h2>
    {
      notices.map(n => <article key={n._id} className="space-y-3 break-words rounded-xl border border-border bg-card p-5">
        <div className="text-sm text-muted-foreground">
          {n.priority === 'urgent' && <strong className="mr-3 text-accent">Urgent</strong>}
          {new Date(n.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'Africa/Cairo' })}
        </div>
        <h3 className="text-lg font-bold">{n.title}</h3>
        <p className="whitespace-pre-wrap">{n.body}</p>
        {n.referenceEventId && <Link href="/events" className="inline-block font-semibold text-secondary">Browse campus events</Link>}
      </article>)}
  </>;
}
