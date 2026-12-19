import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FoundItem } from './schemas/found-item.schema';
import { CreateFoundItemDto } from './dto/create-found-item.dto';
import { UpdateFoundItemDto, UpdateFoundItemStatusDto } from './dto/update-found-item.dto';
import { AnnouncementsIntegrationService } from './announcements-integration.service';

function escapeRegex(input: string) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class FoundItemsService {
  constructor(
    @InjectModel(FoundItem.name) private readonly itemModel: Model<FoundItem>,
    private readonly announcements: AnnouncementsIntegrationService,
  ) {}

  async findAll(filters: { status?: string; category?: string; search?: string }) {
    const filter: Record<string, any> = {};
    if (filters.status && filters.status !== 'all') filter.status = filters.status;
    if (filters.category && filters.category !== 'All') filter.category = filters.category;
    if (filters.search) {
      const rx = { $regex: escapeRegex(filters.search), $options: 'i' };
      filter.$or = [{ itemName: rx }, { foundLocation: rx }, { dropoffDesk: rx }];
    }
    return this.itemModel.find(filter).sort({ status: -1, foundDate: -1 }).limit(200).lean();
  }

  async findOne(id: string) {
    const item = await this.itemModel.findById(id).lean();
    if (!item) throw new NotFoundException(`Found item ${id} not found`);
    return item;
  }

  async create(dto: CreateFoundItemDto, user: { sub: string; name?: string }, authHeader?: string) {
    const isHighValue = this.announcements.isHighValue(dto);
    const created = await this.itemModel.create({
      ...dto,
      foundDate: new Date(dto.foundDate),
      finderId: user.sub,
      finderName: user.name || 'MSA student',
      status: 'unclaimed',
      isHighValue,
      announcementSync: { status: isHighValue ? 'pending' : 'skipped' },
    });

    if (isHighValue) {
      created.announcementSync = await this.announcements.publishFoundItemAlert(
        {
          id: created._id.toString(),
          itemName: created.itemName,
          category: created.category,
          foundLocation: created.foundLocation,
          dropoffDesk: created.dropoffDesk,
          foundDate: created.foundDate,
        },
        authHeader,
      );
      created.markModified('announcementSync');
      await created.save();
    }
    return created.toObject();
  }

  async update(id: string, dto: UpdateFoundItemDto) {
    const payload: Record<string, any> = { ...dto };
    if (dto.foundDate) payload.foundDate = new Date(dto.foundDate);
    const updated = await this.itemModel.findByIdAndUpdate(id, { $set: payload }, { new: true }).lean();
    if (!updated) throw new NotFoundException(`Found item ${id} not found`);
    return updated;
  }

  async updateStatus(id: string, dto: UpdateFoundItemStatusDto) {
    const set: Record<string, any> =
      dto.status === 'claimed'
        ? { status: 'claimed', claimedAt: new Date(), claimId: dto.claimId }
        : { status: 'unclaimed', claimedAt: null, claimId: null };
    const updated = await this.itemModel.findByIdAndUpdate(id, { $set: set }, { new: true }).lean();
    if (!updated) throw new NotFoundException(`Found item ${id} not found`);
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.itemModel.findByIdAndDelete(id).lean();
    if (!deleted) throw new NotFoundException(`Found item ${id} not found`);
    return { deleted: true, id };
  }
}
