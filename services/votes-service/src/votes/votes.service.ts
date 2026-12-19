import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter } from 'events';
import { Model } from 'mongoose';
import { Vote } from './schemas/vote.schema';
import { PollSnapshot } from './schemas/poll-snapshot.schema';
import { CastVoteDto } from './dto/cast-vote.dto';
import { PollSnapshotDto } from './dto/poll-snapshot.dto';

export interface PollResults {
  pollId: string;
  question: string;
  status: 'open' | 'closed';
  closesAt: Date;
  totalVotes: number;
  version: number;
  options: { optionId: string; label: string; votes: number; percentage: number }[];
}

@Injectable()
export class VotesService {
  private readonly logger = new Logger(VotesService.name);

  /** In-process bus that wakes up parked long-poll requests when a poll changes. */
  private readonly resultsBus = new EventEmitter();

  constructor(
    @InjectModel(Vote.name) private readonly voteModel: Model<Vote>,
    @InjectModel(PollSnapshot.name) private readonly snapshotModel: Model<PollSnapshot>,
  ) {
    this.resultsBus.setMaxListeners(0);
  }

  // ---------------------------------------------------------------------------
  // Snapshots (pushed by polls-service)
  // ---------------------------------------------------------------------------

  async upsertSnapshot(pollId: string, dto: PollSnapshotDto) {
    const snapshot = await this.snapshotModel
      .findOneAndUpdate(
        { pollId },
        {
          $set: {
            question: dto.question,
            options: dto.options,
            closesAt: new Date(dto.closesAt),
            status: dto.status ?? 'open',
          },
          $inc: { version: 1 },
        },
        { upsert: true, new: true },
      )
      .lean();
    await this.publish(pollId);
    return snapshot;
  }

  private effectiveStatus(snapshot: { status: string; closesAt: Date }): 'open' | 'closed' {
    if (snapshot.status === 'closed') return 'closed';
    return new Date(snapshot.closesAt).getTime() <= Date.now() ? 'closed' : 'open';
  }

  // ---------------------------------------------------------------------------
  // Voting
  // ---------------------------------------------------------------------------

  async castVote(dto: CastVoteDto, userId: string) {
    let snapshot = await this.snapshotModel.findOne({ pollId: dto.pollId }).lean();

    if (!snapshot && dto.pollSnapshot) {
      // polls-service push may have failed; accept the client-provided copy once.
      snapshot = await this.snapshotModel
        .findOneAndUpdate(
          { pollId: dto.pollId },
          {
            $setOnInsert: {
              pollId: dto.pollId,
              question: dto.pollSnapshot.question,
              options: dto.pollSnapshot.options,
              closesAt: new Date(dto.pollSnapshot.closesAt),
              status: dto.pollSnapshot.status ?? 'open',
              version: 0,
            },
          },
          { upsert: true, new: true },
        )
        .lean();
    }

    if (!snapshot) {
      throw new NotFoundException('This poll is not available for voting');
    }
    if (this.effectiveStatus(snapshot) === 'closed') {
      throw new BadRequestException('This poll is closed');
    }

    const option = snapshot.options.find((o) => o.optionId === dto.optionId);
    if (!option) {
      throw new BadRequestException('That option does not belong to this poll');
    }

    try {
      await this.voteModel.create({
        pollId: dto.pollId,
        userId,
        optionId: option.optionId,
        optionLabel: option.label,
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('You have already voted in this poll');
      }
      throw error;
    }

    await this.snapshotModel.updateOne({ pollId: dto.pollId }, { $inc: { version: 1 } });
    const results = await this.publish(dto.pollId);

    return { voted: true, optionId: option.optionId, results };
  }

  async resetVotes(pollId: string) {
    const { deletedCount } = await this.voteModel.deleteMany({ pollId });
    await this.snapshotModel.updateOne({ pollId }, { $inc: { version: 1 } });
    await this.publish(pollId);
    return { reset: true, pollId, deletedVotes: deletedCount };
  }

  async myVote(pollId: string, userId: string) {
    const vote = await this.voteModel.findOne({ pollId, userId }).lean();
    return vote ? { pollId, optionId: vote.optionId, votedAt: (vote as any).createdAt } : null;
  }

  // ---------------------------------------------------------------------------
  // Results & HTTP Long Polling
  // ---------------------------------------------------------------------------

  async getResults(pollId: string): Promise<PollResults> {
    const snapshot = await this.snapshotModel.findOne({ pollId }).lean();
    if (!snapshot) {
      throw new NotFoundException(`No results for poll ${pollId}`);
    }

    const tallies = await this.voteModel.aggregate<{ _id: string; votes: number }>([
      { $match: { pollId } },
      { $group: { _id: '$optionId', votes: { $sum: 1 } } },
    ]);
    const byOption = new Map(tallies.map((t) => [t._id, t.votes]));
    const totalVotes = tallies.reduce((sum, t) => sum + t.votes, 0);

    return {
      pollId,
      question: snapshot.question,
      status: this.effectiveStatus(snapshot),
      closesAt: snapshot.closesAt,
      totalVotes,
      version: snapshot.version,
      options: snapshot.options.map((o) => {
        const votes = byOption.get(o.optionId) ?? 0;
        return {
          optionId: o.optionId,
          label: o.label,
          votes,
          percentage: totalVotes > 0 ? Math.round((votes / totalVotes) * 1000) / 10 : 0,
        };
      }),
    };
  }

  /**
   * HTTP Long Polling:
   * - If the client's `sinceVersion` is behind, respond immediately with fresh results.
   * - Otherwise park the request until a vote/snapshot change is published for this
   *   poll, or until the timeout elapses (then respond `changed: false`).
   * The client immediately re-issues the request with the returned `version`.
   */
  async waitForResults(
    pollId: string,
    sinceVersion: number,
    timeoutMs: number,
    onAbort: (cleanup: () => void) => void,
  ): Promise<PollResults & { changed: boolean }> {
    const channel = `poll:${pollId}`;

    return new Promise((resolve, reject) => {
      let settled = false;
      let timer: NodeJS.Timeout;

      const finish = (results: PollResults, changed: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ ...results, changed });
      };

      const onChange = (results: PollResults) => {
        if (results.version > sinceVersion) finish(results, true);
      };

      const cleanup = () => {
        clearTimeout(timer);
        this.resultsBus.off(channel, onChange);
      };

      // Subscribe BEFORE reading current state so no vote can slip through the gap.
      this.resultsBus.on(channel, onChange);
      onAbort(() => {
        settled = true;
        cleanup();
      });

      this.getResults(pollId)
        .then((current) => {
          if (current.version > sinceVersion) {
            finish(current, true);
            return;
          }
          timer = setTimeout(() => finish(current, false), timeoutMs);
        })
        .catch((err) => {
          settled = true;
          cleanup();
          reject(err);
        });
    });
  }

  private async publish(pollId: string): Promise<PollResults | null> {
    try {
      const results = await this.getResults(pollId);
      this.resultsBus.emit(`poll:${pollId}`, results);
      return results;
    } catch (error: any) {
      this.logger.warn(`Could not publish results for ${pollId}: ${error?.message}`);
      return null;
    }
  }
}
