import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IPayment {
  _id: string;
  walletId: string;
  coinPackageId?: string | null;
  promoCodeId?: string | null;
  provider: 'TELEBIRR' | 'CBE_BIRR' | 'AWASH' | 'DASHEN' | 'CHAPA' | 'SANTIMPAY';
  amountBirr: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  reference: string;
  providerTxnId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    ...idField,
    walletId: { type: String, ref: 'Wallet', required: true },
    coinPackageId: { type: String, ref: 'CoinPackage', default: null },
    promoCodeId: { type: String, ref: 'PromoCode', default: null },
    provider: { type: String, enum: ['TELEBIRR', 'CBE_BIRR', 'AWASH', 'DASHEN', 'CHAPA', 'SANTIMPAY'], required: true },
    amountBirr: { type: Number, required: true },
    status: { type: String, enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'], default: 'PENDING' },
    reference: { type: String, required: true, unique: true },
    providerTxnId: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

paymentSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

paymentSchema.virtual('wallet', { ref: 'Wallet', localField: 'walletId', foreignField: '_id', justOne: true });
paymentSchema.virtual('coinPackage', { ref: 'CoinPackage', localField: 'coinPackageId', foreignField: '_id', justOne: true });
paymentSchema.virtual('promoCode', { ref: 'PromoCode', localField: 'promoCodeId', foreignField: '_id', justOne: true });
paymentSchema.virtual('coinTransaction', { ref: 'CoinTransaction', localField: '_id', foreignField: 'paymentId', justOne: true });

finalize(paymentSchema);

export const Payment = model<IPayment>('Payment', paymentSchema);
export default Payment;
