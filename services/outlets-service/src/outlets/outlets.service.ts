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
import { CreateOutletDto } from './dto/create-outlet.dto';
import { UpdateOutletDto } from './dto/update-outlet.dto';
import { OutletSchema } from './schemas/outlet.schema';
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
export class OutletService {
  constructor(
    @InjectModel('Outlet')
    private model: Model<InferSchemaType<typeof OutletSchema>>,
  ) {}

  async events() {
    try {
      return (await read('events?status=upcoming'))
        .filter((e) => Date.parse(e.startTime) > Date.now())
        .slice(0, 3)
        .map(({ title, startTime, location }) => ({
          title,
          startTime,
          location,
        }));
    } catch {
      return [];
    }
  }
  list() {
    return this.model.find().sort({ name: 1 });
  }
  async one(id: string) {
    const row = await this.model.findById(id);
    if (!row) throw new NotFoundException();
    return row;
  }
  async authorize(id: string, user: Actor) {
    const outlet = await this.one(id);
    if (user.role !== 'Admin' && user.sub !== outlet.ownerUserId)
      throw new ForbiddenException();
  }
  async create(dto: CreateOutletDto, user: Actor) {
    return this.model.create({ ...dto, ownerUserId: user.sub });
  }
  async update(id: string, dto: UpdateOutletDto, user: Actor) {
    await this.authorize(id, user);
    return this.model.findByIdAndUpdate(
      id,
      { $set: dto },
      { new: true, runValidators: true },
    );
  }
  async remove(id: string, user: Actor) {
    await this.authorize(id, user);
    return this.model.findByIdAndDelete(id);
  }
}
