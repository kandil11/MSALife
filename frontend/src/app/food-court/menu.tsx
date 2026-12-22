'use client';
import { Outlet, Item, money } from './data';
import Add from './add';
import { useCatalog } from './use-catalog';
export default function Menu({
  id,
  initialOutlet,
  initialItems,
}: {
  id: string;
  initialOutlet: Outlet | null;
  initialItems: Item[] | null;
}) {
  const current = useCatalog(id);
  const outlet = current?.outlets
    ? current.outlets.find((o) => o._id === id)
    : initialOutlet;
  const items = current?.items ?? initialItems;
  const verified = !!current?.outlets && !!current.items;
  if (!outlet || !items)
    return (
      <p>
        {current?.outlets && !outlet
          ? 'This outlet is no longer listed.'
          : 'Checking menu availability…'}
      </p>
    );
  return (
    <>
      <header>
        <h1 className="text-3xl font-semibold">{outlet.name}</h1>
        <p className="text-muted-foreground">
          {outlet.zone} · {outlet.openHours} ·{' '}
          {!current
            ? 'Checking hours…'
            : !current.outlets
              ? 'Status unknown'
              : outlet.isOpen
                ? 'Open now'
                : 'Closed'}
        </p>
      </header>
      {current && !verified && (
        <p role="status">
          We couldn’t verify availability. Retrying automatically…
        </p>
      )}
      {current?.outlets && !outlet.isOpen && (
        <p role="status" className="bg-muted rounded-xl p-4">
          This outlet is closed. You can browse the menu and order when it
          reopens.
        </p>
      )}
      {!items.length && <p>No items listed yet.</p>}
      {items.map((m) => (
        <article
          key={m._id}
          className="flex flex-wrap gap-4 justify-between items-center bg-card border border-border rounded-2xl p-5"
        >
          <div>
            <small className="text-accent">
              {m.category} · {m.prepMinutes} min
            </small>
            <h2 className="text-lg font-semibold">{m.name}</h2>
            <p className="text-muted-foreground text-sm">{m.description}</p>
          </div>
          <div className="flex items-center gap-4">
            <strong>{money(m.priceEgp)}</strong>
            {verified && outlet.isOpen && m.isAvailable ? (
              <Add item={m} outletName={outlet.name} />
            ) : (
              <span>
                {!verified
                  ? 'Checking availability…'
                  : !outlet.isOpen
                    ? 'Closed'
                    : 'Sold out'}
              </span>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
