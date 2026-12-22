import { API_GATEWAY_URL } from '@/lib/api';
import type { Outlet } from '../data';

export type Shop = Outlet & { ownerUserId: string };
export const stages = ['Pending', 'Preparing', 'Ready', 'PickedUp'] as const;
export type Order = {
  _id: string;
  outletId: string;
  outletName: string;
  createdAt: string;
  status: (typeof stages)[number];
  items: { itemId: string; itemName: string; quantity: number }[];
  totalEgp: number;
};
export async function api<T>(
  token: string,
  path: string,
  method = 'GET',
  body?: object,
): Promise<T> {
  const response = await fetch(API_GATEWAY_URL + '/api/' + path, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw Error('Connection interrupted. Refresh before trying again.');
  });
  if (!response.ok) {
    const errors: Record<number, string> = {
      400: 'Check the details you entered and try again.',
      401: 'Your session has expired. Sign out and sign in again.',
      403: 'You do not have permission to manage this outlet.',
      404: 'This record is no longer available. Refresh to see the latest changes.',
      409: 'This order has changed. Check the latest status before continuing.',
    };
    throw Error(
      errors[response.status] ||
        'Could not complete the request. Please refresh and try again.',
    );
  }
  const result = await response.json();
  if (result.data == null)
    throw Error(
      'This record is no longer available. Refresh to update the dashboard.',
    );
  return result.data;
}
export const card = 'rounded-2xl border border-border bg-card p-5 space-y-4';
export const button =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold bg-primary text-on-primary disabled:opacity-50 hover:brightness-110';
export const subtle =
  'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium border border-border bg-card hover:bg-muted disabled:opacity-50';
export const input =
  'block mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-base focus:ring-2 focus:ring-secondary';
