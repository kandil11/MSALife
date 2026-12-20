import { get, Outlet, Item, money } from '../data';
import Add from '../add';
export const dynamic = 'force-dynamic';
export default async function Page({
  params,
}: {
  params: Promise<{ outletId: string }>;
}) {
  const { outletId } = await params;
  if (!/^[a-f0-9]{24}$/.test(outletId)) return <p>Outlet not found.</p>;
  const [outlet, items] = await Promise.all([
    get<Outlet>('outlets/' + outletId, true),
    get<Item[]>('menus?outletId=' + outletId, true),
  ]);
  if (!outlet || !items)
    return <p>This menu is unavailable. Please try again later.</p>;
  return (
    <>
      <header>
        <h1 className="text-3xl font-semibold">{outlet.name}</h1>
        <p className="text-muted-foreground">
          {outlet.zone} · {outlet.openHours} ·{' '}
          {outlet.isOpen ? 'Open now' : 'Closed'}
        </p>
      </header>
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
            {outlet.isOpen && m.isAvailable ? (
              <Add item={m} outletName={outlet.name} />
            ) : (
              <span>Unavailable</span>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
