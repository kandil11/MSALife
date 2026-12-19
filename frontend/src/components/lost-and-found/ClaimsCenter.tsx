'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Bell, BellRing, CheckCircle2, Clock, Inbox, LogIn, ShieldCheck, XCircle } from 'lucide-react';
import { API_GATEWAY_URL, SAMPLE_FOUND_ITEMS, friendlyError } from '@/lib/api';
import { ClaimAlert, ClaimAlertsResponse, FoundItem, ItemClaim } from '@/lib/types';
import { useAuth } from '../AuthContext';
import { formatDay } from './LostFoundNav';

const POLL_EVERY_MS = 4000;

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary';

const STATUS_BADGE: Record<ItemClaim['status'], { text: string; className: string; icon: typeof Clock }> = {
  pending: {
    text: 'Being reviewed',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    icon: Clock,
  },
  approved: {
    text: 'Approved',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    icon: CheckCircle2,
  },
  rejected: {
    text: 'Not approved',
    className: 'bg-muted text-muted-foreground',
    icon: XCircle,
  },
};

function timeAgo(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return formatDay(iso);
}

export function ClaimsCenter() {
  const params = useSearchParams();
  const { user, token } = useAuth();
  const isStaff = user?.role === 'Admin' || user?.role === 'Vendor/Club Admin';

  const [items, setItems] = useState<FoundItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>(params.get('item') || '');
  const [proof, setProof] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [myClaims, setMyClaims] = useState<ItemClaim[]>([]);
  const [reviewQueue, setReviewQueue] = useState<ItemClaim[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<ClaimAlert[]>([]);
  const [toast, setToast] = useState<ClaimAlert | null>(null);
  const [live, setLive] = useState(false);
  const seenKeys = useRef<Set<string>>(new Set());

  // ---- found items for the picker -------------------------------------------------
  useEffect(() => {
    fetch(`${API_GATEWAY_URL}/api/found-items?status=unclaimed`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list: FoundItem[] = Array.isArray(json?.data) ? json.data : [];
        setItems(list.length > 0 ? list : SAMPLE_FOUND_ITEMS.filter((i) => i.status === 'unclaimed'));
      })
      .catch(() => setItems(SAMPLE_FOUND_ITEMS.filter((i) => i.status === 'unclaimed')));
  }, []);

  // ---- my claims + staff review queue --------------------------------------------
  const loadClaims = useCallback(async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const mine = await fetch(`${API_GATEWAY_URL}/api/item-claims/mine`, { headers }).then((r) =>
        r.ok ? r.json() : null,
      );
      if (Array.isArray(mine?.data)) setMyClaims(mine.data);
      if (isStaff) {
        const queue = await fetch(`${API_GATEWAY_URL}/api/item-claims?status=pending`, { headers }).then((r) =>
          r.ok ? r.json() : null,
        );
        if (Array.isArray(queue?.data)) setReviewQueue(queue.data);
      }
    } catch {
      // keep what we have
    }
  }, [token, isStaff]);

  useEffect(() => {
    setMyClaims([]);
    setReviewQueue([]);
    loadClaims();
  }, [loadClaims]);

  // ---- live claim notifications (checks every 4 seconds) -------------------------
  useEffect(() => {
    if (!token) {
      setLive(false);
      setAlerts([]);
      seenKeys.current = new Set();
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let since: string | undefined;
    let firstRound = true;

    const tick = async () => {
      if (cancelled) return;
      // Pause while the tab is hidden; resume on the next tick.
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        timer = setTimeout(tick, POLL_EVERY_MS);
        return;
      }
      try {
        const url = `${API_GATEWAY_URL}/api/item-claims/alerts${since ? `?since=${encodeURIComponent(since)}` : ''}`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const json = await res.json();
        const body: ClaimAlertsResponse = json.data;
        since = body.nextSince;

        const fresh = body.alerts.filter((a) => !seenKeys.current.has(a.key));
        fresh.forEach((a) => seenKeys.current.add(a.key));

        if (fresh.length > 0) {
          setAlerts((prev) => [...fresh.slice().reverse(), ...prev].slice(0, 20));
          if (!firstRound) {
            setToast(fresh[fresh.length - 1]);
            loadClaims();
          }
        }
        firstRound = false;
        if (!cancelled) setLive(true);
      } catch {
        if (!cancelled) setLive(false);
      }
      if (!cancelled) timer = setTimeout(tick, POLL_EVERY_MS);
    };

    tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [token, loadClaims]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  // ---- actions -------------------------------------------------------------------
  const selected = items.find((i) => i._id === selectedId);

  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    if (!selected) {
      setFormError('Please choose the item you are claiming.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/item-claims`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          foundItemId: selected._id,
          itemName: selected.itemName,
          itemCategory: selected.category,
          foundLocation: selected.foundLocation,
          dropoffDesk: selected.dropoffDesk,
          verificationProof: proof,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'Your claim could not be sent. Please try again.'));
      setMyClaims((prev) => [json.data, ...prev]);
      setProof('');
      setSelectedId('');
      setFormSuccess('Claim sent! You will see an update here as soon as campus security reviews it.');
    } catch (err: any) {
      setFormError(err?.message || 'Your claim could not be sent. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const withdraw = async (claim: ItemClaim) => {
    setBusyId(claim._id);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/item-claims/${claim._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setMyClaims((prev) => prev.filter((c) => c._id !== claim._id));
    } finally {
      setBusyId(null);
    }
  };

  const review = async (claim: ItemClaim, status: 'approved' | 'rejected') => {
    setBusyId(claim._id);
    try {
      const note = reviewNotes[claim._id]?.trim();
      const res = await fetch(`${API_GATEWAY_URL}/api/item-claims/${claim._id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(note ? { status, reviewNote: note } : { status }),
      });
      if (res.ok) await loadClaims();
    } finally {
      setBusyId(null);
    }
  };

  // ---- signed-out view -----------------------------------------------------------
  if (!token) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
        <LogIn className="w-6 h-6 mx-auto text-primary dark:text-secondary" aria-hidden="true" />
        <p className="text-sm font-semibold">Sign in to claim an item</p>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          We use your MSA account so campus security knows who is collecting the item. Use the Sign in
          button at the top right, then come back to this page.
        </p>
        <Link href="/lost-and-found" className="inline-block text-xs font-medium text-secondary hover:underline">
          Browse found items first
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm rounded-xl border border-secondary/40 bg-card shadow-lg p-4 flex gap-3"
        >
          <BellRing className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
          <p className="text-sm">{toast.message}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Claim form */}
        <form onSubmit={submitClaim} className="lg:col-span-2 rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-base font-semibold">Claim this item</h2>

          <div>
            <label htmlFor="claim-item" className="block text-xs font-medium mb-1">Which item is yours?</label>
            <select id="claim-item" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className={inputClass}>
              <option value="">Choose an item…</option>
              {items.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.itemName} — {i.foundLocation} ({formatDay(i.foundDate)})
                </option>
              ))}
            </select>
            {selected && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Kept at <strong className="text-foreground">{selected.dropoffDesk}</strong>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="claim-proof" className="block text-xs font-medium mb-1">How can you prove it is yours?</label>
            <textarea
              id="claim-proof"
              required
              minLength={15}
              maxLength={800}
              rows={4}
              value={proof}
              onChange={(e) => setProof(e.target.value)}
              placeholder="Describe something only the owner would know — your lock screen, a scratch or sticker, what is inside, the serial number…"
              className={inputClass}
            />
            <p className="text-[11px] text-muted-foreground mt-1">{proof.trim().length}/15 characters minimum</p>
          </div>

          {formError && <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{formError}</p>}
          {formSuccess && (
            <p className="text-xs rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2">{formSuccess}</p>
          )}

          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95 disabled:opacity-60">
              {submitting ? 'Sending…' : 'Send claim'}
            </button>
          </div>
        </form>

        {/* Notifications */}
        <aside className="rounded-xl border border-border bg-card p-5 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary dark:text-secondary" aria-hidden="true" />
              Notifications
            </h2>
            <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
              {live ? 'Updates automatically' : 'Reconnecting…'}
            </span>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No updates yet. We will let you know as soon as something changes.</p>
          ) : (
            <ul className="space-y-2.5 max-h-96 overflow-y-auto" aria-live="polite">
              {alerts.map((a) => (
                <li key={a.key} className="text-xs border-l-2 border-secondary/60 pl-3 py-0.5">
                  <p>{a.message}</p>
                  <p className="text-muted-foreground mt-0.5">{timeAgo(a.at)}</p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* My claims */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">My claims</h2>
        {myClaims.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
            <Inbox className="w-5 h-5 mx-auto text-muted-foreground mb-2" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">You have not claimed any items yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myClaims.map((c) => {
              const badge = STATUS_BADGE[c.status];
              const Icon = badge.icon;
              return (
                <article key={c._id} className="rounded-xl border border-border bg-card p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{c.itemName}</h3>
                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${badge.className}`}>
                      <Icon className="w-3 h-3" aria-hidden="true" />
                      {badge.text}
                    </span>
                  </div>
                  {c.status === 'approved' && (
                    <p className="text-xs">Collect it from <strong>{c.dropoffDesk || 'the Lost & Found desk'}</strong> with your student ID.</p>
                  )}
                  {c.status === 'rejected' && c.reviewNote && (
                    <p className="text-xs text-muted-foreground">Note from campus security: {c.reviewNote}</p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
                    <span>Sent {c.createdAt ? timeAgo(c.createdAt) : ''}</span>
                    {c.status === 'pending' && (
                      <button type="button" onClick={() => withdraw(c)} disabled={busyId === c._id} className="font-medium text-destructive hover:underline disabled:opacity-60">
                        Withdraw
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Staff review queue */}
      {isStaff && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary dark:text-secondary" aria-hidden="true" />
            Claims waiting for review
          </h2>
          {reviewQueue.length === 0 ? (
            <p className="text-xs text-muted-foreground">All caught up — no claims waiting.</p>
          ) : (
            <div className="space-y-3">
              {reviewQueue.map((c) => (
                <article key={c._id} className="rounded-xl border border-border bg-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{c.itemName}</h3>
                    <span className="text-xs text-muted-foreground">
                      {c.claimantName} · {c.dropoffDesk}
                    </span>
                  </div>
                  <p className="text-sm bg-muted/60 rounded-lg px-3 py-2">{c.verificationProof}</p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      aria-label="Note for the student (optional)"
                      placeholder="Note for the student (optional)"
                      value={reviewNotes[c._id] || ''}
                      onChange={(e) => setReviewNotes((prev) => ({ ...prev, [c._id]: e.target.value }))}
                      className={inputClass}
                    />
                    <div className="flex gap-2 shrink-0">
                      <button type="button" onClick={() => review(c, 'rejected')} disabled={busyId === c._id} className="px-3.5 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted disabled:opacity-60">
                        Decline
                      </button>
                      <button type="button" onClick={() => review(c, 'approved')} disabled={busyId === c._id} className="px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95 disabled:opacity-60">
                        Approve
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
