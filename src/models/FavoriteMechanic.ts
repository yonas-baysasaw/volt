import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IFavoriteMechanic {
  _id: string;
  customerId: string;
  mechanicId: string;
  createdAt: Date;
}

const favoriteMechanicSchema = new Schema<IFavoriteMechanic>(
  {
    ...idField,
    customerId: { type: String, ref: 'User', required: true },
    mechanicId: { type: String, ref: 'Mechanic', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

favoriteMechanicSchema.index({ customerId: 1, mechanicId: 1 }, { unique: true });

favoriteMechanicSchema.virtual('customer', { ref: 'User', localField: 'customerId', foreignField: '_id', justOne: true });
favoriteMechanicSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });

finalize(favoriteMechanicSchema);

export const FavoriteMechanic = model<IFavoriteMechanic>('FavoriteMechanic', favoriteMechanicSchema);
export default FavoriteMechanic;
