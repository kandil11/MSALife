'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronUp, Lightbulb, MessageCircleReply, Plus, Search, X } from 'lucide-react';
import { API_GATEWAY_URL, SUGGESTION_DEPARTMENTS } from '@/lib/api';
import { SuggestionItem } from '@/lib/types';
import { useAuth } from '../AuthContext';

const STATUS_LABEL: Record<SuggestionItem['status'], { text: string; className: string }> = {
  submitted: { text: 'New', className: 'bg-muted text-muted-foreground' },
  'under-review': {
    text: 'Under review',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  },
  implemented: {
    text: 'Implemented',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
};

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary';

interface Props {
  initialSuggestions: SuggestionItem[];
  offline: boolean;
}

export function SuggestionBoxClient({ initialSuggestions, offline }: Props) {
  const { user, token } = useAuth();
  const [suggestions, setSuggestions] = useState(initialSuggestions);
  const [myUpvotes, setMyUpvotes] = useState<Set<string>>(new Set());
  const [department, setDepartment] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [formDept, setFormDept] = useState<string>('Campus Facilities');
  const [anonymous, setAnonymous] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isModerator = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';

  useEffect(() => {
    if (!token || offline) {
      setMyUpvotes(new Set());
      return;
    }
    fetch(`${API_GATEWAY_URL}/api/suggestions/me/upvotes`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setMyUpvotes(new Set(json?.data ?? [])))
      .catch(() => undefined);
  }, [token, offline]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return suggestions
      .filter((s) => department === 'All' || s.department === department)
      .filter((s) => statusFilter === 'all' || s.status === statusFilter)
      .filter((s) => !q || s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === 'new'
          ? new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
          : b.upvotes - a.upvotes,
      );
  }, [suggestions, department, statusFilter, sort, query]);

  const requireSignIn = () => {
    if (offline) {
      setNotice('The Suggestion Box is read-only for a moment. Please try again shortly.');
      return true;
    }
    if (!token) {
      setNotice('Please sign in (top right) to share or upvote ideas.');
      return true;
    }
    return false;
  };

  const replaceItem = (updated: SuggestionItem) =>
    setSuggestions((prev) => prev.map((s) => (s._id === updated._id ? { ...s, ...updated } : s)));

  const toggleUpvote = async (s: SuggestionItem) => {
    setNotice(null);
    if (requireSignIn()) return;
    const already = myUpvotes.has(s._id);
    setBusyId(s._id);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/suggestions/${s._id}/upvote`, {
        method: already ? 'DELETE' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message);
      replaceItem(json.data);
      setMyUpvotes((prev) => {
        const next = new Set(prev);
        if (already) next.delete(s._id);
        else next.add(s._id);
        return next;
      });
    } catch {
      setNotice('Your upvote could not be saved. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const changeStatus = async (s: SuggestionItem, status: SuggestionItem['status']) => {
    const adminResponse =
      status === s.status
        ? undefined
        : window.prompt('Optional note for students (leave empty to skip):', s.adminResponse ?? '') ?? undefined;
    setBusyId(s._id);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/suggestions/${s._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status, ...(adminResponse ? { adminResponse } : {}) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message);
      replaceItem(json.data);
    } catch {
      setNotice('The status could not be updated. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/suggestions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, body, department: formDept, isAnonymous: anonymous }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message[0] : json?.message;
        setFormError(msg || 'Your idea could not be posted. Please try again.');
        return;
      }
      setSuggestions((prev) => [json.data, ...prev.filter((s) => !s._id.startsWith('6750000000000000000007'))]);
      setTitle('');
      setBody('');
      setAnonymous(false);
      setFormOpen(false);
      setSort('new');
      setNotice('Thanks! Your idea is now live on the Suggestion Box.');
    } catch {
      setFormError('We could not reach MSA Life right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ideas"
              aria-label="Search ideas"
              className="pl-9 pr-3 py-2 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-secondary w-48"
            />
          </div>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 rounded-lg border border-border bg-card text-sm"
          >
            <option value="All">All departments</option>
            {SUGGESTION_DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-lg border border-border bg-card text-sm"
          >
            <option value="all">Any status</option>
            <option value="submitted">New</option>
            <option value="under-review">Under review</option>
            <option value="implemented">Implemented</option>
          </select>
          <div className="inline-flex rounded-lg border border-border overflow-hidden text-sm" role="group" aria-label="Sort">
            {(['top', 'new'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSort(key)}
                className={`px-3 py-2 ${sort === key ? 'bg-primary text-on-primary' : 'bg-card hover:bg-muted'}`}
              >
                {key === 'top' ? 'Most upvoted' : 'Newest'}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            if (!requireSignIn()) setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:opacity-95"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> Share an idea
        </button>
      </div>

      {notice && <p className="text-xs px-3 py-2 rounded-lg bg-muted">{notice}</p>}

      {/* List */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center space-y-2">
          <Lightbulb className="w-6 h-6 text-accent mx-auto" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">No ideas match your filters yet — be the first to share one!</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((s) => {
            const upvoted = myUpvotes.has(s._id);
            const badge = STATUS_LABEL[s.status];
            return (
              <li key={s._id} className="rounded-xl border border-border bg-card p-4 sm:p-5 flex gap-4">
                <button
                  type="button"
                  onClick={() => toggleUpvote(s)}
                  disabled={busyId === s._id}
                  aria-pressed={upvoted}
                  aria-label={`${upvoted ? 'Remove upvote from' : 'Upvote'} ${s.title}`}
                  className={`shrink-0 w-14 h-16 rounded-lg border flex flex-col items-center justify-center transition-colors ${
                    upvoted
                      ? 'border-secondary bg-secondary/10 text-secondary'
                      : 'border-border hover:border-secondary hover:bg-muted'
                  }`}
                >
                  <ChevronUp className="w-5 h-5" aria-hidden="true" />
                  <span className="text-sm font-semibold tabular-nums">{s.upvotes}</span>
                </button>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${badge.className}`}>{badge.text}</span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary">
                      {s.department}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold">{s.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{s.body}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.authorName}
                    {s.createdAt ? ` · ${new Date(s.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}
                  </p>

                  {s.adminResponse && (
                    <div className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs flex gap-2">
                      <MessageCircleReply className="w-4 h-4 text-primary dark:text-secondary shrink-0" aria-hidden="true" />
                      <span>
                        <strong className="font-medium">Student Union:</strong> {s.adminResponse}
                      </span>
                    </div>
                  )}

                  {isModerator && !offline && (
                    <div className="pt-2 flex items-center gap-2 text-xs">
                      <label htmlFor={`status-${s._id}`} className="text-muted-foreground">
                        Update status:
                      </label>
                      <select
                        id={`status-${s._id}`}
                        value={s.status}
                        disabled={busyId === s._id}
                        onChange={(e) => changeStatus(s, e.target.value as SuggestionItem['status'])}
                        className="px-2 py-1 rounded-md border border-border bg-background"
                      >
                        <option value="submitted">New</option>
                        <option value="under-review">Under review</option>
                        <option value="implemented">Implemented</option>
                      </select>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Share-an-idea modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-idea-title"
            className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="share-idea-title" className="text-lg font-semibold">
                Share an idea
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Close" className="p-1.5 rounded-lg hover:bg-muted">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Title</label>
                <input
                  required
                  minLength={5}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Water refill stations in every building"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Department</label>
                <select value={formDept} onChange={(e) => setFormDept(e.target.value)} className={inputClass}>
                  {SUGGESTION_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Your idea</label>
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What's the problem, and how would you fix it?"
                  className={inputClass}
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
                Post anonymously
              </label>
              {formError && <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{formError}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? 'Posting…' : 'Post idea'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
