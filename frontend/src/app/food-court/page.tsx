import Link from 'next/link';
import { Clock, MapPin, ArrowRight } from 'lucide-react';
import { get, Outlet, Item } from './data';
export const revalidate = 60;
export default async function Page() {
  const [outlets, items, events] = await Promise.all([
    get<Outlet[]>('outlets'),
    get<Item[]>('menus'),
    get<{ title: string; location: string; startTime: string }[]>(
      'outlets/events',
    ),
  ]);
  return (
    <>
      <header className="rounded-3xl bg-[#1E3A5F] p-8 text-white">
        <p className="text-blue-200 font-medium">Campus pickup</p>
        <h1 className="text-3xl font-semibold tracking-tight mt-2">
          What’s for lunch?
        </h1>
        <p className="mt-2 text-blue-100">
          Choose a spot and order ahead between classes.
        </p>
      </header>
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
                    o.isOpen
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-muted-foreground'
                  }
                >
                  {o.isOpen ? 'Open now' : 'Closed'}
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
                {times?.length
                  ? 'From ' + Math.min(...times) + ' min'
                  : 'View menu'}
                <ArrowRight size={16} />
              </div>
            </Link>
          );
        })}
      </div>
      {!!events?.length && (
        <aside>
          <Link href="/events" className="text-secondary font-semibold">
            Coming up on campus →
          </Link>
          {events.map((e) => (
            <p className="mt-2 text-sm" key={e.title + e.startTime}>
              {e.title} · {e.location} ·{' '}
              {new Date(e.startTime).toLocaleString('en-GB', {
                timeZone: 'Africa/Cairo',
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          ))}
        </aside>
      )}
    </>
  );
}
