import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Channel } from './schemas/channel.schema';
import { CreateChannelDto } from './dto/create-channel.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectModel(Channel.name)
    private readonly channelModel: Model<Channel>,
  ) {}

  // CREATE
  async create(dto: CreateChannelDto) {
    return this.channelModel.create(dto);
  }

  // READ ALL
  async findAll(includePrivate = false) {
    const filter = includePrivate ? {} : { isPublic: true };

    return this.channelModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();
  }

  // READ ONE
  async findOne(id: string, includePrivate = false) {
    const channel = await this.channelModel
      .findOne({
        _id: id,
        ...(includePrivate ? {} : { isPublic: true }),
      })
      .exec();

    if (!channel) {
      throw new NotFoundException('Channel not found');
    }

    return channel;
  }

  // UPDATE
  async update(id: string, dto: UpdateChannelDto) {
    const channel = await this.channelModel
      .findByIdAndUpdate(
        id,
        { $set: dto },
        { new: true, runValidators: true },
      )
      .exec();

    if (!channel) {
      throw new NotFoundException('Channel not found');
    }

    return channel;
  }

  // DELETE
  async remove(id: string) {
    const channel = await this.channelModel
      .findByIdAndDelete(id)
      .exec();

    if (!channel) {
      throw new NotFoundException('Channel not found');
    }

    return { deleted: true, id };
  }
}