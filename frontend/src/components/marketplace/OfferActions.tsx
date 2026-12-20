'use client';

import { FormEvent, useState } from 'react';
import { marketplace, Offer, Review } from '@/lib/marketplace';
import { buttonClass, inputClass, secondaryButtonClass } from './MarketplaceNav';

export function OfferActions({ offer, incoming, anotherAccepted, token, refresh }: {
  offer: Offer; incoming: boolean; anotherAccepted: boolean; token: string; refresh: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [review, setReview] = useState<Review | null | undefined>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function update(input: Record<string, unknown>) {
    return run(async () => {
      await marketplace(`offers/${offer._id}`, { method: 'PATCH', body: JSON.stringify(input) }, token);
      setEditing(false);
      refresh();
    });
  }

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const contents = { rating: Number(data.get('rating')), comment: data.get('comment') };
    void run(async () => {
      await marketplace(review ? `reviews/${review._id}` : 'reviews', {
        method: review ? 'PATCH' : 'POST',
        body: JSON.stringify(review ? contents : { ...contents, offerId: offer._id }),
      }, token);
      setReview(undefined);
      setNotice('Your review was saved.');
    });
  }

  return (
    <div className="space-y-2">
      {offer.status === 'pending' && (
        <div className="flex flex-wrap gap-2">
          {incoming ? (
            <>
              <button type="button" disabled={busy || anotherAccepted} className={buttonClass} onClick={() => void update({ status: 'accepted' })}>Accept</button>
              <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => void update({ status: 'rejected' })}>Decline</button>
            </>
          ) : (
            <>
              <button type="button" disabled={busy || anotherAccepted} className={secondaryButtonClass} onClick={() => setEditing(!editing)}>{editing ? 'Cancel edit' : 'Edit offer'}</button>
              <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => void run(async () => {
                await marketplace(`offers/${offer._id}`, { method: 'DELETE' }, token);
                refresh();
              })}>Withdraw</button>
            </>
          )}
        </div>
      )}
      {anotherAccepted && <p className="text-xs text-muted-foreground">Another offer for this item was accepted.</p>}
      {!incoming && !offer.listingNotified && (
        <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => void run(async () => {
          const result = await marketplace<Offer>(`offers/${offer._id}/retry-notification`, { method: 'POST' }, token);
          setNotice(result.listingNotified ? 'The seller was notified.' : 'The seller’s listing could not be updated. Try again shortly.');
          refresh();
        })}>Retry seller notification</button>
      )}
      {editing && offer.status === 'pending' && !anotherAccepted && (
        <form className="space-y-2" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          void update({ offerAmountEgp: Number(data.get('amount')), message: data.get('message') });
        }}>
          <label className="block space-y-1 text-sm">Amount in EGP
            <input name="amount" className={inputClass} type="number" min="0.01" max="1000000" step="0.01" required defaultValue={offer.offerAmountEgp} />
          </label>
          <label className="block space-y-1 text-sm">Message
            <textarea name="message" className={inputClass} maxLength={500} defaultValue={offer.message} />
          </label>
          <button disabled={busy} className={buttonClass}>Save offer</button>
        </form>
      )}
      {!incoming && offer.status === 'accepted' && (
        review === undefined ? (
          <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => void run(async () => {
            const reviews = await marketplace<Review[]>(`reviews?sellerId=${offer.sellerId}`, { cache: 'no-store' }, token);
            setReview(reviews.find((item) => item.offerId === offer._id) ?? null);
          })}>Review seller</button>
        ) : (
          <form className="space-y-2" onSubmit={submitReview}>
            <label className="block space-y-1 text-sm">Rating
              <select className={inputClass} name="rating" defaultValue={review?.rating ?? 5}>
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} out of 5</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm">Comment (optional)
              <textarea className={inputClass} name="comment" maxLength={1000} defaultValue={review?.comment} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy} className={buttonClass}>Save review</button>
              <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => setReview(undefined)}>Cancel</button>
              {review && <button type="button" disabled={busy} className={secondaryButtonClass} onClick={() => void run(async () => {
                await marketplace(`reviews/${review._id}`, { method: 'DELETE' }, token);
                setReview(undefined);
                setNotice('Your review was removed.');
              })}>Remove review</button>}
            </div>
          </form>
        )
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </div>
  );
}
