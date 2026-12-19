import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock, Lock, Vote } from 'lucide-react';
import { fetchPolls } from '@/lib/api';
import { PollItem } from '@/lib/types';
import { CreatePollClient } from '@/components/polls/CreatePollClient';

/**
 * ISR (Incremental Static Regeneration) — poll listing regenerates every 60 seconds.
 */
export const revalidate = 60;

function formatDeadline(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PollCard({ poll }: { poll: PollItem }) {
  const open = poll.status === 'open';
  return (
    <Link
      href={`/polls/${poll._id}`}
      className="group rounded-xl border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-secondary/60 transition-colors"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary">
            {poll.category}
          </span>
          {open ? (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Open</span>
          ) : (
            <span className="text-xs font-medium text-muted-foreground inline-flex items-center gap-1">
              <Lock className="w-3 h-3" aria-hidden="true" /> Closed
            </span>
          )}
        </div>
        <h2 className="text-base font-semibold leading-snug">{poll.question}</h2>
        {poll.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{poll.description}</p>
        )}
        {poll.linkedEvent?.title && (
          <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            Feedback for <strong className="text-foreground">{poll.linkedEvent.title}</strong>
          </p>
        )}
      </div>
      <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
        <span className="text-muted-foreground inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          {open ? `Closes ${formatDeadline(poll.closesAt)}` : `Closed ${formatDeadline(poll.closesAt)}`}
        </span>
        <span className="font-medium text-secondary inline-flex items-center gap-1 group-hover:underline">
          {open ? 'Vote now' : 'See results'}
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export default async function CampusPollsPage() {
  const { polls } = await fetchPolls({ next: { revalidate: 60 } });
  const openPolls = polls.filter((p) => p.status === 'open');
  const pastPolls = polls.filter((p) => p.status === 'closed');

  return (
    <div className="space-y-8">
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-secondary mb-1">Have Your Say</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Campus Polls</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Vote on Student Union decisions, rate campus events, and see what other MSA students
            think — results update the moment someone votes.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/polls/guidelines"
            className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1"
          >
            How voting works <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <CreatePollClient />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold inline-flex items-center gap-2">
          <Vote className="w-4 h-4 text-primary dark:text-secondary" aria-hidden="true" />
          Open now <span className="text-muted-foreground font-normal">({openPolls.length})</span>
        </h2>
        {openPolls.length === 0 ? (
          <p className="text-sm text-muted-foreground rounded-xl border border-dashed border-border p-6 text-center">
            No polls are open right now. Check back soon!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {openPolls.map((poll) => (
              <PollCard key={poll._id} poll={poll} />
            ))}
          </div>
        )}
      </section>

      {pastPolls.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Lock className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
            Past results <span className="text-muted-foreground font-normal">({pastPolls.length})</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pastPolls.map((poll) => (
              <PollCard key={poll._id} poll={poll} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
