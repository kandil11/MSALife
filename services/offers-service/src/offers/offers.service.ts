import { BadRequestException, ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { OffersIntegrationsService } from './offers-integrations.service';
import { Offer } from './schemas/offer.schema';

@Injectable()
export class OffersService implements OnModuleInit {
  constructor(
    @InjectModel(Offer.name) private readonly offers: Model<Offer>,
    private readonly integrations: OffersIntegrationsService,
  ) {}

  async onModuleInit() {
    await this.offers.init();
  }

  findMine(userId: string, listingId?: string) {
    return this.offers.find({
      $or: [{ sellerId: userId }, { buyerId: userId }],
      ...(listingId ? { listingId } : {}),
    }).sort({ createdAt: -1 }).lean().exec();
  }

  async findOne(id: string, userId: string) {
    const offer = await this.offers.findOne({ _id: id, $or: [{ sellerId: userId }, { buyerId: userId }] }).lean().exec();
    if (!offer) throw new NotFoundException('Offer not found');
    return offer;
  }

  async create(dto: CreateOfferDto, buyerId: string, buyerName: string) {
    const listingId = dto.listingId.toLowerCase();
    const listing = await this.integrations.getListing(listingId);
    if (listing.sellerId === buyerId) throw new BadRequestException('You cannot offer on your own listing');
    if (listing.status !== 'available' || await this.offers.exists({ listingId, status: 'accepted' })) {
      throw new ConflictException('This item is no longer taking offers');
    }

    const offer = await this.offers.create({
      ...dto, listingId, buyerId, buyerName,
      listingTitle: listing.title, askingPrice: listing.priceEgp, sellerId: listing.sellerId,
      sellerName: listing.sellerName, submittedAmountEgp: dto.offerAmountEgp,
    }).catch((error: { code?: number }) => {
      if (error.code === 11000) throw new ConflictException('You already have a pending offer for this item');
      throw error;
    });
    return this.deliver(offer.id, buyerId);
  }

  async deliver(id: string, buyerId: string) {
    const offer = await this.offers.findOne({ _id: id, buyerId }).lean().exec();
    if (!offer) throw new NotFoundException('Offer not found');
    if (offer.listingNotified) return offer;
    if (await this.integrations.sendNewOffer(id.toLowerCase(), offer.listingId, offer.submittedAmountEgp)) {
      await this.offers.updateOne({ _id: id }, { $set: { listingNotified: true } });
    }
    return this.findOne(id, buyerId);
  }

  async update(id: string, userId: string, dto: UpdateOfferDto, authorization: string) {
    const { status, ...details } = dto;
    const filter: FilterQuery<Offer> = { _id: id, status: 'pending' };
    if (status) {
      if (Object.keys(details).length) throw new BadRequestException('Submit the decision on its own');
      filter.sellerId = userId;
    } else {
      if (!Object.keys(details).length) throw new BadRequestException('Enter an amount or message');
      filter.buyerId = userId;
    }
    if (status === 'accepted') {
      const current = await this.findOne(id, userId);
      if (current.sellerId !== userId) throw new NotFoundException('Offer not found');
      const listing = await this.integrations.getListing(current.listingId);
      if (listing.status !== 'available') throw new ConflictException('This listing is no longer available');
    }
    const offer = await this.offers.findOneAndUpdate(filter, { $set: status ? { status } : details }, {
      new: true, runValidators: true,
    }).lean().exec().catch((error: { code?: number }) => {
      if (error.code === 11000) throw new ConflictException('Another offer has already been accepted for this item');
      throw error;
    });
    if (!offer) {
      await this.findOne(id, userId);
      throw new ConflictException('This offer cannot be changed');
    }
    if (status === 'accepted') {
      const buyerNotification = await this.integrations.notifyBuyer(offer, offer._id.toString(), authorization);
      return { ...offer, buyerNotification };
    }
    return offer;
  }

  async remove(id: string, buyerId: string) {
    const result = await this.offers.deleteOne({ _id: id, buyerId, status: 'pending' });
    if (!result.deletedCount) throw new NotFoundException('Pending offer not found');
    return { id };
  }
}
