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
import { CreatePickupOrderDto } from './dto/create-pickup-order.dto';
import { UpdatePickupOrderDto, stages } from './dto/update-pickup-order.dto';
import { PickupOrderSchema } from './schemas/pickup-order.schema';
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
export class PickupOrderService {
  constructor(
    @InjectModel('PickupOrder')
    private model: Model<InferSchemaType<typeof PickupOrderSchema>>,
  ) {}

  scope(user: Actor) {
    if (user.role === 'Admin') return {};
    if (user.role === 'Vendor/Club Admin') return { ownerUserId: user.sub };
    return { studentId: user.sub };
  }
  list(user: Actor) {
    return this.model.find(this.scope(user)).sort({ createdAt: -1 });
  }
  async one(id: string, user: Actor) {
    const row = await this.model.findOne({ _id: id, ...this.scope(user) });
    if (!row) throw new NotFoundException();
    return row;
  }
  async create(dto: CreatePickupOrderDto, user: Actor) {
    const [outlet, menu] = await Promise.all([
      read('outlets/' + dto.outletId),
      read('menus?outletId=' + dto.outletId),
    ]);
    if (!outlet.isOpen) throw new ConflictException('Closed');
    let cents = 0;
    const items = dto.items.map(({ itemId, quantity }) => {
      const item = menu.find(
        (m) => m._id === itemId && m.outletId === dto.outletId,
      );
      if (!item?.isAvailable) throw new ConflictException('Unavailable');
      cents += Math.round(item.priceEgp * 100) * quantity;
      return {
        itemId,
        quantity,
        itemName: item.name,
        unitPrice: item.priceEgp,
      };
    });
    return this.model.create({
      studentId: user.sub,
      ownerUserId: outlet.ownerUserId,
      outletId: dto.outletId,
      outletName: outlet.name,
      items,
      totalEgp: cents / 100,
    });
  }
  async update(id: string, dto: UpdatePickupOrderDto, user: Actor) {
    const previous = stages[stages.indexOf(dto.status) - 1];
    const row = await this.model.findOneAndUpdate(
      { _id: id, ...this.scope(user), status: previous },
      { $set: { status: dto.status } },
      { new: true },
    );
    if (!row) throw new ConflictException();
    return row;
  }
  async remove(id: string, user: Actor) {
    const row = await this.model.findOneAndDelete({
      _id: id,
      ...this.scope(user),
      status: 'Pending',
    });
    if (!row) throw new ConflictException();
    return row;
  }
  async poll(
    id: string,
    last: string,
    user: Actor,
    response: { destroyed: boolean },
  ) {
    const end = Date.now() + 24500;
    while (true) {
      const order = await this.one(id, user);
      if (
        response.destroyed ||
        order.status !== last ||
        order.status === 'PickedUp' ||
        Date.now() >= end
      )
        return order;
      await delay(450);
    }
  }
}
