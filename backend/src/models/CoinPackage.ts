import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface ICoinPackage {
  _id: string;
  birrPrice: number;
  coins: number;
  isActive: boolean;
  label?: string | null;
}

const coinPackageSchema = new Schema<ICoinPackage>(
  {
    ...idField,
    birrPrice: { type: Number, required: true },
    coins: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    label: { type: String, default: null },
  },
  { _id: false }
);

coinPackageSchema.virtual('payments', { ref: 'Payment', localField: '_id', foreignField: 'coinPackageId' });

finalize(coinPackageSchema);

export const CoinPackage = model<ICoinPackage>('CoinPackage', coinPackageSchema);
export default CoinPackage;
