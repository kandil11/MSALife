'use client';
import Link from 'next/link';
import { Clock, MapPin, ArrowRight } from 'lucide-react';
import type { Outlet, Item } from './data';
import { useCatalog } from './use-catalog';
export default function Directory({
  initialOutlets,
  initialItems,
}: {
  initialOutlets: Outlet[] | null;
  initialItems: Item[] | null;
}) {
  const current = useCatalog('all');
  const outlets = current?.outlets ?? initialOutlets;
  const items = current?.items ?? initialItems;
  return (
    <>
      {current && (!current.outlets || !current.items) && (
        <p role="status">
          Some details couldn’t be verified. Retrying automatically…
        </p>
      )}
      {!outlets?.length && (
        <p>
          {outlets
            ? 'No outlets have posted a menu yet.'
            : 'We couldn’t load the outlets. Please try again shortly.'}
        </p>
      )}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {outlets?.map((o) => {
          const times = items
            ?.filter((m) => m.outletId === o._id && m.isAvailable)
            .map((m) => m.prepMinutes);
          return (
            <Link
              key={o._id}
              href={'/food-court/' + o._id}
              className="block rounded-2xl border border-border p-5 bg-card hover:border-secondary space-y-3"
            >
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-accent">{o.cuisineType}</span>
                <span
                  className={
                    current?.outlets && o.isOpen
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-muted-foreground'
                  }
                >
                  {!current
                    ? 'Checking hours…'
                    : !current.outlets
                      ? 'Status unknown'
                      : o.isOpen
                        ? 'Open now'
                        : 'Closed'}
                </span>
              </div>
              <h2 className="font-semibold text-xl">{o.name}</h2>
              <p className="flex items-center gap-2 text-sm">
                <MapPin size={15} />
                {[o.building, o.zone].filter(Boolean).join(' · ')}
              </p>
              <p className="flex items-center gap-2 text-sm">
                <Clock size={15} />
                {o.openHours}
              </p>
              <div className="flex justify-between items-center pt-3 border-t border-border text-secondary text-sm">
                {current?.outlets && current.items && o.isOpen && times?.length
                  ? 'From ' + Math.min(...times) + ' min'
                  : 'View menu'}
                <ArrowRight size={16} />
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
