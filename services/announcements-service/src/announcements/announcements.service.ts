import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Announcement } from './schemas/announcement.schema';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';

export interface Actor { sub: string; name: string; role: string }

@Injectable()
export class AnnouncementsService {
  constructor(@InjectModel(Announcement.name) private readonly model: Model<Announcement>) {}

  async list() {
    return this.model.find({}).sort({ createdAt: -1, _id: -1 }).exec();
  }

  async get(id: string, actor?: Actor) {
    const item = await this.model.findById(id).exec();
    if (!item) throw new NotFoundException();
    if (actor && actor.role !== 'Admin' && actor.sub !== item.createdByUserId) {
      throw new ForbiddenException();
    }
    return item;
  }

  async create(dto: CreateAnnouncementDto, actor: Actor) {
    const item = await this.model.create({ ...dto, createdByUserId: actor.sub });
    return item;
  }

  async update(id: string, dto: UpdateAnnouncementDto, actor: Actor) {
    const item = await this.get(id, actor);
    item.set(dto);
    await item.save();
    return item;
  }

  async remove(id: string, actor: Actor) {
    const item = await this.get(id, actor);
    await item.deleteOne();
    return { deleted: true, id };
  }
}
