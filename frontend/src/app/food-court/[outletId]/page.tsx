import { get, Outlet, Item } from '../data';
import Menu from '../menu';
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
  return (
    <Menu
      key={outletId}
      id={outletId}
      initialOutlet={outlet}
      initialItems={items}
    />
  );
}
