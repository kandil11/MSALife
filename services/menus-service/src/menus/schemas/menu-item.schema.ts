import { Schema } from 'mongoose';

export const MenuItemSchema = new Schema(
  {
    outletId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    priceEgp: { type: Number, required: true },
    category: { type: String, required: true },
    isAvailable: { type: Boolean, required: true },
    prepMinutes: { type: Number, required: true },
  },
  { timestamps: true },
);
export class MenuItem {}
