import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { NewOfferEventDto } from './dto/new-offer-event.dto';
import { Listing } from './schemas/listing.schema';

@Injectable()
export class ListingsService {
  constructor(@InjectModel(Listing.name) private readonly listings: Model<Listing>) {}

  findAll(category?: string) {
    return this.listings.find({ status: 'available', ...(category ? { category } : {}) })
      .sort({ createdAt: -1 }).lean().exec();
  }

  findMine(sellerId: string) {
    return this.listings.find({ sellerId }).select('+latestOffer').sort({ createdAt: -1 }).lean().exec();
  }

  async findOne(id: string) {
    const listing = await this.listings.findById(id).lean().exec();
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  async create(dto: CreateListingDto, sellerId: string, sellerName: string) {
    const listing = await this.listings.create({ ...dto, sellerId, sellerName });
    return this.findOne(listing.id);
  }

  async update(id: string, sellerId: string, dto: UpdateListingDto) {
    const listing = await this.listings.findOneAndUpdate({ _id: id, sellerId }, { $set: dto }, {
      new: true, runValidators: true,
    }).lean().exec();
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  async remove(id: string, sellerId: string) {
    const result = await this.listings.deleteOne({ _id: id, sellerId });
    if (!result.deletedCount) throw new NotFoundException('Listing not found');
    return { id };
  }

  async recordNewOffer({ listingId, offerId, offerAmountEgp }: NewOfferEventDto) {
    const result = await this.listings.updateOne({ _id: listingId, receivedOfferIds: { $ne: offerId } }, {
      $addToSet: { receivedOfferIds: offerId },
      $inc: { offerCount: 1 },
      $set: { latestOffer: { offerId, offerAmountEgp, receivedAt: new Date() } },
    });
    if (result.modifiedCount) return { recorded: true };
    if (!await this.listings.exists({ _id: listingId })) throw new NotFoundException('Listing not found');
    return { recorded: false };
  }
}
