import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Club } from './schemas/club.schema';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';

@Injectable()
export class ClubsService {
  constructor(@InjectModel(Club.name) private readonly clubModel: Model<Club>) {}

  async findAll(category?: string, search?: string) {
    const filter: Record<string, any> = {};
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    return this.clubModel.find(filter).sort({ memberCount: -1, createdAt: -1 }).lean();
  }

  async findOne(id: string) {
    const club = await this.clubModel.findById(id).lean();
    if (!club) {
      throw new NotFoundException(`Club ${id} not found`);
    }
    return club;
  }

  async create(dto: CreateClubDto, userId?: string) {
    const existing = await this.clubModel.findOne({ name: dto.name }).lean();
    if (existing) {
      throw new ConflictException(`A club named "${dto.name}" already exists`);
    }

    const slug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    return this.clubModel.create({
      ...dto,
      slug,
      memberCount: 1,
      memberIds: userId ? [userId] : [],
      createdByUserId: userId,
    });
  }

  async update(id: string, dto: UpdateClubDto) {
    const updated = await this.clubModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException(`Club ${id} not found`);
    }
    return updated;
  }

  async joinClub(id: string, userId: string) {
    const club = await this.clubModel.findById(id);
    if (!club) {
      throw new NotFoundException(`Club ${id} not found`);
    }
    if (!club.memberIds.includes(userId)) {
      club.memberIds.push(userId);
      club.memberCount = club.memberIds.length;
      await club.save();
    }
    return club.toObject();
  }

  async leaveClub(id: string, userId: string) {
    const club = await this.clubModel.findById(id);
    if (!club) {
      throw new NotFoundException(`Club ${id} not found`);
    }
    club.memberIds = club.memberIds.filter((memberId) => memberId !== userId);
    club.memberCount = Math.max(0, club.memberIds.length);
    await club.save();
    return club.toObject();
  }

  async remove(id: string) {
    const deleted = await this.clubModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new NotFoundException(`Club ${id} not found`);
    }
    return { deleted: true, id };
  }
}
