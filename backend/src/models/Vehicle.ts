import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IVehicle {
  _id: string;
  ownerId: string;
  make: string;
  model?: string | null;
  year?: number | null;
  plateNumber?: string | null;
  createdAt: Date;
}

const vehicleSchema = new Schema<IVehicle>(
  {
    ...idField,
    ownerId: { type: String, ref: 'User', required: true },
    make: { type: String, required: true },
    model: { type: String, default: null },
    year: { type: Number, default: null },
    plateNumber: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

vehicleSchema.virtual('owner', { ref: 'User', localField: 'ownerId', foreignField: '_id', justOne: true });
vehicleSchema.virtual('requests', { ref: 'Request', localField: '_id', foreignField: 'vehicleId' });

finalize(vehicleSchema);

export const Vehicle = model<IVehicle>('Vehicle', vehicleSchema);
export default Vehicle;
