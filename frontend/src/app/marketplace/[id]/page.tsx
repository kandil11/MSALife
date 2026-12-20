import { notFound } from 'next/navigation';
import { Star } from 'lucide-react';
import { MakeOffer } from '@/components/marketplace/MakeOffer';
import { cardClass, MarketplaceNav } from '@/components/marketplace/MarketplaceNav';
import { egp, Listing, marketplace, MarketplaceError, Review, SellerRating } from '@/lib/marketplace';

export const dynamic = 'force-dynamic';

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound();
  const listing = await marketplace<Listing>(`listings/${id}`, { cache: 'no-store' }).catch((error) => {
    if (error instanceof MarketplaceError && error.status === 404) notFound();
    return null;
  });
  if (!listing) return <p className={cardClass}>This listing is temporarily unavailable. Please try again shortly.</p>;

  const [rating, reviews] = await Promise.all([
    marketplace<SellerRating>(`reviews/seller/${listing.sellerId}/rating`, { cache: 'no-store' }).catch(() => null),
    marketplace<Review[]>(`reviews?sellerId=${listing.sellerId}`, { cache: 'no-store' }).catch(() => null),
  ]);
  return (
    <div className="space-y-6">
      <MarketplaceNav />
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <article className={`${cardClass} space-y-4`}>
          <p className="text-sm text-muted-foreground">{listing.category} · {listing.condition}</p>
          <h1 className="break-words text-3xl font-semibold tracking-tight">{listing.title}</h1>
          <p className="text-2xl font-semibold tabular-nums">{egp(listing.priceEgp)}</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{listing.description}</p>
        </article>
        <aside className={`${cardClass} space-y-4`}>
          <div>
            <p className="text-sm text-muted-foreground">Seller</p>
            <h2 className="break-words text-lg font-semibold">{listing.sellerName}</h2>
            <p className="mt-1 flex items-center gap-2 text-sm">
              <Star size={17} className="fill-accent text-accent" aria-hidden="true" />
              {rating?.averageRating != null ? `${rating.averageRating.toFixed(1)} out of 5 (${rating.count})` :
                rating ? 'No ratings yet' : 'Ratings are temporarily unavailable'}
            </p>
          </div>
          {listing.status === 'sold' ? <p className="font-semibold">Sold</p> : <MakeOffer listing={listing} />}
        </aside>
      </div>
      {reviews && reviews.length > 0 && (
        <section className={`${cardClass} space-y-4`}>
          <h2 className="text-xl font-semibold">Seller reviews</h2>
          <ul className="divide-y divide-border">
            {reviews.map((review) => (
              <li key={review._id} className="space-y-1 py-3 text-sm">
                <p className="font-medium">{review.reviewerName} <span className="text-muted-foreground">· {review.rating}/5</span></p>
                {review.comment && <p className="whitespace-pre-wrap break-words">{review.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
