import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ItemClaim } from './schemas/item-claim.schema';
import { CreateItemClaimDto } from './dto/create-item-claim.dto';
import { ReviewItemClaimDto, UpdateItemClaimDto } from './dto/update-item-claim.dto';
import { FoundItemsClientService } from './found-items-client.service';

export interface RequestUser {
  sub: string;
  name?: string;
  email?: string;
  role?: string;
}

export const STAFF_ROLES = ['Admin', 'Vendor/Club Admin'];
export const POLL_INTERVAL_MS = 4000;
/** Overlap window so a write that committed just after a poll is never skipped (client de-dupes). */
const POLL_OVERLAP_MS = 2000;
const MAX_ALERTS_PER_POLL = 50;

const isStaff = (user: RequestUser) => STAFF_ROLES.includes(user?.role || '');

@Injectable()
export class ItemClaimsService {
  constructor(
    @InjectModel(ItemClaim.name) private readonly claimModel: Model<ItemClaim>,
    private readonly foundItems: FoundItemsClientService,
  ) {}

  // ------------------------------------------------------------------ queries

  async findAll(filters: { status?: string; foundItemId?: string }) {
    const filter: Record<string, any> = {};
    if (filters.status && filters.status !== 'all') filter.status = filters.status;
    if (filters.foundItemId) filter.foundItemId = filters.foundItemId;
    return this.claimModel.find(filter).sort({ status: 1, createdAt: -1 }).limit(200).lean();
  }

  async findMine(userId: string) {
    return this.claimModel.find({ claimantId: userId }).sort({ updatedAt: -1 }).lean();
  }

  async findOne(id: string, user: RequestUser) {
    const claim = await this.claimModel.findById(id).lean();
    if (!claim) throw new NotFoundException(`Claim ${id} not found`);
    if (claim.claimantId !== user.sub && !isStaff(user)) {
      throw new ForbiddenException('You can only view your own claims');
    }
    return claim;
  }

  // ------------------------------------------------- real-time: short polling

  /**
   * HTTP Short Polling endpoint backing the live claim alerts.
   * The client calls this every 4 s with the `nextSince` value from the
   * previous response. Each call returns immediately (no held connection).
   *  - Staff see every claim event (new claims to review).
   *  - Students see events on their own claims and on items they turned in.
   */
  async alertsSince(user: RequestUser, since?: string) {
    const queryStartedAt = new Date();
    const sinceDate = since ? new Date(since) : null;

    const scope: Record<string, any> = isStaff(user)
      ? {}
      : { $or: [{ claimantId: user.sub }, { finderId: user.sub }] };

    const filter = sinceDate ? { ...scope, updatedAt: { $gt: sinceDate } } : scope;

    // First poll (no `since`) returns only the latest few so the UI has context.
    const docs = await this.claimModel
      .find(filter)
      .sort(sinceDate ? { updatedAt: 1 } : { updatedAt: -1 })
      .limit(sinceDate ? MAX_ALERTS_PER_POLL : 5)
      .lean();

    const alerts = (sinceDate ? docs : docs.reverse()).map((c) => this.toAlert(c, user));

    return {
      serverTime: queryStartedAt.toISOString(),
      nextSince: new Date(queryStartedAt.getTime() - POLL_OVERLAP_MS).toISOString(),
      pollIntervalMs: POLL_INTERVAL_MS,
      count: alerts.length,
      alerts,
    };
  }

  private toAlert(c: any, user: RequestUser) {
    const mine = c.claimantId === user.sub;
    const at = new Date(c.updatedAt).toISOString();
    let message: string;
    switch (c.lastEvent) {
      case 'approved':
        message = mine
          ? `Good news! Your claim for "${c.itemName}" was approved. Pick it up at ${c.dropoffDesk || 'the Lost & Found desk'} with your student ID.`
          : `Claim for "${c.itemName}" by ${c.claimantName} was approved.`;
        break;
      case 'rejected':
        message = mine
          ? `Your claim for "${c.itemName}" could not be confirmed.${c.reviewNote ? ` Note: ${c.reviewNote}` : ''}`
          : `Claim for "${c.itemName}" by ${c.claimantName} was declined.`;
        break;
      case 'updated':
        message = mine
          ? `You updated the details on your claim for "${c.itemName}".`
          : `${c.claimantName} added more details to their claim for "${c.itemName}".`;
        break;
      default:
        message = mine
          ? `Your claim for "${c.itemName}" was sent. Campus security will review it soon.`
          : c.finderId === user.sub
            ? `Someone has claimed the "${c.itemName}" you turned in.`
            : `New claim for "${c.itemName}" from ${c.claimantName}.`;
    }

    return {
      key: `${c._id}:${at}`,
      claimId: String(c._id),
      foundItemId: c.foundItemId,
      itemName: c.itemName,
      type: `claim_${c.lastEvent}`,
      status: c.status,
      claimantName: c.claimantName,
      isMine: mine,
      message,
      at,
    };
  }

