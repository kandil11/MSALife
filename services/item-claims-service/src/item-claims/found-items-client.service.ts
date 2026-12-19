import { Injectable, Logger } from '@nestjs/common';

export interface FoundItemSnapshot {
  _id: string;
  itemName: string;
  category: string;
  foundLocation: string;
  dropoffDesk: string;
  finderId?: string;
  status: 'unclaimed' | 'claimed';
}

export type LookupResult =
  | { kind: 'found'; item: FoundItemSnapshot }
  | { kind: 'missing' }
  | { kind: 'unavailable'; reason: string };

/**
 * Talks to found-items-service ONLY over HTTP through the API Gateway.
 * item-claims-service never opens a connection to found_items_db.
 */
@Injectable()
export class FoundItemsClientService {
  private readonly logger = new Logger(FoundItemsClientService.name);

  private baseUrl() {
    const gateway = process.env.API_GATEWAY_URL || 'http://localhost:3000';
    return `${gateway}${process.env.FOUND_ITEMS_ENDPOINT || '/api/found-items'}`;
  }

  private async request(path: string, init: RequestInit = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      return await fetch(`${this.baseUrl()}${path}`, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
  }

  async lookup(foundItemId: string): Promise<LookupResult> {
    try {
      const res = await this.request(`/${foundItemId}`);
      if (res.status === 404) return { kind: 'missing' };
      if (!res.ok) return { kind: 'unavailable', reason: `HTTP ${res.status}` };
      const body: any = await res.json();
      const item = body?.data ?? body;
      if (!item?._id) return { kind: 'unavailable', reason: 'Unexpected response shape' };
      return { kind: 'found', item };
    } catch (error: any) {
      const reason = error?.name === 'AbortError' ? 'timeout after 3s' : error?.message || 'network error';
      this.logger.warn(`Found-items lookup failed: ${reason}`);
      return { kind: 'unavailable', reason };
    }
  }

  /** Mark the found item as claimed/unclaimed, forwarding the reviewer's JWT. */
  async setStatus(
    foundItemId: string,
    status: 'claimed' | 'unclaimed',
    claimId: string | undefined,
    authHeader?: string,
  ): Promise<{ status: 'synced' | 'fallback'; reason?: string; syncedAt: string }> {
    try {
      const res = await this.request(`/${foundItemId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(claimId ? { status, claimId } : { status }),
      });
      if (!res.ok) {
        return { status: 'fallback', reason: `Found items service returned HTTP ${res.status}`, syncedAt: new Date().toISOString() };
      }
      return { status: 'synced', syncedAt: new Date().toISOString() };
    } catch (error: any) {
      const reason = error?.name === 'AbortError' ? 'timeout after 3s' : error?.message || 'network error';
      this.logger.warn(`Found-items status sync failed: ${reason}`);
      return { status: 'fallback', reason, syncedAt: new Date().toISOString() };
    }
  }
}
