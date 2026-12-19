'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, CheckCircle2, MapPin, Plus, Search, X } from 'lucide-react';
import { API_GATEWAY_URL, ITEM_CATEGORIES, friendlyError } from '@/lib/api';
import { LostReport } from '@/lib/types';
import { useAuth } from '../AuthContext';
import { formatDay } from './LostFoundNav';

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary';

const today = () => new Date().toISOString().slice(0, 10);

interface Props {
  initialReports: LostReport[];
  offline: boolean;
}

export function LostReportsBoard({ initialReports, offline }: Props) {
  const router = useRouter();
  const { user, token } = useAuth();
  const [reports, setReports] = useState(initialReports);
  const [statusFilter, setStatusFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [formCategory, setFormCategory] = useState('Other');
  const [lastSeenLocation, setLastSeenLocation] = useState('');
  const [lostDate, setLostDate] = useState(today());
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isStaff = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .filter((r) => category === 'All' || r.category === category)
      .filter(
        (r) =>
          !q ||
          r.itemName.toLowerCase().includes(q) ||
          r.lastSeenLocation.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q),
      );
  }, [reports, statusFilter, category, query]);

  const openForm = () => {
    setNotice(null);
    if (offline) {
      setNotice('The board is read-only for a moment. Please try again shortly.');
      return;
    }
    if (!token) {
      setNotice('Please sign in (top right) to post a missing item notice.');
      return;
    }
    setFormOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/lost-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          itemName,
          category: formCategory,
          lastSeenLocation,
          lostDate: new Date(lostDate).toISOString(),
          ...(description ? { description } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'Your notice could not be posted. Please try again.'));
      setReports((prev) => [json.data, ...prev]);
      setFormOpen(false);
      setItemName('');
      setLastSeenLocation('');
      setDescription('');
      setStatusFilter('open');
      setNotice('Your notice is on the board. We hope it turns up soon!');
      router.refresh();
    } catch (err: any) {
      setFormError(err?.message || 'Your notice could not be posted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const markFound = async (report: LostReport) => {
    setNotice(null);
    setBusyId(report._id);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/lost-reports/${report._id}/resolve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'Could not update this notice.'));
      setReports((prev) => prev.map((r) => (r._id === report._id ? { ...r, ...json.data } : r)));
      setNotice('Great news — marked as found.');
      router.refresh();
    } catch (err: any) {
      setNotice(err?.message || 'Could not update this notice.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Search missing items</span>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search missing items"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
          />
        </label>
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-lg border border-border bg-card text-sm"
        >
          <option value="All">All categories</option>
          {ITEM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="inline-flex rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Status">
          {(['open', 'resolved', 'all'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              aria-pressed={statusFilter === s}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                statusFilter === s ? 'bg-primary text-on-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {s === 'open' ? 'Still missing' : s === 'resolved' ? 'Found' : 'All'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={openForm}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          I lost something
        </button>
      </div>

      {notice && (
        <p className="text-xs rounded-lg border border-border bg-muted/60 px-4 py-2.5" role="status">
          {notice}
        </p>
      )}

      {formOpen && (
        <form onSubmit={submit} className="rounded-xl border border-secondary/50 bg-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 flex items-center justify-between">
            <h2 className="text-base font-semibold">Post a missing item notice</h2>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Close form" className="p-1.5 rounded-lg hover:bg-muted">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lr-name" className="block text-xs font-medium mb-1">What did you lose?</label>
            <input id="lr-name" required minLength={2} maxLength={80} value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Navy blue backpack" className={inputClass} />
          </div>
          <div>
            <label htmlFor="lr-cat" className="block text-xs font-medium mb-1">Category</label>
            <select id="lr-cat" value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={inputClass}>
              {ITEM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lr-date" className="block text-xs font-medium mb-1">When did you lose it?</label>
            <input id="lr-date" type="date" required max={today()} value={lostDate} onChange={(e) => setLostDate(e.target.value)} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lr-loc" className="block text-xs font-medium mb-1">Where did you last see it?</label>
            <input id="lr-loc" required minLength={2} maxLength={120} value={lastSeenLocation} onChange={(e) => setLastSeenLocation(e.target.value)} placeholder="e.g. Food court, near the windows" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lr-desc" className="block text-xs font-medium mb-1">Anything that helps people recognise it? <span className="text-muted-foreground font-normal">(optional)</span></label>
            <textarea id="lr-desc" rows={3} maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Colour, brand, stickers… (keep private details like card numbers to yourself)" className={inputClass} />
          </div>
          {formError && <p className="sm:col-span-2 text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{formError}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-3.5 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95 disabled:opacity-60">
              {submitting ? 'Posting…' : 'Post notice'}
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-1">
          <p className="text-sm font-medium">Nothing here right now</p>
          <p className="text-xs text-muted-foreground">Try a different filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((r) => {
            const resolved = r.status === 'resolved';
            const canResolve = !resolved && !!user && (r.reporterId === user.id || isStaff);
            return (
              <article key={r._id} className="rounded-xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">{r.category}</span>
                  {resolved ? (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Found
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-accent">Still missing</span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{r.itemName}</h3>
                  {r.description && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{r.description}</p>}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{r.lastSeenLocation}</span>
                  <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />{formatDay(r.lostDate)}</span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                  <span className="text-muted-foreground">Posted by {r.reporterName}</span>
                  {canResolve && (
                    <button
                      type="button"
                      onClick={() => markFound(r)}
                      disabled={busyId === r._id}
                      className="px-3 py-1.5 rounded-lg border border-border font-medium hover:bg-muted disabled:opacity-60"
                    >
                      {busyId === r._id ? 'Saving…' : 'Mark as found'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