  // ---------------------------------------------------------------- commands

  async create(dto: CreateItemClaimDto, user: RequestUser) {
    const lookup = await this.foundItems.lookup(dto.foundItemId);
    if (lookup.kind === 'missing') {
      throw new NotFoundException('That found item no longer exists');
    }
    if (lookup.kind === 'found' && lookup.item.status === 'claimed') {
      throw new BadRequestException('This item has already been returned to its owner');
    }
    if (lookup.kind === 'found' && lookup.item.finderId === user.sub) {
      throw new BadRequestException('You turned this item in, so you cannot claim it');
    }

    const existing = await this.claimModel
      .findOne({ foundItemId: dto.foundItemId, claimantId: user.sub, status: { $in: ['pending', 'approved'] } })
      .lean();
    if (existing) {
      throw new ConflictException('You already have a claim on this item');
    }

    const snapshot =
      lookup.kind === 'found'
        ? {
            itemName: lookup.item.itemName,
            itemCategory: lookup.item.category,
            foundLocation: lookup.item.foundLocation,
            dropoffDesk: lookup.item.dropoffDesk,
            finderId: lookup.item.finderId,
            snapshotSource: 'verified' as const,
          }
        : {
            itemName: dto.itemName,
            itemCategory: dto.itemCategory || 'Other',
            foundLocation: dto.foundLocation || '',
            dropoffDesk: dto.dropoffDesk || '',
            snapshotSource: 'client' as const,
          };

    try {
      const created = await this.claimModel.create({
        foundItemId: dto.foundItemId,
        ...snapshot,
        claimantId: user.sub,
        claimantName: user.name || 'MSA student',
        claimantEmail: user.email || '',
        verificationProof: dto.verificationProof,
        status: 'pending',
        lastEvent: 'submitted',
      });
      return created.toObject();
    } catch (err: any) {
      if (err?.code === 11000) throw new ConflictException('You already have a claim on this item');
      throw err;
    }
  }

  async updateProof(id: string, dto: UpdateItemClaimDto, user: RequestUser) {
    const claim = await this.claimModel.findById(id);
    if (!claim) throw new NotFoundException(`Claim ${id} not found`);
    if (claim.claimantId !== user.sub) throw new ForbiddenException('You can only edit your own claims');
    if (claim.status !== 'pending') throw new BadRequestException('Only pending claims can be edited');

    claim.verificationProof = dto.verificationProof;
    claim.lastEvent = 'updated';
    await claim.save();
    return claim.toObject();
  }

  async review(id: string, dto: ReviewItemClaimDto, reviewer: RequestUser, authHeader?: string) {
    const claim = await this.claimModel.findById(id);
    if (!claim) throw new NotFoundException(`Claim ${id} not found`);
    if (claim.status !== 'pending') {
      throw new BadRequestException(`This claim was already ${claim.status}`);
    }

    claim.status = dto.status;
    claim.lastEvent = dto.status;
    claim.reviewNote = dto.reviewNote || '';
    claim.reviewedById = reviewer.sub;
    claim.reviewedByName = reviewer.name || 'Campus security';
    claim.reviewedAt = new Date();

    if (dto.status === 'approved') {
      // Close the loop on the found item over HTTP (never via its database).
      claim.foundItemSync = await this.foundItems.setStatus(
        claim.foundItemId,
        'claimed',
        claim._id.toString(),
        authHeader,
      );
      claim.markModified('foundItemSync');
    }
    await claim.save();

    if (dto.status === 'approved') {
      // Any other open claims on the same item can no longer succeed.
      const others = await this.claimModel.find({
        foundItemId: claim.foundItemId,
        status: 'pending',
        _id: { $ne: claim._id },
      });
      for (const other of others) {
        other.status = 'rejected';
        other.lastEvent = 'rejected';
        other.reviewNote = 'This item has been returned to its verified owner.';
        other.reviewedById = reviewer.sub;
        other.reviewedByName = reviewer.name || 'Campus security';
        other.reviewedAt = new Date();
        await other.save();
      }
    }

    return claim.toObject();
  }

  async remove(id: string, user: RequestUser) {
    const claim = await this.claimModel.findById(id).lean();
    if (!claim) throw new NotFoundException(`Claim ${id} not found`);
    const owner = claim.claimantId === user.sub;
    if (!owner && user.role !== 'Admin') {
      throw new ForbiddenException('You can only withdraw your own claims');
    }
    if (owner && user.role !== 'Admin' && claim.status !== 'pending') {
      throw new BadRequestException('Only pending claims can be withdrawn');
    }
    await this.claimModel.findByIdAndDelete(id);
    return { deleted: true, id };
  }
}
