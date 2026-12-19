import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Poll } from './schemas/poll.schema';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { EventsIntegrationService } from './events-integration.service';
import { VotesSyncService } from './votes-sync.service';

@Injectable()
export class PollsService {
  constructor(
    @InjectModel(Poll.name) private readonly pollModel: Model<Poll>,
    private readonly eventsIntegration: EventsIntegrationService,
    private readonly votesSync: VotesSyncService,
  ) {}

  /** Polls past their closing time are closed automatically on read. */
  private async closeExpired() {
    await this.pollModel.updateMany(
      { status: 'open', closesAt: { $lte: new Date() } },
      { $set: { status: 'closed' } },
    );
  }

  async findAll(status?: string, category?: string, eventId?: string) {
    await this.closeExpired();
    const filter: Record<string, any> = {};
    if (status === 'open' || status === 'closed') filter.status = status;
    if (category && category !== 'All') filter.category = category;
    if (eventId) filter['linkedEvent.eventId'] = eventId;
    return this.pollModel.find(filter).sort({ status: -1, closesAt: 1, createdAt: -1 }).lean();
  }

  async findOne(id: string) {
    await this.closeExpired();
    const poll = await this.pollModel.findById(id).lean();
    if (!poll) {
      throw new NotFoundException(`Poll ${id} not found`);
    }
    return poll;
  }

  listEventOptions() {
    return this.eventsIntegration.listEventOptions();
  }

  async create(dto: CreatePollDto, user: { sub?: string; name?: string }) {
    const closesAt = new Date(dto.closesAt);
    if (closesAt.getTime() <= Date.now()) {
      throw new BadRequestException('closesAt must be in the future');
    }

    const labels = dto.options.map((o) => o.trim()).filter(Boolean);
    if (new Set(labels.map((l) => l.toLowerCase())).size !== labels.length) {
      throw new BadRequestException('Poll options must be unique');
    }

    const linkedEvent = dto.eventId ? await this.eventsIntegration.resolveEvent(dto.eventId) : null;

    const poll = await this.pollModel.create({
      question: dto.question,
      description: dto.description ?? '',
      category: dto.category,
      options: labels.map((label) => ({ optionId: new Types.ObjectId().toHexString(), label })),
      closesAt,
      status: 'open',
      createdByUserId: user?.sub,
      createdByName: user?.name || 'MSA Student Union',
      linkedEvent,
    });

    await this.votesSync.pushSnapshot({
      pollId: String(poll._id),
      question: poll.question,
      options: poll.options,
      closesAt: poll.closesAt,
      status: poll.status,
    });

    return poll.toObject();
  }

  async update(id: string, dto: UpdatePollDto) {
    const $set: Record<string, any> = { ...dto };
    if (dto.closesAt) {
      $set.closesAt = new Date(dto.closesAt);
      // Extending the deadline re-opens a poll unless the caller explicitly closes it.
      if (!dto.status && $set.closesAt.getTime() > Date.now()) $set.status = 'open';
    }

    const updated = await this.pollModel.findByIdAndUpdate(id, { $set }, { new: true }).lean();
    if (!updated) {
      throw new NotFoundException(`Poll ${id} not found`);
    }

    await this.votesSync.pushSnapshot({
      pollId: String(updated._id),
      question: updated.question,
      options: updated.options,
      closesAt: updated.closesAt,
      status: updated.status,
    });

    return updated;
  }

  async close(id: string) {
    return this.update(id, { status: 'closed' });
  }

  async remove(id: string) {
    const deleted = await this.pollModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new NotFoundException(`Poll ${id} not found`);
    }
    // Tell votes-service the poll no longer accepts ballots.
    await this.votesSync.pushSnapshot({
      pollId: id,
      question: deleted.question,
      options: deleted.options,
      closesAt: deleted.closesAt,
      status: 'closed',
    });
    return { deleted: true, id };
  }
}
