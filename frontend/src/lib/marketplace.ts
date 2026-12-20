import { API_GATEWAY_URL } from './api';

export const CATEGORIES = ['Textbooks', 'Electronics', 'Supplies'] as const;
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;

export interface Listing {
  _id: string;
  title: string;
  description: string;
  category: typeof CATEGORIES[number];
  condition: typeof CONDITIONS[number];
  priceEgp: number;
  sellerId: string;
  sellerName: string;
  status: 'available' | 'sold';
  offerCount: number;
  latestOffer?: { offerId: string; offerAmountEgp: number; receivedAt: string };
}

export interface Offer {
  _id: string;
  listingId: string;
  listingTitle: string;
  askingPrice: number;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  buyerName: string;
  offerAmountEgp: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  listingNotified: boolean;
}

export interface Review {
  _id: string;
  offerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
}

export interface SellerRating {
  averageRating: number | null;
  count: number;
}

export function egp(amount: number) {
  return new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP' }).format(amount);
}

export class MarketplaceError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function marketplace<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${API_GATEWAY_URL}/api/${path}`, {
      ...options, headers, signal: options.signal ?? AbortSignal.timeout(8000),
    });
  } catch {
    throw new MarketplaceError('The marketplace is temporarily unavailable. Please try again.', 503);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    const message = response.status === 401 ? 'Please sign in again.' :
      response.status === 403 ? 'This action is available to eligible students.' :
      response.status === 409 && typeof result?.message === 'string' ? result.message :
      response.status === 404 ? 'This item is no longer available.' :
      response.status === 400 ? 'Check the details you entered and try again.' :
      'The marketplace is temporarily unavailable. Please try again.';
    throw new MarketplaceError(message, response.status);
  }
  return result.data as T;
}
