'use client';

/**
 * CSR (Client-Side Rendering) — 1-click voting with live, animated result bars.
 * Results stay current by keeping a request open that the server answers the
 * moment a new vote arrives (see DOCS_POLLS_FEEDBACK.md for details).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, Lock, Users } from 'lucide-react';
import { API_GATEWAY_URL, SAMPLE_POLLS, sampleResults } from '@/lib/api';
import { PollItem, PollResultsItem } from '@/lib/types';
import { useAuth } from '@/components/AuthContext';

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PollVotingPage() {
  const params = useParams<{ id: string }>();
  const pollId = params?.id;
  const { user, token } = useAuth();

  const [poll, setPoll] = useState<PollItem | null>(null);
  const [results, setResults] = useState<PollResultsItem | null>(null);
  const [myChoice, setMyChoice] = useState<string | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [busyOption, setBusyOption] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [live, setLive] = useState(false);
  const versionRef = useRef(-1);

  // 1. Load the poll (falls back to a sample poll if MSA Life is unreachable)
  useEffect(() => {
    if (!pollId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_GATEWAY_URL}/api/polls/${pollId}`, { cache: 'no-store' });
        if (res.status === 404 || res.status === 400) {
          throw Object.assign(new Error('not-found'), { notFound: true });
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) setPoll(json.data);
      } catch (err: any) {
        const sample = SAMPLE_POLLS.find((p) => p._id === pollId);
        if (cancelled) return;
        if (sample) {
          setPoll(sample);
          setResults(sampleResults(sample));
          setIsSample(true);
        } else {
          setNotFound(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pollId]);

  // 2. Which option did I pick?
  useEffect(() => {
    if (!pollId || !token || isSample) return;
    fetch(`${API_GATEWAY_URL}/api/votes/me/${pollId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setMyChoice(json?.data?.optionId ?? null))
      .catch(() => undefined);
  }, [pollId, token, isSample]);

  const applyResults = useCallback((next: PollResultsItem) => {
    if (next.version >= versionRef.current) {
      versionRef.current = next.version;
      setResults(next);
    }
  }, []);

  // 3. Live results loop: each request waits until a new vote arrives, then we ask again.
  useEffect(() => {
    if (!pollId || !poll || isSample) return;
    const controller = new AbortController();
    let stopped = false;

    const loop = async () => {
      let backoff = 1000;
      while (!stopped) {
        try {
          const res = await fetch(
            `${API_GATEWAY_URL}/api/votes/poll/${pollId}?version=${versionRef.current}`,
            { signal: controller.signal, cache: 'no-store' },
          );
          if (res.status === 404) {
            // No ballots recorded yet for this poll — show zeros and keep listening.
            setResults(
              (prev) =>
                prev ?? {
                  pollId: poll._id,
                  question: poll.question,
                  status: poll.status,
                  closesAt: poll.closesAt,
                  totalVotes: 0,
                  version: -1,
                  options: poll.options.map((o) => ({ ...o, votes: 0, percentage: 0 })),
                },
            );
            setLive(false);
            await new Promise((r) => setTimeout(r, 3000));
            continue;
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = await res.json();
          applyResults(json.data);
          setLive(true);
          backoff = 1000;
        } catch (err: any) {
          if (stopped || err?.name === 'AbortError') return;
          setLive(false);
          await new Promise((r) => setTimeout(r, backoff));
          backoff = Math.min(backoff * 2, 15000);
        }
      }
    };
    loop();

    return () => {
      stopped = true;
      controller.abort();
    };
  }, [pollId, poll, isSample, applyResults]);

  const castVote = async (optionId: string) => {
    if (!poll) return;
    setMessage(null);
    if (isSample) {
      setMessage({ tone: 'info', text: 'Voting is temporarily unavailable. Please try again shortly.' });
      return;
    }
    if (!token) {
      setMessage({ tone: 'info', text: 'Please sign in (top right) to cast your vote.' });
      return;
    }
    setBusyOption(optionId);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/votes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          pollId: poll._id,
          optionId,
          pollSnapshot: {
            question: poll.question,
            options: poll.options,
            closesAt: poll.closesAt,
            status: poll.status,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setMessage({ tone: 'info', text: 'You have already voted in this poll.' });
        return;
      }
      if (!res.ok) {
        setMessage({ tone: 'error', text: json?.message || 'Your vote could not be counted. Please try again.' });
        return;
      }
      setMyChoice(optionId);
      if (json?.data?.results) applyResults(json.data.results);
    } catch {
      setMessage({ tone: 'error', text: 'We could not reach MSA Life right now. Please try again.' });
    } finally {
      setBusyOption(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" aria-busy="true">
        <div className="h-4 w-24 bg-muted rounded" />
        <div className="h-8 w-3/4 bg-muted rounded" />
        <div className="h-40 bg-muted rounded-xl" />
      </div>
    );
  }

  if (notFound || !poll) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">We couldn&apos;t find that poll</h1>
        <p className="text-sm text-muted-foreground">It may have been removed by the organisers.</p>
        <Link href="/polls" className="text-sm font-medium text-secondary hover:underline">
          Back to all polls
        </Link>
      </div>
    );
  }

  const closed = (results?.status ?? poll.status) === 'closed';
  const hasVoted = !!myChoice;
  const showResults = hasVoted || closed;
  const total = results?.totalVotes ?? 0;
  const leading = results?.options.reduce((a, b) => (b.votes > a.votes ? b : a), results.options[0]);

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/polls" className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1">
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> All polls
      </Link>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary">
            {poll.category}
          </span>
          {closed ? (
            <span className="text-xs font-medium text-muted-foreground inline-flex items-center gap-1">
              <Lock className="w-3 h-3" aria-hidden="true" /> Voting closed
            </span>
          ) : (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${live ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-500/50'}`} aria-hidden="true" />
              {live ? 'Live results' : 'Open for voting'}
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{poll.question}</h1>
        {poll.description && <p className="text-sm text-muted-foreground">{poll.description}</p>}
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground pt-1">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {closed ? 'Closed' : 'Closes'} {formatDate(poll.closesAt)}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            {total} {total === 1 ? 'vote' : 'votes'}
          </span>
          <span>By {poll.createdByName}</span>
        </div>
      </section>

      {poll.linkedEvent && (
        <section className="rounded-xl border border-border bg-muted/40 p-4 flex gap-3">
          <CalendarDays className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm">
            {poll.linkedEvent.title ? (
              <>
                <p className="font-medium">Feedback for: {poll.linkedEvent.title}</p>
                <p className="text-xs text-muted-foreground">
                  Hosted by {poll.linkedEvent.clubName}
                  {poll.linkedEvent.startTime ? ` · ${formatDate(poll.linkedEvent.startTime)}` : ''}
                </p>
                <Link href="/events" className="text-xs font-medium text-secondary hover:underline">
                  View campus events
                </Link>
              </>
            ) : (
              <p className="text-muted-foreground">This poll collects feedback about a campus event.</p>
            )}
          </div>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-3">
        <p className="text-sm font-medium">
          {showResults
            ? hasVoted
              ? 'Thanks for voting! Here is how everyone voted so far.'
              : 'Final results'
            : 'Tap an option to vote'}
        </p>

        <ul className="space-y-2.5">
          {(results?.options ?? poll.options.map((o) => ({ ...o, votes: 0, percentage: 0 }))).map((opt) => {
            const mine = myChoice === opt.optionId;
            const isLeading = showResults && total > 0 && leading?.optionId === opt.optionId;
            return (
              <li key={opt.optionId}>
                <button
                  type="button"
                  disabled={showResults || busyOption !== null}
                  onClick={() => castVote(opt.optionId)}
                  aria-label={showResults ? `${opt.label}: ${opt.percentage}%` : `Vote for ${opt.label}`}
                  className={`relative w-full overflow-hidden rounded-lg border text-left px-4 py-3 transition-colors ${
                    mine
                      ? 'border-secondary'
                      : showResults
                        ? 'border-border'
                        : 'border-border hover:border-secondary hover:bg-muted/50'
                  } disabled:cursor-default`}
                >
                  {showResults && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 transition-[width] duration-700 ease-out ${
                        isLeading ? 'bg-secondary/20' : 'bg-muted'
                      }`}
                      style={{ width: `${opt.percentage}%` }}
                    />
                  )}
                  <span className="relative flex items-center justify-between gap-3">
                    <span className="text-sm font-medium inline-flex items-center gap-2">
                      {mine && <CheckCircle2 className="w-4 h-4 text-secondary" aria-hidden="true" />}
                      {opt.label}
                      {busyOption === opt.optionId && (
                        <span className="text-xs text-muted-foreground">Counting…</span>
                      )}
                    </span>
                    {showResults && (
                      <span className="text-sm tabular-nums text-muted-foreground">
                        <strong className="text-foreground">{opt.percentage}%</strong>
                        <span className="hidden sm:inline"> · {opt.votes}</span>
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {message && (
          <p
            className={`text-xs px-3 py-2 rounded-lg ${
              message.tone === 'error' ? 'text-destructive bg-destructive/10' : 'text-foreground bg-muted'
            }`}
          >
            {message.text}
          </p>
        )}

        {!showResults && !user && (
          <p className="text-xs text-muted-foreground">Sign in with your MSA account to vote. One vote per student.</p>
        )}
      </section>

      <p className="text-xs text-muted-foreground">
        Votes are anonymous.{' '}
        <Link href="/polls/guidelines" className="text-secondary hover:underline">
          Read the voting guidelines
        </Link>
      </p>
    </div>
  );
}
