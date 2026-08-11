import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface ICoinTransaction {
  _id: string;
  walletId: string;
  type: 'PURCHASE' | 'DEDUCTION' | 'REFUND' | 'BONUS' | 'REFERRAL';
  amount: number;
  balanceAfter: number;
  paymentId?: string | null;
  description?: string | null;
  createdAt: Date;
}

const coinTransactionSchema = new Schema<ICoinTransaction>(
  {
    ...idField,
    walletId: { type: String, ref: 'Wallet', required: true },
    type: { type: String, enum: ['PURCHASE', 'DEDUCTION', 'REFUND', 'BONUS', 'REFERRAL'], required: true },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    paymentId: { type: String, ref: 'Payment', default: null, unique: true, sparse: true },
    description: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

coinTransactionSchema.index({ walletId: 1 });

coinTransactionSchema.virtual('wallet', { ref: 'Wallet', localField: 'walletId', foreignField: '_id', justOne: true });
coinTransactionSchema.virtual('payment', { ref: 'Payment', localField: 'paymentId', foreignField: '_id', justOne: true });

finalize(coinTransactionSchema);

export const CoinTransaction = model<ICoinTransaction>('CoinTransaction', coinTransactionSchema);
export default CoinTransaction;
