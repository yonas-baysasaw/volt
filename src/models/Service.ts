import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';
import { SERVICE_CATEGORIES } from './Mechanic';

export interface IService {
  _id: string;
  category: string;
  name: string;
  description?: string | null;
  coinCost: number;
  icon?: string | null;
  isActive: boolean;
}

const serviceSchema = new Schema<IService>(
  {
    ...idField,
    category: { type: String, enum: SERVICE_CATEGORIES, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, default: null },
    coinCost: { type: Number, required: true },
    icon: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

serviceSchema.virtual('requests', { ref: 'Request', localField: '_id', foreignField: 'serviceId' });

finalize(serviceSchema);

export const Service = model<IService>('Service', serviceSchema);
export default Service;
