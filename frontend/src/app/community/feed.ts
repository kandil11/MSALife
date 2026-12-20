import { API_GATEWAY_URL } from '@/lib/api';

export type Channel = { _id: string; name: string; faculty: string; topic: string };

export async function feed<T>(path: string, options: RequestInit & { next?: { revalidate: number } }): Promise<T[] | null> {
  try {
    const response = await fetch(API_GATEWAY_URL + '/api/' + path, {
      ...options, signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;
    const { data } = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}
