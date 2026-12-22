import Link from 'next/link';
import Directory from './directory';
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
      <Directory initialOutlets={outlets} initialItems={items} />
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
