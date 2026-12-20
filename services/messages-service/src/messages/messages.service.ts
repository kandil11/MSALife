import { Injectable, ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message } from './schemas/message.schema';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';

export interface Actor { sub: string; name: string; role: string }

@Injectable()
export class MessagesService {
  constructor(@InjectModel(Message.name) private readonly model: Model<Message>) {}

  publish?: (channelId: string, event: string, data: unknown) => void;

  async checkChannel(id: string) {
    const base = process.env.API_GATEWAY_URL || 'http://localhost:3000';
    const response = await fetch(base + '/api/channels/' + id, {
      signal: AbortSignal.timeout(4000),
    }).catch(() => null);
    if (response?.status === 404) throw new NotFoundException();
    if (!response?.ok) throw new ServiceUnavailableException();
    const channel = (await response.json()).data;
    if (!channel?.isPublic || channel._id !== id) throw new NotFoundException();
  }

  async list(channelId: string) {
    await this.checkChannel(channelId);
    return this.model.find({ channelId }).sort({ createdAt: -1, _id: -1 }).limit(100).exec();
  }

  async get(id: string, actor?: Actor) {
    const item = await this.model.findById(id).exec();
    if (!item) throw new NotFoundException();
    await this.checkChannel(item.channelId);
    if (actor && actor.role !== 'Admin' && actor.sub !== item.senderId) {
      throw new ForbiddenException();
    }
    return item;
  }

  async create(dto: CreateMessageDto, actor: Actor) {
    await this.checkChannel(dto.channelId);
    const item = await this.model.create({ ...dto, senderId: actor.sub, senderName: actor.name });
    this.publish?.(item.channelId, 'newMessage', item);
    return item;
  }

  async update(id: string, dto: UpdateMessageDto, actor: Actor) {
    const item = await this.get(id, actor);
    item.set(dto);
    await item.save();
    this.publish?.(item.channelId, 'messageUpdated', item);
    return item;
  }

  async remove(id: string, actor: Actor) {
    const item = await this.get(id, actor);
    await item.deleteOne();
    this.publish?.(item.channelId, 'messageDeleted', { _id: id });
    return { deleted: true, id };
  }
}
