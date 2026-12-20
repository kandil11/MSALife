import { Schema } from 'mongoose';

export const OutletSchema = new Schema(
  {
    name: { type: String, required: true },
    zone: { type: String, required: true },
    building: { type: String, required: false },
    openHours: { type: String, required: true },
    cuisineType: { type: String, required: true },
    isOpen: { type: Boolean, required: true },
    ownerUserId: { type: String, required: true },
  },
  { timestamps: true },
);
export class Outlet {}
