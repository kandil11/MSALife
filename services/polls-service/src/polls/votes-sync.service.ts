import { Injectable, Logger } from '@nestjs/common';
import { PollOption, PollStatus } from './schemas/poll.schema';

/**
 * Pushes a denormalised poll snapshot (question, options, closesAt, status)
 * to votes-service. This is what lets votes-service validate ballots WITHOUT
 * ever querying polls_db (zero cross-database queries).
 */
@Injectable()
export class VotesSyncService {
  private readonly logger = new Logger(VotesSyncService.name);

  async pushSnapshot(snapshot: {
    pollId: string;
    question: string;
    options: PollOption[];
    closesAt: Date | string;
    status: PollStatus;
  }): Promise<boolean> {
    const baseUrl = process.env.VOTES_SERVICE_URL || 'http://localhost:3602';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(`${baseUrl}/votes/snapshots/${snapshot.pollId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: snapshot.question,
          options: snapshot.options,
          closesAt: new Date(snapshot.closesAt).toISOString(),
          status: snapshot.status,
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return true;
    } catch (error: any) {
      // Not fatal: the vote request also carries the snapshot as a fallback.
      this.logger.warn(`Could not push snapshot for poll ${snapshot.pollId}: ${error?.message}`);
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
}
