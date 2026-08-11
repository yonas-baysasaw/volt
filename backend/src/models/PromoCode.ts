import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IPromoCode {
  _id: string;
  code: string;
  description?: string | null;
  discountCoins?: number | null;
  discountBirr?: number | null;
  maxUses?: number | null;
  usedCount: number;
  expiresAt?: Date | null;
  isActive: boolean;
  createdAt: Date;
}

const promoCodeSchema = new Schema<IPromoCode>(
  {
    ...idField,
    code: { type: String, required: true, unique: true },
    description: { type: String, default: null },
    discountCoins: { type: Number, default: null },
    discountBirr: { type: Number, default: null },
    maxUses: { type: Number, default: null },
    usedCount: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

promoCodeSchema.virtual('redemptions', { ref: 'PromoCodeRedemption', localField: '_id', foreignField: 'promoCodeId' });

finalize(promoCodeSchema);

export const PromoCode = model<IPromoCode>('PromoCode', promoCodeSchema);
export default PromoCode;
