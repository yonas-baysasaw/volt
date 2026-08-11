import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface ILocationHistory {
  _id: string;
  mechanicId: string;
  latitude: number;
  longitude: number;
  recordedAt: Date;
}

const locationHistorySchema = new Schema<ILocationHistory>(
  {
    ...idField,
    mechanicId: { type: String, ref: 'Mechanic', required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    recordedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

locationHistorySchema.index({ mechanicId: 1, recordedAt: 1 });

finalize(locationHistorySchema);

export const LocationHistory = model<ILocationHistory>('LocationHistory', locationHistorySchema);
export default LocationHistory;
