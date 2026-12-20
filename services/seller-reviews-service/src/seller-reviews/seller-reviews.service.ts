import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, OnModuleInit, ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateSellerReviewDto } from './dto/create-seller-review.dto';
import { UpdateSellerReviewDto } from './dto/update-seller-review.dto';
import { SellerReview } from './schemas/seller-review.schema';

interface AcceptedOffer {
  listingId: string;
  listingTitle: string;
  askingPrice: number;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  status: string;
}

@Injectable()
export class SellerReviewsService implements OnModuleInit {
  constructor(@InjectModel(SellerReview.name) private readonly reviews: Model<SellerReview>) {}

  async onModuleInit() {
    await this.reviews.init();
  }

  findBySeller(sellerId: string) {
    return this.reviews.find({ sellerId }).sort({ createdAt: -1 }).lean().exec();
  }

  async rating(sellerId: string) {
    const [rating] = await this.reviews.aggregate<{ averageRating: number; count: number }>([
      { $match: { sellerId } },
      { $group: { _id: null, averageRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      { $project: { _id: 0, count: 1, averageRating: 1 } },
    ]);
    return rating ?? { averageRating: null, count: 0 };
  }

  async findOne(id: string) {
    const review = await this.reviews.findById(id).lean().exec();
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async create(dto: CreateSellerReviewDto, reviewerId: string, reviewerName: string, authorization: string) {
    const offerId = dto.offerId.toLowerCase();
    const offer = await this.getOffer(offerId, authorization);
    if (offer.buyerId !== reviewerId || offer.status !== 'accepted') {
      throw new ForbiddenException('Only the buyer can leave a review after the offer is accepted');
    }
    const { listingId, listingTitle, askingPrice, sellerId, sellerName } = offer;
    return this.reviews.create({
      ...dto, offerId, listingId, listingTitle, askingPrice, sellerId, sellerName, reviewerId, reviewerName,
    }).catch((error: { code?: number }) => {
      if (error.code === 11000) throw new ConflictException('You have already reviewed this seller for this offer');
      throw error;
    });
  }

  async update(id: string, reviewerId: string, dto: UpdateSellerReviewDto) {
    if (!Object.keys(dto).length) throw new BadRequestException('Enter a rating or comment');
    const review = await this.reviews.findOneAndUpdate({ _id: id, reviewerId }, { $set: dto }, {
      new: true, runValidators: true,
    }).lean().exec();
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async remove(id: string, reviewerId: string) {
    const result = await this.reviews.deleteOne({ _id: id, reviewerId });
    if (!result.deletedCount) throw new NotFoundException('Review not found');
    return { id };
  }

  private async getOffer(offerId: string, authorization: string): Promise<AcceptedOffer> {
    let response: Response;
    try {
      const gateway = process.env.API_GATEWAY_URL || 'http://localhost:3000';
      response = await fetch(new URL(`/api/offers/${offerId}`, gateway), {
        headers: { Authorization: authorization },
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) return (await response.json()).data;
    } catch {
      throw new ServiceUnavailableException('Could not verify the offer. Try again shortly.');
    }
    if (response.status === 404) throw new NotFoundException('Offer not found');
    throw new ServiceUnavailableException('Could not verify the offer. Try again shortly.');
  }
}
