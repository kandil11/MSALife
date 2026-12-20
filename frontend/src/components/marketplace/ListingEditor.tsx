'use client';

import { FormEvent, useState } from 'react';
import { CATEGORIES, CONDITIONS, Listing, marketplace } from '@/lib/marketplace';
import { buttonClass, inputClass, secondaryButtonClass } from './MarketplaceNav';

export function ListingEditor({ listing, token, refresh }: { listing?: Listing; token: string; refresh: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function change(method: 'POST' | 'PATCH' | 'DELETE', data?: Record<string, unknown>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await marketplace(listing ? `listings/${listing._id}` : 'listings', {
        method,
        body: data ? JSON.stringify(data) : undefined,
      }, token);
      setOpen(false);
      setConfirmRemove(false);
      setNotice(method === 'POST' ? 'Your listing was posted.' : 'Your listing was updated.');
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    void change(listing ? 'PATCH' : 'POST', { ...values, priceEgp: Number(values.priceEgp) });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={listing ? secondaryButtonClass : buttonClass} aria-expanded={open}
          disabled={busy} onClick={() => setOpen(!open)}>
          {open ? 'Close form' : listing ? 'Edit listing' : 'Post an item'}
        </button>
        {listing?.status === 'available' && (
          <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => void change('PATCH', { status: 'sold' })}>Mark as sold</button>
        )}
        {listing && !confirmRemove && (
          <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => setConfirmRemove(true)}>Remove</button>
        )}
        {confirmRemove && (
          <>
            <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => void change('DELETE')}>Confirm removal</button>
            <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => setConfirmRemove(false)}>Keep listing</button>
          </>
        )}
      </div>
      {open && (
        <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm sm:col-span-2">Title
            <input name="title" className={inputClass} required minLength={3} maxLength={100} defaultValue={listing?.title} />
          </label>
          <label className="space-y-1 text-sm">Category
            <select name="category" className={inputClass} defaultValue={listing?.category}>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">Condition
            <select name="condition" className={inputClass} defaultValue={listing?.condition}>
              {CONDITIONS.map((condition) => <option key={condition}>{condition}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">Asking price in EGP
            <input name="priceEgp" type="number" min="0.01" max="1000000" step="0.01" required className={inputClass} defaultValue={listing?.priceEgp} />
          </label>
          {listing && (
            <label className="space-y-1 text-sm">Availability
              <select name="status" className={inputClass} defaultValue={listing.status}>
                <option value="available">Available</option>
                <option value="sold">Sold</option>
              </select>
            </label>
          )}
          <label className="space-y-1 text-sm sm:col-span-2">Description
            <textarea name="description" rows={4} required minLength={5} maxLength={2000} className={inputClass} defaultValue={listing?.description} />
          </label>
          <div><button disabled={busy} className={buttonClass}>{busy ? 'Saving…' : listing ? 'Save changes' : 'Publish listing'}</button></div>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </div>
  );
}
