'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { ClipboardList, Store, Utensils, Plus, RefreshCw } from 'lucide-react';
import type { AuthUser } from '@/lib/types';
import { Item, money } from '../data';
import { useManager } from './link';
import EditorForm, { Editor } from './editor';
import { api, Shop, Order, stages, card, button, subtle, input } from './api';

export default function Page() {
  const { ready, manager } = useManager();
  if (!ready) return <p>Checking your account…</p>;
  if (!manager)
    return (
      <section className={card}>
        <h1 className="text-3xl">Vendor dashboard</h1>
        <p>
          Sign in with a vendor or campus admin account to manage the Food
          Court.
        </p>
      </section>
    );
  return <Dashboard key={manager.user.id} {...manager} />;
}

const sections = ['Orders', 'Menu', 'Outlet'] as const;
const actions = ['Start preparing', 'Mark ready', 'Confirm pickup'];
const icons = [ClipboardList, Utensils, Store];

function Dashboard({ user, token }: { user: AuthUser; token: string }) {
  const [shops, setShops] = useState<Shop[]>();
  const [items, setItems] = useState<Item[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, select] = useState('');
  const [tab, setTab] = useState<(typeof sections)[number]>('Orders');
  const [editor, edit] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState('');
  const [notice, notify] = useState('');
  const [orderError, setOrderError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const revision = useRef(0);
  const shop = shops?.find((s) => s._id === selected) ?? shops?.[0];
  const menu = items.filter((i) => i.outletId === shop?._id);
  const queue = orders.filter((o) => o.outletId === shop?._id);
  const active = queue.filter((o) => o.status !== 'PickedUp');
  const completed = queue.filter((o) => o.status === 'PickedUp');

  const refresh = useCallback(async () => {
    const version = ++revision.current;
    try {
      const data = await api<Order[]>(token, 'orders');
      if (version === revision.current) {
        setOrders(data);
        setLoaded(true);
        setOrderError('');
      }
    } catch (e) {
      if (version === revision.current) setOrderError((e as Error).message);
    }
  }, [token]);
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [outlets, food] = await Promise.all([
          api<Shop[]>(token, 'outlets'),
          api<Item[]>(token, 'menus'),
        ]);
        if (alive) {
          setShops(
            outlets.filter(
              (o) => user.role === 'Admin' || o.ownerUserId === user.id,
            ),
          );
          setItems(food);
        }
      } catch (e) {
        if (alive) warn((e as Error).message);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [token, user]);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    async function tick() {
      if (!document.hidden) await refresh();
      if (alive) timer = setTimeout(tick, 5000);
    }
    void tick();
    return () => {
      alive = false;
      clearTimeout(timer);
      revision.current++;
    };
  }, [refresh]);

  function clear() {
    warn('');
    notify('');
  }
  async function run(task: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      await task();
      notify(success);
      edit(undefined);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function saveShop(body: object, row?: Shop) {
    void run(async () => {
      const saved = await api<Shop>(
        token,
        row ? 'outlets/' + row._id : 'outlets',
        row ? 'PATCH' : 'POST',
        body,
      );
      setShops((prev) => [
        saved,
        ...(prev ?? []).filter((x) => x._id !== saved._id),
      ]);
      select(saved._id);
      if (!row) setTab('Menu');
    }, 'Outlet saved. The public directory may take a minute to refresh.');
  }
  function saveItem(body: object, row?: Item) {
    if (!shop) return;
    void run(async () => {
      const saved = await api<Item>(
        token,
        row ? 'menus/' + row._id : 'menus',
        row ? 'PATCH' : 'POST',
        row ? body : { ...body, outletId: shop._id },
      );
      setItems((prev) => [saved, ...prev.filter((i) => i._id !== saved._id)]);
    }, 'Menu updated.');
  }
  function removeShop(row: Shop) {
    if (!confirm('Delete ' + row.name + ' permanently? This cannot be undone.'))
      return;
    void run(async () => {
      const [food, latest] = await Promise.all([
        api<Item[]>(token, 'menus?outletId=' + row._id),
        api<Order[]>(token, 'orders'),
      ]);
      if (
        food.length ||
        latest.some((o) => o.outletId === row._id && o.status !== 'PickedUp')
      )
        throw Error(
          'Remove the remaining menu items and finish open orders first.',
        );
      await api(token, 'outlets/' + row._id, 'DELETE');
      setShops((prev) => prev?.filter((s) => s._id !== row._id));
      select('');
    }, 'Outlet deleted.');
  }
  function removeItem(row: Item) {
    if (
      !confirm('Delete ' + row.name + ' from the menu? This cannot be undone.')
    )
      return;
    void run(async () => {
      await api(token, 'menus/' + row._id, 'DELETE');
      setItems((prev) => prev.filter((x) => x._id !== row._id));
    }, 'Item deleted.');
  }
  function advance(order: Order) {
    const status = stages[stages.indexOf(order.status) + 1];
    if (!status) return;
    void run(async () => {
      try {
        const result = await api<Order>(token, 'orders/' + order._id, 'PATCH', {
          status,
        });
        revision.current++;
        setOrders((prev) =>
          prev.map((o) => (o._id === order._id ? result : o)),
        );
      } finally {
        void refresh();
      }
    }, 'Order updated.');
  }
  function open(form: Editor) {
    clear();
    edit(form);
  }
  return (
    <div className="space-y-5 min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0d4a38] p-6 text-white">
        <div>
          <p className="font-semibold text-xs uppercase tracking-widest text-[#f4d47b]">
            {user.role === 'Admin' ? 'Campus admin' : 'Vendor'}
          </p>
          <h1 className="text-3xl font-semibold mt-1">Vendor dashboard</h1>
        </div>
        {shops && !editor && (
          <button
            disabled={busy}
            className="inline-flex items-center gap-2 bg-white text-[#0d4a38] rounded-xl px-4 py-2 font-semibold text-sm"
            onClick={() => open({ kind: 'outlet' })}
          >
            <Plus size={17} />
            Add outlet
          </button>
        )}
      </header>
      {error && (
        <div role="alert" className={card}>
          {error}{' '}
          <button className="underline" onClick={() => location.reload()}>
            Refresh dashboard
          </button>
        </div>
      )}
      {notice && (
        <p className="bg-muted rounded-xl p-3 text-sm" role="status">
          {notice}
        </p>
      )}
      {!shops && !error && <p>Loading your outlets…</p>}
      {shops && !shop && !editor && (
        <section className={card}>
          <h2 className="text-2xl">Your first outlet</h2>
          <p>
            Choose Add outlet to enter your hours and location. Add your menu
            before opening for orders.
          </p>
        </section>
      )}
      {shop && !editor && (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 min-w-0 text-sm font-medium">
              Managing outlet
              <select
                className={input + ' truncate'}
                disabled={busy}
                value={shop._id}
                onChange={(e) => {
                  select(e.target.value);
                  clear();
                }}
              >
                {shops?.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} · {s.zone}
                  </option>
                ))}
              </select>
            </label>
            <button
              className={subtle}
              disabled={busy}
              onClick={() => saveShop({ isOpen: !shop.isOpen }, shop)}
            >
              <span
                className={
                  'rounded-full size-2 ' +
                  (shop.isOpen ? 'bg-emerald-500' : 'bg-slate-400')
                }
              />
              {shop.isOpen ? 'Close outlet' : 'Open outlet'}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
            {sections.map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={name}
                  aria-pressed={tab === name}
                  disabled={busy}
                  className={
                    'flex justify-center items-center gap-2 p-3 rounded-xl text-sm font-semibold ' +
                    (tab === name
                      ? 'bg-card shadow-sm'
                      : 'text-muted-foreground')
                  }
                  onClick={() => {
                    setTab(name);
                    clear();
                  }}
                >
                  <Icon className="hidden sm:block" size={16} />
                  {name}
                  {i === 0 && active.length > 0 && (
                    <span className="rounded-full bg-primary text-on-primary px-2">
                      {active.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {tab === 'Outlet' && (
            <section className={card}>
              <h2 className="text-2xl font-semibold break-words">
                {shop.name}
              </h2>
              <p>
                {shop.cuisineType} ·{' '}
                {[shop.building, shop.zone].filter(Boolean).join(', ')}
              </p>
              <p>
                {shop.openHours} · {shop.isOpen ? 'Open now' : 'Closed'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => open({ kind: 'outlet', row: shop })}
                >
                  Edit outlet
                </button>
                <button
                  className={subtle + ' text-red-700 dark:text-red-300'}
                  disabled={
                    busy ||
                    shop.isOpen ||
                    !!menu.length ||
                    !!active.length ||
                    !loaded ||
                    !!orderError
                  }
                  onClick={() => removeShop(shop)}
                >
                  Delete outlet
                </button>
              </div>
              <p className="text-sm text-muted-foreground">
                To delete an outlet, close it, finish active orders and remove
                its menu items first.
              </p>
            </section>
          )}
          {tab === 'Menu' && (
            <>
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-semibold">Menu ({menu.length})</h2>
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => open({ kind: 'item' })}
                >
                  <Plus size={16} />
                  Add item
                </button>
              </div>
              {!menu.length && <p>Add an item to start your menu.</p>}
              <div className="grid lg:grid-cols-2 gap-4">
                {menu.map((item) => (
                  <article
                    className={card + ' min-w-0 break-words'}
                    key={item._id}
                  >
                    <p className="text-sm text-muted-foreground">
                      {item.category} · {item.prepMinutes} min ·{' '}
                      {item.isAvailable ? 'Available' : 'Sold out'}
                    </p>
                    <h3 className="text-lg font-semibold">
                      {item.name} · {money(item.priceEgp)}
                    </h3>
                    <p>{item.description}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={busy}
                        className={button}
                        onClick={() =>
                          saveItem({ isAvailable: !item.isAvailable }, item)
                        }
                      >
                        {item.isAvailable ? 'Mark sold out' : 'Make available'}
                      </button>
                      <button
                        className={subtle}
                        disabled={busy}
                        onClick={() => open({ kind: 'item', row: item })}
                      >
                        Edit item
                      </button>
                      <button
                        disabled={busy}
                        className={subtle + ' text-red-700 dark:text-red-300'}
                        onClick={() => removeItem(item)}
                      >
                        Delete item
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
          {tab === 'Orders' && (
            <>
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-2xl font-semibold">Pickup queue</h2>
                  <p className="text-sm text-muted-foreground">
                    Checks for new orders every 5 seconds.
                  </p>
                </div>
                <button
                  className={subtle}
                  disabled={busy}
                  onClick={() => void refresh()}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>
              {orderError ? (
                <p role="alert">{orderError}</p>
              ) : !loaded ? (
                <p>Loading orders…</p>
              ) : (
                !active.length && (
                  <p className={card}>No orders waiting for pickup.</p>
                )
              )}
              <div className="grid lg:grid-cols-2 gap-4">
                {active
                  .slice()
                  .reverse()
                  .map((o) => (
                    <article key={o._id} className={card}>
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <h3 className="text-lg font-bold">
                          #{o._id.slice(-6).toUpperCase()}
                        </h3>
                        <span className="bg-muted text-sm px-3 py-1 rounded-full">
                          {o.status}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(o.createdAt).toLocaleString()}
                      </p>
                      <ul>
                        {o.items.map((i) => (
                          <li key={i.itemId}>
                            {i.quantity} × {i.itemName}
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>{money(o.totalEgp)}</strong>
                        <button
                          disabled={busy}
                          className={button}
                          onClick={() => advance(o)}
                        >
                          {actions[stages.indexOf(o.status)]}
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
              {!!completed.length && (
                <details className={card}>
                  <summary className="cursor-pointer font-semibold">
                    Picked up ({completed.length})
                  </summary>
                  {completed.map((o) => (
                    <p key={o._id}>
                      #{o._id.slice(-6).toUpperCase()} ·{' '}
                      {new Date(o.createdAt).toLocaleString()} ·{' '}
                      {money(o.totalEgp)}
                    </p>
                  ))}
                </details>
              )}
            </>
          )}
        </>
      )}
      {editor && (
        <EditorForm
          editor={editor}
          busy={busy}
          cancel={() => {
            edit(undefined);
            clear();
          }}
          save={(body) =>
            editor.kind === 'outlet'
              ? saveShop(body, editor.row)
              : saveItem(body, editor.row)
          }
        />
      )}
    </div>
  );
}
