import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CampusEvent } from './schemas/event.schema';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { AnnouncementsIntegrationService } from './announcements-integration.service';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(CampusEvent.name) private readonly eventModel: Model<CampusEvent>,
    private readonly announcementsIntegration: AnnouncementsIntegrationService,
  ) {}

  async findAll(clubId?: string, status?: string, search?: string) {
    const filter: Record<string, any> = {};
    if (clubId) filter.clubId = clubId;
    if (status && status !== 'all') filter.status = status;
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { clubName: { $regex: safeSearch, $options: 'i' } },
        { location: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    return this.eventModel.find(filter).sort({ startTime: 1 }).lean();
  }

  async findOne(id: string) {
    const event = await this.eventModel.findById(id).lean();
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return event;
  }

  async create(dto: CreateEventDto, userId?: string, authHeader?: string) {
    const created = await this.eventModel.create({
      ...dto,
      startTime: new Date(dto.startTime),
      endTime: new Date(dto.endTime),
      rsvpCount: 0,
      createdByUserId: userId,
      announcementSync: { status: 'pending' },
    });

    const syncResult = await this.announcementsIntegration.publishEventAnnouncement(
      {
        id: created._id.toString(),
        title: created.title,
        clubName: created.clubName,
        location: created.location,
        startTime: created.startTime,
        capacity: created.capacity,
      },
      authHeader,
    );

    created.announcementSync = syncResult;
    await created.save();
    return created.toObject();
  }

  async update(id: string, dto: UpdateEventDto) {
    const updatePayload: Record<string, any> = { ...dto };
    if (dto.startTime) updatePayload.startTime = new Date(dto.startTime);
    if (dto.endTime) updatePayload.endTime = new Date(dto.endTime);

    const updated = await this.eventModel
      .findByIdAndUpdate(id, { $set: updatePayload }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return updated;
  }

  async syncRsvpCount(id: string, rsvpCount: number) {
    const updated = await this.eventModel
      .findByIdAndUpdate(id, { $set: { rsvpCount } }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.eventModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return { deleted: true, id };
  }
}
