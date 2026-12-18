import { Injectable, Logger } from '@nestjs/common';

export interface AnnouncementSyncResult {
  status: 'synced' | 'fallback';
  announcementId?: string;
  reason?: string;
  syncedAt: string;
}

/**
 * Teammate Service Integration:
 * Publishes an automated campus announcement to Student 7's
 * Campus Community -> Announcements Service via the API Gateway.
 * Falls back gracefully if Student 7's service is not yet running.
 */
@Injectable()
export class AnnouncementsIntegrationService {
  private readonly logger = new Logger(AnnouncementsIntegrationService.name);

  async publishEventAnnouncement(
    event: {
      id: string;
      title: string;
      clubName: string;
      location: string;
      startTime: Date | string;
      capacity: number;
    },
    authHeader?: string,
  ): Promise<AnnouncementSyncResult> {
    const gatewayUrl = process.env.API_GATEWAY_URL || 'http://localhost:3000';
    const endpoint = process.env.ANNOUNCEMENTS_ENDPOINT || '/api/announcements';
    const url = `${gatewayUrl}${endpoint}`;

    const payload = {
      title: `[New Event] ${event.title}`,
      body: `${event.clubName} is hosting "${event.title}" at ${event.location} on ${new Date(
        event.startTime,
      ).toLocaleString()}. Capacity: ${event.capacity} seats.`,
      sourceService: 'events-service',
      referenceEventId: event.id,
      priority: 'normal',
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const reason = `Announcements service returned HTTP ${response.status}`;
        this.logger.warn(reason);
        return { status: 'fallback', reason, syncedAt: new Date().toISOString() };
      }

      const body: any = await response.json().catch(() => ({}));
      const announcementId = body?.data?._id || body?.data?.id || body?._id || 'external-ok';

      return {
        status: 'synced',
        announcementId: String(announcementId),
        syncedAt: new Date().toISOString(),
      };
    } catch (error: any) {
      const reason = `Announcements service unreachable (${error?.message || 'network error'}) — saved event with graceful fallback`;
      this.logger.warn(reason);
      return {
        status: 'fallback',
        reason,
        syncedAt: new Date().toISOString(),
      };
    }
  }
}
