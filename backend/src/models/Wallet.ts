import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IWallet {
  _id: string;
  userId?: string | null;
  mechanicId?: string | null;
  coinBalance: number;
  updatedAt: Date;
}

const walletSchema = new Schema<IWallet>(
  {
    ...idField,
    userId: { type: String, ref: 'User', default: null, unique: true, sparse: true },
    mechanicId: { type: String, ref: 'Mechanic', default: null, unique: true, sparse: true },
    coinBalance: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

walletSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

walletSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });
walletSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });
walletSchema.virtual('transactions', { ref: 'CoinTransaction', localField: '_id', foreignField: 'walletId' });
walletSchema.virtual('payments', { ref: 'Payment', localField: '_id', foreignField: 'walletId' });

finalize(walletSchema);

export const Wallet = model<IWallet>('Wallet', walletSchema);
export default Wallet;
