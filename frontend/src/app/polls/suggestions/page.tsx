import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { fetchSuggestions } from '@/lib/api';
import { SuggestionBoxClient } from '@/components/polls/SuggestionBoxClient';

/**
 * SSR (Server-Side Rendering) — the newest ideas and upvote counts on every visit.
 */
export const dynamic = 'force-dynamic';

export default async function SuggestionBoxPage() {
  const { suggestions, source } = await fetchSuggestions({ cache: 'no-store' });

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-secondary mb-1">Make MSA Better</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Campus Suggestion Box</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Share an idea to improve campus life and upvote the ones you agree with. The most
            popular ideas go straight to the Student Union.
          </p>
        </div>
        <Link
          href="/polls/guidelines"
          className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1"
        >
          Tips for a great suggestion <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </section>

      <SuggestionBoxClient initialSuggestions={suggestions} offline={source === 'fallback'} />
    </div>
  );
}
