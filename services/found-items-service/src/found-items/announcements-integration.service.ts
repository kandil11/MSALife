import { Injectable, Logger } from '@nestjs/common';

export interface AnnouncementSyncResult {
  status: 'synced' | 'fallback';
  announcementId?: string;
  reason?: string;
  syncedAt: string;
}

const HIGH_VALUE_CATEGORIES = ['Electronics', 'Phones', 'ID & Cards', 'Wallets & Bags'];
const HIGH_VALUE_KEYWORDS =
  /\b(laptop|macbook|ipad|tablet|phone|iphone|samsung|airpods|headphones|watch|id card|student id|passport|wallet|car key)s?\b/i;

/**
 * Teammate Service Integration (Student 7 — Campus Community → Announcements).
 * When a high-value item is turned in, post a campus-wide notice through the
 * API Gateway. 3-second timeout; the found item is always saved even if the
 * announcements service is down (graceful fallback).
 */
@Injectable()
export class AnnouncementsIntegrationService {
  private readonly logger = new Logger(AnnouncementsIntegrationService.name);

  isHighValue(item: { itemName: string; category: string; description?: string }): boolean {
    return (
      HIGH_VALUE_CATEGORIES.includes(item.category) ||
      HIGH_VALUE_KEYWORDS.test(`${item.itemName} ${item.description || ''}`)
    );
  }

  async publishFoundItemAlert(
    item: {
      id: string;
      itemName: string;
      category: string;
      foundLocation: string;
      dropoffDesk: string;
      foundDate: Date | string;
    },
    authHeader?: string,
  ): Promise<AnnouncementSyncResult> {
    const gatewayUrl = process.env.API_GATEWAY_URL || 'http://localhost:3000';
    const endpoint = process.env.ANNOUNCEMENTS_ENDPOINT || '/api/announcements';
    const url = `${gatewayUrl}${endpoint}`;

    // Deliberately generic: identifying details stay with campus security so only the real owner can prove it.
    const payload = {
      title: `[Lost & Found] ${item.category} item turned in`,
      body: `A ${item.itemName.toLowerCase()} was found near ${item.foundLocation} on ${new Date(
        item.foundDate,
      ).toLocaleDateString('en-GB')}. If it is yours, visit ${item.dropoffDesk} with proof of ownership or submit a claim on MSA Life.`,
      sourceService: 'found-items-service',
      referenceFoundItemId: item.id,
      priority: 'high',
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const reason = `Announcements service returned HTTP ${response.status}`;
        this.logger.warn(reason);
        return { status: 'fallback', reason, syncedAt: new Date().toISOString() };
      }

      const body: any = await response.json().catch(() => ({}));
      const announcementId = body?.data?._id || body?.data?.id || body?._id || 'external-ok';
      return { status: 'synced', announcementId: String(announcementId), syncedAt: new Date().toISOString() };
    } catch (error: any) {
      const reason = `Announcements service unreachable (${error?.name === 'AbortError' ? 'timeout after 3s' : error?.message || 'network error'}) - item saved with graceful fallback`;
      this.logger.warn(reason);
      return { status: 'fallback', reason, syncedAt: new Date().toISOString() };
    } finally {
      clearTimeout(timeout);
    }
  }
}
