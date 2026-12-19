import { Injectable, Logger } from '@nestjs/common';
import { LinkedEvent } from './schemas/poll.schema';

export interface UpcomingEventOption {
  eventId: string;
  title: string;
  clubName: string;
  startTime: string;
}

/**
 * Teammate Service Integration:
 * Reads Student 2's Clubs & Events -> Events Service through the API Gateway
 * so a poll can collect feedback for a specific campus event.
 * Never touches events_db directly, and degrades gracefully when offline.
 */
@Injectable()
export class EventsIntegrationService {
  private readonly logger = new Logger(EventsIntegrationService.name);

  private get baseUrl() {
    const gatewayUrl = process.env.API_GATEWAY_URL || 'http://localhost:3000';
    const endpoint = process.env.EVENTS_ENDPOINT || '/api/events';
    return `${gatewayUrl}${endpoint}`;
  }

  private async getJson(url: string): Promise<any> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Events service returned HTTP ${response.status}`);
      }
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  async resolveEvent(eventId: string): Promise<LinkedEvent> {
    try {
      const body = await this.getJson(`${this.baseUrl}/${eventId}`);
      const ev = body?.data ?? body;
      return {
        eventId,
        status: 'linked',
        title: ev?.title,
        clubName: ev?.clubName,
        startTime: ev?.startTime,
        location: ev?.location,
        syncedAt: new Date().toISOString(),
      };
    } catch (error: any) {
      const reason = `Events service unreachable (${error?.message || 'network error'}) — poll saved with graceful fallback`;
      this.logger.warn(reason);
      return { eventId, status: 'fallback', reason, syncedAt: new Date().toISOString() };
    }
  }

  /** Upcoming events a club admin can attach a feedback poll to (empty list if offline). */
  async listEventOptions(): Promise<{ source: 'live' | 'fallback'; events: UpcomingEventOption[] }> {
    try {
      const body = await this.getJson(this.baseUrl);
      const list: any[] = Array.isArray(body?.data) ? body.data : [];
      return {
        source: 'live',
        events: list.map((ev) => ({
          eventId: String(ev._id),
          title: ev.title,
          clubName: ev.clubName,
          startTime: ev.startTime,
        })),
      };
    } catch (error: any) {
      this.logger.warn(`Could not list events: ${error?.message}`);
      return { source: 'fallback', events: [] };
    }
  }
}
