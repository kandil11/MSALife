import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  ServiceUnavailableException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { MenuItemSchema } from './schemas/menu-item.schema';
import { InferSchemaType } from 'mongoose';
import { setTimeout as delay } from 'node:timers/promises';
type Actor = { role: string; sub: string };
async function read(path: string) {
  try {
    const response = await fetch(
      (process.env.API_GATEWAY_URL || 'http://localhost:3000') + '/api/' + path,
      { signal: AbortSignal.timeout(3000) },
    );
    if (response.status === 404) throw new NotFoundException();
    if (!response.ok) throw Error();
    return (await response.json()).data;
  } catch (e) {
    if (e instanceof NotFoundException) throw e;
    throw new ServiceUnavailableException();
  }
}
@Injectable()
export class MenuItemService {
  constructor(
    @InjectModel('MenuItem')
    private model: Model<InferSchemaType<typeof MenuItemSchema>>,
  ) {}

  list(outletId?: string) {
    if (
      outletId !== undefined &&
      (typeof outletId !== 'string' || !/^[a-f0-9]{24}$/i.test(outletId))
    )
      throw new BadRequestException();
    return this.model
      .find(outletId ? { outletId } : {})
      .sort({ category: 1, name: 1 });
  }
  async one(id: string) {
    const row = await this.model.findById(id);
    if (!row) throw new NotFoundException();
    return row;
  }
  async authorize(id: string, user: Actor) {
    const outlet = await read('outlets/' + id);
    if (user.role !== 'Admin' && user.sub !== outlet.ownerUserId)
      throw new ForbiddenException();
  }
  async create(dto: CreateMenuItemDto, user: Actor) {
    await this.authorize(dto.outletId, user);
    return this.model.create({ ...dto });
  }
  async update(id: string, dto: UpdateMenuItemDto, user: Actor) {
    await this.authorize((await this.one(id)).outletId, user);
    return this.model.findByIdAndUpdate(
      id,
      { $set: dto },
      { new: true, runValidators: true },
    );
  }
  async remove(id: string, user: Actor) {
    await this.authorize((await this.one(id)).outletId, user);
    return this.model.findByIdAndDelete(id);
  }
}
