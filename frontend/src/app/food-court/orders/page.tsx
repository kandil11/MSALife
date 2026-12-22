'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthContext';
import { API_GATEWAY_URL } from '@/lib/api';
import { useCatalog } from '../use-catalog';
import { Line, money } from '../data';
const steps = ['Pending', 'Preparing', 'Ready', 'PickedUp'];
const labels = ['Order received', 'Preparing', 'Ready for pickup', 'Picked up'];
type Order = {
  _id: string;
  status: string;
  outletName: string;
  totalEgp: number;
  items: { itemId: string; itemName: string; quantity: number }[];
};
async function request(token: string, path = '', options: RequestInit = {}) {
  const response = await fetch(API_GATEWAY_URL + '/api/orders' + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) throw Error(String(response.status));
  return (await response.json()).data;
}
function Tracker({ initial, token }: { initial: Order; token: string }) {
  const [order, set] = useState(initial);
  const [notice, message] = useState('');
  useEffect(() => {
    if (initial.status === 'PickedUp') return;
    const controller = new AbortController();
    const { signal } = controller;
    let last = initial.status;
    function receive(row: Order) {
      if (!signal.aborted) {
        set(row);
        last = row.status;
        message('');
      }
    }
    async function poll() {
      while (!signal.aborted && last !== 'PickedUp') {
        try {
          receive(
            await request(
              token,
              '/' + initial._id + '/status-poll?lastStatus=' + last,
              { signal },
            ),
          );
        } catch (e) {
          if (signal.aborted) return;
          if (String(e) === 'Error: 404') {
            message('Order no longer available.');
            return;
          }
          message('Trying to reconnect…');
          await new Promise((resolve) => setTimeout(resolve, 4000));
        }
      }
    }
    const url =
      process.env.NEXT_PUBLIC_FOOD_WS_URL ||
      (location.hostname === 'localhost'
        ? 'ws://localhost:3103/orders/live'
        : '');
    if (!url) {
      void poll();
      return () => controller.abort();
    }
    const socket = new WebSocket(url);
    const timer = setTimeout(() => socket.close(), 6000);
    socket.onopen = () =>
      socket.send(JSON.stringify({ token, id: initial._id }));
    socket.onmessage = (e) => {
      clearTimeout(timer);
      receive(JSON.parse(e.data));
    };
    socket.onclose = () => {
      clearTimeout(timer);
      void poll();
    };
    return () => {
      controller.abort();
      clearTimeout(timer);
      socket.close();
    };
  }, [initial, token]);
  const index = steps.indexOf(order.status);
  return (
    <article className="rounded-2xl p-5 bg-card border border-border space-y-3">
      <div className="flex justify-between gap-3">
        <h3 className="font-semibold">
          {order.outletName} · #{order._id.slice(-6).toUpperCase()}
        </h3>
        <span>{money(order.totalEgp)}</span>
      </div>
      <p className="text-muted-foreground text-sm">
        {order.items.map((i) => i.quantity + ' × ' + i.itemName).join(', ')}
      </p>
      <p aria-live="polite" className="font-semibold text-secondary">
        {notice || labels[index]}
      </p>
      <ol className="grid grid-cols-4 gap-2 text-xs">
        {labels.map((s, i) => (
          <li
            key={s}
            className={
              'border-t-4 pt-2 ' +
              (i <= index
                ? 'border-secondary'
                : 'border-border text-muted-foreground')
            }
          >
            {s}
          </li>
        ))}
      </ol>
    </article>
  );
}
export default function Orders() {
  const { user, token } = useAuth();
  const [bag, setBag] = useState<Line[]>([]);
  const outletId = bag[0]?.outletId;
  const current = useCatalog(outletId);
  const outlet = current?.outlets?.find((o) => o._id === outletId);
  const lines = bag.map((line) => {
    const item = current?.items?.find(
      (i) => i._id === line._id && i.outletId === outletId,
    );
    return { ...line, ...item, isAvailable: !!item?.isAvailable };
  });
  const blocked = !current
    ? 'Checking availability…'
    : !current.outlets || !current.items
      ? 'Can’t check availability. Retrying automatically…'
      : !outlet
        ? 'This outlet is no longer listed.'
        : !outlet.isOpen
          ? 'This outlet is closed. You can order when it reopens.'
          : lines.some((line) => !line.isAvailable)
            ? 'Remove unavailable items to continue.'
            : '';
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, working] = useState(false);
  const [error, warn] = useState('');
  useEffect(
    () => setBag(JSON.parse(localStorage.getItem('food-bag') || '[]')),
    [],
  );
  useEffect(() => {
    setOrders([]);
    warn('');
    if (!token || user?.role !== 'Student') return;
    let active = true;
    request(token)
      .then((rows: Order[]) => {
        if (active)
          setOrders((prev) => [
            ...prev,
            ...rows.filter((r) => !prev.some((x) => x._id === r._id)),
          ]);
      })
      .catch(() => {
        if (active) warn('Couldn’t load your orders. Please refresh.');
      });
    return () => {
      active = false;
    };
  }, [token, user]);
  function save(lines: Line[]) {
    setBag(lines);
    localStorage.setItem('food-bag', JSON.stringify(lines));
  }
  async function place() {
    if (!token || !bag.length || busy || blocked) return;
    working(true);
    warn('');
    try {
      const row = await request(token, '', {
        method: 'POST',
        body: JSON.stringify({
          outletId: bag[0].outletId,
          items: bag.map((m) => ({ itemId: m._id, quantity: m.quantity })),
        }),
      });
      save([]);
      setOrders((prev) => [row, ...prev.filter((x) => x._id !== row._id)]);
    } catch {
      warn(
        'We couldn’t confirm your order. Check your orders and the menu before trying again.',
      );
    } finally {
      working(false);
    }
  }
  return (
    <>
      <h1 className="text-3xl font-semibold">Your pickup bag</h1>
      {!bag.length ? (
        <Link className="text-secondary" href="/food-court">
          Browse outlets →
        </Link>
      ) : (
        <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h2 className="font-semibold">{outlet?.name ?? bag[0].outletName}</h2>
          {blocked && (
            <p role="status" className="text-muted-foreground">
              {blocked}
            </p>
          )}
          {lines.map((m) => (
            <div key={m._id} className="flex flex-wrap items-center gap-3">
              <span className="mr-auto">
                {m.name}
                {current?.items && !m.isAvailable ? ' · Unavailable' : ''}
              </span>
              <button
                disabled={busy}
                aria-label={'Remove one ' + m.name}
                className="bg-muted rounded-full w-8 h-8"
                onClick={() =>
                  save(
                    bag
                      .map((x) =>
                        x._id === m._id
                          ? { ...x, quantity: x.quantity - 1 }
                          : x,
                      )
                      .filter((x) => x.quantity),
                  )
                }
              >
                −
              </button>
              {m.quantity}
              <button
                aria-label={'Add one ' + m.name}
                disabled={
                  busy || !outlet?.isOpen || !m.isAvailable || m.quantity >= 20
                }
                className="bg-muted rounded-full w-8 h-8"
                onClick={() =>
                  save(
                    bag.map((x) =>
                      x._id === m._id ? { ...x, quantity: x.quantity + 1 } : x,
                    ),
                  )
                }
              >
                +
              </button>
              <span>{money(m.priceEgp * m.quantity)}</span>
            </div>
          ))}
          <p className="border-t border-border pt-4 font-semibold">
            Estimated total ·{' '}
            {money(lines.reduce((sum, m) => sum + m.priceEgp * m.quantity, 0))}
          </p>
          <p className="text-sm text-muted-foreground">
            Pickup only. No online charge. Current menu prices apply.
          </p>
          {token && user?.role === 'Student' ? (
            <button
              className="rounded-xl bg-secondary text-white dark:text-slate-950 px-5 py-3 disabled:opacity-60"
              disabled={busy || !!blocked}
              onClick={place}
            >
              {busy ? 'Placing order…' : 'Place pickup order'}
            </button>
          ) : (
            <p>Sign in with a student account to order.</p>
          )}
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      {orders.length > 0 && (
        <h2 className="font-semibold text-xl">Your orders</h2>
      )}
      {token &&
        orders.map((row) => (
          <Tracker initial={row} token={token} key={row._id} />
        ))}
    </>
  );
}
