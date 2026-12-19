'use client';

import React, { useState } from 'react';
import { HandHeart } from 'lucide-react';
import { API_GATEWAY_URL, DROPOFF_DESKS, ITEM_CATEGORIES, friendlyError } from '@/lib/api';
import { useAuth } from '../AuthContext';

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary';

const today = () => new Date().toISOString().slice(0, 10);

export function LogFoundItemForm() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<string>('Other');
  const [foundLocation, setFoundLocation] = useState('');
  const [foundDate, setFoundDate] = useState(today());
  const [dropoffDesk, setDropoffDesk] = useState<string>(DROPOFF_DESKS[0]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('Please sign in (top right) first.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/found-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          itemName,
          category,
          foundLocation,
          foundDate: new Date(foundDate).toISOString(),
          dropoffDesk,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'We could not save this item. Please try again.'));
      setDone(true);
      setItemName('');
      setFoundLocation('');
    } catch (err: any) {
      setError(err?.message || 'We could not save this item. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <HandHeart className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold">Found something?</h2>
            <p className="text-xs text-muted-foreground">
              Thank you! Hand it to the nearest desk, then add it here so the owner can find it.
            </p>
          </div>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setDone(false);
            }}
            className="shrink-0 px-3.5 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted"
          >
            Add a found item
          </button>
        )}
      </div>

      {done && (
        <p className="text-xs rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2">
          Thanks for helping a fellow student! The item will appear on the list within a minute.
        </p>
      )}

      {open && (
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label htmlFor="fi-name" className="block text-xs font-medium mb-1">What did you find?</label>
            <input id="fi-name" required minLength={2} maxLength={80} value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Black umbrella" className={inputClass} />
            <p className="text-[11px] text-muted-foreground mt-1">Keep it general — leave out serial numbers or what is inside so only the owner can prove it.</p>
          </div>
          <div>
            <label htmlFor="fi-cat" className="block text-xs font-medium mb-1">Category</label>
            <select id="fi-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {ITEM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fi-date" className="block text-xs font-medium mb-1">When?</label>
            <input id="fi-date" type="date" required max={today()} value={foundDate} onChange={(e) => setFoundDate(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="fi-loc" className="block text-xs font-medium mb-1">Where did you find it?</label>
            <input id="fi-loc" required minLength={2} maxLength={120} value={foundLocation} onChange={(e) => setFoundLocation(e.target.value)} placeholder="e.g. Building B, room 108" className={inputClass} />
          </div>
          <div>
            <label htmlFor="fi-desk" className="block text-xs font-medium mb-1">Which desk did you hand it to?</label>
            <select id="fi-desk" value={dropoffDesk} onChange={(e) => setDropoffDesk(e.target.value)} className={inputClass}>
              {DROPOFF_DESKS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          {error && <p className="sm:col-span-2 text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{error}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-3.5 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95 disabled:opacity-60">
              {submitting ? 'Saving…' : 'Add item'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
