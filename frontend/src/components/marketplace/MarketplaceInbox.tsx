'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { egp, Listing, marketplace, Offer } from '@/lib/marketplace';
import { ListingEditor } from './ListingEditor';
import { OfferActions } from './OfferActions';
import { cardClass, secondaryButtonClass } from './MarketplaceNav';

export function MarketplaceInbox({ token, userId }: { token: string; userId: string }) {
  const [offers, setOffers] = useState<Offer[]>();
  const [listings, setListings] = useState<Listing[]>();
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [error, setError] = useState('');
  const [activeRequest, setActiveRequest] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    const sync = async () => {
      const request = { cache: 'no-store' as const, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) };
      const results = await Promise.allSettled([
        marketplace<Offer[]>('offers', request, token),
        marketplace<Listing[]>('listings/mine', request, token),
      ]);
      if (cancelled) return;
      const [nextOffers, nextListings] = results;
      if (nextOffers.status === 'fulfilled') setOffers(nextOffers.value);
      if (nextListings.status === 'fulfilled') setListings(nextListings.value);
      const failure = results.find((result) => result.status === 'rejected');
      setError(failure?.status === 'rejected' ? failure.reason.message : '');
      timer = setTimeout(sync, 2500);
    };
    void sync();
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [token, activeRequest]);

  const refresh = () => setActiveRequest((current) => current + 1);
  const visible = offers?.filter((offer) => tab === 'received' ? offer.sellerId === userId : offer.buyerId === userId);
  const acceptedListings = new Set(offers?.filter((offer) => offer.status === 'accepted').map((offer) => offer.listingId));

  return (
    <>
      {error && <p role="status" className="text-sm text-destructive">{error}</p>}
      <section className={`${cardClass} space-y-4`} aria-label="Offer inbox">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButtonClass} aria-pressed={tab === 'received'} onClick={() => setTab('received')}>
            Received ({offers?.filter((offer) => offer.sellerId === userId).length ?? 0})
          </button>
          <button type="button" className={secondaryButtonClass} aria-pressed={tab === 'sent'} onClick={() => setTab('sent')}>
            Sent ({offers?.filter((offer) => offer.buyerId === userId).length ?? 0})
          </button>
        </div>
        {!visible && !error && <p role="status" className="text-sm text-muted-foreground">Loading offers…</p>}
        {visible?.length === 0 && <p className="text-sm text-muted-foreground">No {tab === 'received' ? 'incoming offers' : 'sent offers'} yet.</p>}
        {visible && visible.length > 0 && (
          <ul className="divide-y divide-border" aria-live="polite">
            {visible.map((offer) => (
              <li key={offer._id} className="space-y-3 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link className="break-words font-semibold hover:underline" href={`/marketplace/${offer.listingId}`}>{offer.listingTitle}</Link>
                    <p className="text-sm text-muted-foreground">{tab === 'received' ? `From ${offer.buyerName}` : `To ${offer.sellerName}`}</p>
                  </div>
                  <div className="text-sm"><span className="mr-3 font-semibold">{egp(offer.offerAmountEgp)}</span>
                    <span className="rounded-full bg-muted px-2.5 py-1">{offer.status === 'rejected' ? 'Declined' : offer.status === 'accepted' ? 'Accepted' : 'Pending'}</span>
                  </div>
                </div>
                {offer.message && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{offer.message}</p>}
                <OfferActions offer={offer} incoming={tab === 'received'} anotherAccepted={offer.status === 'pending' && acceptedListings.has(offer.listingId)} token={token} refresh={refresh} />
              </li>
            ))}
          </ul>
        )}
        <Link href="/marketplace" className="inline-block text-sm font-medium text-secondary hover:underline">Browse items to make an offer</Link>
      </section>
      <section id="my-listings" className={`${cardClass} scroll-mt-6 space-y-4`}>
        <h2 className="text-xl font-semibold">My listings</h2>
        <ListingEditor token={token} refresh={refresh} />
        {listings && listings.length > 0 && (
          <ul className="divide-y divide-border">
            {listings.map((listing) => (
              <li className="space-y-2 py-4" key={listing._id}>
                <Link href={`/marketplace/${listing._id}`} className="break-words font-semibold hover:underline">{listing.title}</Link>
                <p className="text-sm text-muted-foreground">
                  {egp(listing.priceEgp)} · {listing.status === 'sold' ? 'Sold' : 'Available'} · {listing.offerCount} {listing.offerCount === 1 ? 'offer' : 'offers'}
                  {listing.latestOffer && ` · Latest offer ${egp(listing.latestOffer.offerAmountEgp)}`}
                </p>
                <ListingEditor token={token} listing={listing} refresh={refresh} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
