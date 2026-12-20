import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { Offer } from './schemas/offer.schema';

interface ListingSnapshot {
  title: string;
  priceEgp: number;
  sellerId: string;
  sellerName: string;
  status: string;
}

@Injectable()
export class OffersIntegrationsService {
  private readonly logger = new Logger(OffersIntegrationsService.name);
  private readonly listingsUrl = process.env.LISTINGS_SERVICE_URL || 'http://localhost:3301';
  private readonly gatewayUrl = process.env.API_GATEWAY_URL || 'http://localhost:3000';

  async getListing(listingId: string): Promise<ListingSnapshot> {
    let response: Response;
    try {
      response = await fetch(new URL(`/listings/${listingId}`, this.listingsUrl), {
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) return (await response.json()).data;
    } catch {
      throw new ServiceUnavailableException('Could not check the listing. Try again shortly.');
    }
    if (response.status === 404) throw new NotFoundException('Listing not found');
    throw new ServiceUnavailableException('Could not check the listing. Try again shortly.');
  }

  async sendNewOffer(offerId: string, listingId: string, offerAmountEgp: number) {
    const secret = process.env.MARKETPLACE_WEBHOOK_SECRET;
    if (!secret) {
      this.logger.warn('MARKETPLACE_WEBHOOK_SECRET is missing');
      return false;
    }
    const body = JSON.stringify({ offerId, listingId, offerAmountEgp });
    const signature = createHmac('sha256', secret).update(body).digest('hex');
    return this.post(this.listingsUrl, '/listings/webhooks/new-offer', body, { 'X-Webhook-Signature': signature });
  }

  async notifyBuyer(offer: Offer, offerId: string, authorization: string) {
    const sent = await this.post(this.gatewayUrl, '/api/messages', JSON.stringify({
      recipientId: offer.buyerId,
      content: `Your offer for "${offer.listingTitle}" was accepted. Open My Offers to view it.`,
      sourceService: 'offers-service',
      referenceOfferId: offerId,
    }), { Authorization: authorization });
    return sent ? 'sent' : 'fallback';
  }

  private async post(base: string, path: string, body: string, headers: Record<string, string>) {
    try {
      const response = await fetch(new URL(path, base), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body,
        signal: AbortSignal.timeout(3000),
        redirect: 'error',
      });
      if (response.ok) return true;
      this.logger.warn(`${path} returned HTTP ${response.status}`);
    } catch {
      this.logger.warn(`${path} is unavailable`);
    }
    return false;
  }
}
