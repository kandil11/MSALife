import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { ListingBrowser } from '@/components/marketplace/ListingBrowser';
import { buttonClass, cardClass, MarketplaceNav } from '@/components/marketplace/MarketplaceNav';
import { Listing, marketplace } from '@/lib/marketplace';

export const revalidate = 60;

export default async function MarketplacePage() {
  const listings = await marketplace<Listing[]>('listings', { next: { revalidate: 60 } }).catch(() => null);
  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-primary p-6 text-white dark:bg-[#1E3A5F] sm:p-8">
        <div>
          <ShoppingBag className="mb-3" aria-hidden="true" />
          <h1 className="text-3xl font-semibold tracking-tight">Campus Marketplace</h1>
          <p className="mt-2 max-w-xl text-sm text-white/90">Find secondhand textbooks, calculators, and class essentials from other MSA students.</p>
        </div>
        <Link href="/marketplace/offers#my-listings" className={buttonClass}>Sell an item</Link>
      </section>
      <MarketplaceNav active="/marketplace" />
      {listings ? <ListingBrowser listings={listings} /> :
        <p role="status" className={cardClass}>Items are temporarily unavailable. Please check back shortly.</p>}
    </div>
  );
}
