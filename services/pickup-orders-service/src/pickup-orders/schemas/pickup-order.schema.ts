import { Schema } from 'mongoose';
import { stages } from '../dto/update-pickup-order.dto';
export const PickupOrderSchema = new Schema(
  {
    studentId: { type: String, index: true },
    ownerUserId: { type: String, index: true },
    outletId: String,
    outletName: String,
    items: [
      {
        _id: false,
        itemId: String,
        itemName: String,
        quantity: Number,
        unitPrice: Number,
      },
    ],
    totalEgp: Number,
    status: { type: String, enum: stages, default: 'Pending' },
  },
  { timestamps: true },
);
export class PickupOrder {}
