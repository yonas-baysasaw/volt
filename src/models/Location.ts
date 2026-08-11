import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface ILocation {
  _id: string;
  userId: string;
  label?: string | null;
  address: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
  createdAt: Date;
}

const locationSchema = new Schema<ILocation>(
  {
    ...idField,
    userId: { type: String, ref: 'User', required: true },
    label: { type: String, default: null },
    address: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    isDefault: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

locationSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });

finalize(locationSchema);

export const Location = model<ILocation>('Location', locationSchema);
export default Location;
