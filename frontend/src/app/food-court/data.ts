import { API_GATEWAY_URL } from '@/lib/api';
export type Outlet = {
  _id: string;
  name: string;
  building?: string;
  zone: string;
  cuisineType: string;
  isOpen: boolean;
  openHours: string;
};
export type Item = {
  _id: string;
  outletId: string;
  name: string;
  description: string;
  category: string;
  isAvailable: boolean;
  priceEgp: number;
  prepMinutes: number;
};
export type Line = Item & { quantity: number; outletName: string };
export async function get<T>(path: string, fresh = false): Promise<T | null> {
  try {
    const res = await fetch(API_GATEWAY_URL + '/api/' + path, {
      ...(fresh
        ? { cache: 'no-store' as const }
        : { next: { revalidate: 60 } }),
      signal: AbortSignal.timeout(4500),
    });
    return res.ok ? (await res.json()).data : null;
  } catch {
    return null;
  }
}
export const money = (value: number) =>
  value.toLocaleString('en-EG', { maximumFractionDigits: 2 }) + ' EGP';
