import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  MessageEvent,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Observable, Subject, filter, interval, map, merge } from 'rxjs';
import { Rsvp } from './schemas/rsvp.schema';
import { CreateRsvpDto } from './dto/create-rsvp.dto';

export interface RsvpStreamPayload {
  type: 'rsvp_created' | 'rsvp_cancelled' | 'heartbeat';
  eventId?: string;
  eventTitle?: string;
  rsvpCount?: number;
  capacity?: number;
  seatsRemaining?: number;
  studentName?: string;
  timestamp: string;
}

@Injectable()
export class RsvpsService {
  private readonly logger = new Logger(RsvpsService.name);
  private readonly eventBus$ = new Subject<RsvpStreamPayload>();

  constructor(@InjectModel(Rsvp.name) private readonly rsvpModel: Model<Rsvp>) {}

  /**
   * Server-Sent Events (SSE) stream for live RSVP & seat count updates.
   * Includes a 25s heartbeat to keep proxies and serverless gateways alive.
   */
  getStream(eventId?: string): Observable<MessageEvent> {
    const updates$ = this.eventBus$.asObservable().pipe(
      filter((payload) => !eventId || payload.eventId === eventId),
      map((payload) => ({ data: payload }) as MessageEvent),
    );

    const heartbeat$ = interval(25000).pipe(
      map(
        () =>
          ({
            data: {
              type: 'heartbeat',
              eventId,
              timestamp: new Date().toISOString(),
            } as RsvpStreamPayload,
          }) as MessageEvent,
      ),
    );

    return merge(updates$, heartbeat$);
  }

  async findAll(eventId?: string, userId?: string) {
    const filterQuery: Record<string, any> = { status: 'confirmed' };
    if (eventId) filterQuery.eventId = eventId;
    if (userId) filterQuery.userId = userId;
    return this.rsvpModel.find(filterQuery).sort({ createdAt: -1 }).lean();
  }

  async getEventStats(eventId: string) {
    const confirmedCount = await this.rsvpModel.countDocuments({
      eventId,
      status: 'confirmed',
    });
    const sample = await this.rsvpModel.findOne({ eventId }).lean();
    const capacity = sample?.eventCapacity ?? 0;
    return {
      eventId,
      rsvpCount: confirmedCount,
      capacity,
      seatsRemaining: capacity > 0 ? Math.max(0, capacity - confirmedCount) : null,
    };
  }

  async createRsvp(
    dto: CreateRsvpDto,
    user: { sub: string; name?: string; email?: string },
  ) {
    const confirmedCount = await this.rsvpModel.countDocuments({
      eventId: dto.eventId,
      status: 'confirmed',
    });

    const existing = await this.rsvpModel.findOne({
      eventId: dto.eventId,
      userId: user.sub,
    });

    if (existing && existing.status === 'confirmed') {
      throw new ConflictException('You have already RSVPed to this event');
    }

    if (confirmedCount >= dto.eventCapacity) {
      throw new BadRequestException('This event has reached full capacity');
    }

    let rsvp: Rsvp;
    if (existing) {
      existing.status = 'confirmed';
      existing.eventCapacity = dto.eventCapacity;
      existing.eventTitle = dto.eventTitle;
      existing.clubName = dto.clubName;
      rsvp = await existing.save();
    } else {
      rsvp = await this.rsvpModel.create({
        eventId: dto.eventId,
        eventTitle: dto.eventTitle,
        clubName: dto.clubName,
        eventCapacity: dto.eventCapacity,
        userId: user.sub,
        studentName: dto.studentName || user.name || 'MSA Student',
        studentEmail: dto.studentEmail || user.email || 'student@msa.edu.eg',
        status: 'confirmed',
      });
    }

    const newCount = confirmedCount + 1;
    const seatsRemaining = Math.max(0, dto.eventCapacity - newCount);

    await this.syncCountWithEventsService(dto.eventId, newCount);

    this.eventBus$.next({
      type: 'rsvp_created',
      eventId: dto.eventId,
      eventTitle: dto.eventTitle,
      rsvpCount: newCount,
      capacity: dto.eventCapacity,
      seatsRemaining,
      studentName: rsvp.studentName,
      timestamp: new Date().toISOString(),
    });

    return {
      rsvp: rsvp.toObject(),
      rsvpCount: newCount,
      seatsRemaining,
    };
  }

  async cancelRsvp(id: string, userId: string) {
    const existing = await this.rsvpModel.findById(id);
    if (!existing) {
      throw new NotFoundException(`RSVP ${id} not found`);
    }
    if (existing.userId !== userId) {
      throw new BadRequestException('You can only cancel your own RSVP');
    }

    existing.status = 'cancelled';
    await existing.save();

    const newCount = await this.rsvpModel.countDocuments({
      eventId: existing.eventId,
      status: 'confirmed',
    });
    const seatsRemaining = Math.max(0, existing.eventCapacity - newCount);

    await this.syncCountWithEventsService(existing.eventId, newCount);

    this.eventBus$.next({
      type: 'rsvp_cancelled',
      eventId: existing.eventId,
      eventTitle: existing.eventTitle,
      rsvpCount: newCount,
      capacity: existing.eventCapacity,
      seatsRemaining,
      studentName: existing.studentName,
      timestamp: new Date().toISOString(),
    });

    return {
      cancelled: true,
      id,
      eventId: existing.eventId,
      rsvpCount: newCount,
      seatsRemaining,
    };
  }

  private async syncCountWithEventsService(eventId: string, rsvpCount: number) {
    const baseUrl = process.env.EVENTS_SERVICE_URL || 'http://localhost:3202';
    try {
      await fetch(`${baseUrl}/events/${eventId}/rsvp-count`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rsvpCount }),
      });
    } catch (error: any) {
      this.logger.warn(
        `Could not sync rsvpCount (${rsvpCount}) to events-service for ${eventId}: ${error?.message}`,
      );
    }
  }
}
