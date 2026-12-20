import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Tournament } from './schema';
import { CreateDto, UpdateDto, FilterDto } from './dto';
import { getRemote } from '../common/remote';

@Injectable()
export class TournamentService {
  constructor(@InjectModel(Tournament.name) private readonly model: Model<Tournament>) {}
  list(filter: FilterDto) {
    return this.model.find({ ...filter, archived: false }).sort({createdAt:-1}).lean().exec();
  }
  async get(id: string) {
    const record = await this.model.findOne({ _id:id, archived:false }).lean().exec();
    if (!record) throw new NotFoundException('Record not found');
    return record;
  }
  private async change(id: string, changes: object, ownership: object = {}) {
    const record = await this.model.findOneAndUpdate({ _id:id, archived:false, ...ownership }, { $set:changes }, {new:true,runValidators:true}).lean().exec();
    if (!record) throw new NotFoundException('Record not found or unavailable');
    return record;
  }
  private async eventSnapshot(id?: string) {
    if (!id) return {};
    const event = await getRemote<{title:string;location:string;startTime:string}>('events/' + id);
    return { linkedEvent: { title: event.title, location: event.location, startTime: event.startTime } };
  }
  async create(dto: CreateDto, user: any) {
    return this.model.create({ ...dto, ...await this.eventSnapshot(dto.linkedEventId), status: dto.status || 'registration', createdByUserId: user.sub });
  }
  async update(id: string, dto: UpdateDto, user: any) {
    return this.change(id, { ...dto, ...await this.eventSnapshot(dto.linkedEventId) });
  }
  archive(id: string, user: any) { return this.change(id, { archived: true }); }
}
