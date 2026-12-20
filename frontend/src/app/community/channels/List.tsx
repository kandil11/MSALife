'use client';

import { useState } from 'react';
import State from '../State';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Channel, feed } from '../feed';



export default function List({ initial }: { initial: Channel[] | null }) {
  const [channels, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    setItems(await feed<Channel>('channels', { cache: 'no-store' }));
    setBusy(false);
  }

  if (busy) return <State loading title="Loading channels..." />;
  if (!channels) return <State title="We couldn't load channels" detail="Check your connection and try again." retry={retry} />;
  if (!channels.length) return <State title="No public channels yet" detail="Faculty and interest groups will appear here when they open." />;
  return <>
    <h2 className="text-xl font-bold">Find a conversation</h2>
    {
      <div className="grid gap-4 sm:grid-cols-2">
        {channels.map(c => <Link key={c._id} href={'/community/chat?channel=' + c._id}
          className="space-y-2 break-words rounded-xl border border-border bg-card p-5 hover:border-secondary">
          <span className="text-sm font-semibold text-accent">{c.faculty === 'All' ? 'All faculties' : c.faculty}</span>
          <h3 className="text-lg font-bold"># {c.name}</h3>
          <p className="text-muted-foreground">{c.topic}</p>
          <span className="flex items-center gap-2 pt-2 font-semibold text-secondary">Open chat <ArrowRight size={16}/></span>
        </Link>)}
      </div>}
  </>;
}
