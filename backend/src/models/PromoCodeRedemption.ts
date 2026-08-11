import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IPromoCodeRedemption {
  _id: string;
  promoCodeId: string;
  userId: string;
  requestId?: string | null;
  createdAt: Date;
}

const promoCodeRedemptionSchema = new Schema<IPromoCodeRedemption>(
  {
    ...idField,
    promoCodeId: { type: String, ref: 'PromoCode', required: true },
    userId: { type: String, ref: 'User', required: true },
    requestId: { type: String, ref: 'Request', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

promoCodeRedemptionSchema.index({ promoCodeId: 1, userId: 1 }, { unique: true });

promoCodeRedemptionSchema.virtual('promoCode', { ref: 'PromoCode', localField: 'promoCodeId', foreignField: '_id', justOne: true });
promoCodeRedemptionSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });

finalize(promoCodeRedemptionSchema);

export const PromoCodeRedemption = model<IPromoCodeRedemption>('PromoCodeRedemption', promoCodeRedemptionSchema);
export default PromoCodeRedemption;
