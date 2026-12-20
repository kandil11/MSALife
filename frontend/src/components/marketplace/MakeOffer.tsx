'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { Listing, marketplace, Offer } from '@/lib/marketplace';
import { buttonClass, inputClass } from './MarketplaceNav';

export function MakeOffer({ listing }: { listing: Listing }) {
  const { token, user } = useAuth();
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || busy) return;
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await marketplace<Offer>('offers', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing._id,
          offerAmountEgp: Number(form.get('amount')),
          message: form.get('message'),
        }),
      }, token);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p role="status" className="text-sm">Offer sent. <Link className="text-secondary underline" href="/marketplace/offers">View My Offers</Link></p>;
  if (user?.id === listing.sellerId) return <Link className="text-sm text-secondary underline" href="/marketplace/offers#my-listings">Manage your listing</Link>;
  if (!open) return <button type="button" className={buttonClass} onClick={() => setOpen(true)}>Make an Offer</button>;
  if (!token || user?.role !== 'Student') return <p className="text-sm text-muted-foreground">Sign in with a student account to make an offer.</p>;

  return (
    <form className="space-y-3" onSubmit={submit}>
      <label className="block space-y-1 text-sm">Your offer in EGP
        <input autoFocus name="amount" type="number" min="0.01" max="1000000" step="0.01" required className={inputClass} />
      </label>
      <label className="block space-y-1 text-sm">Message (optional)
        <textarea name="message" maxLength={500} rows={3} className={inputClass} />
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className={buttonClass}>{busy ? 'Sending…' : 'Send offer'}</button>
    </form>
  );
}
