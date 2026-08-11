import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';
import { SERVICE_CATEGORIES } from './Mechanic';

export const REQUEST_STATUSES = [
  'SEARCHING',
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'ARRIVED',
  'INSPECTION_STARTED',
  'INSPECTION_COMPLETED',
  'WAITING_OTP',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
] as const;

export interface IRequest {
  _id: string;
  customerId: string;
  vehicleId?: string | null;
  serviceId: string;
  budgetRange: 'LOW' | 'MEDIUM' | 'PREMIUM';
  description?: string | null;
  photoUrls: string[];
  videoUrls: string[];
  address: string;
  latitude: number;
  longitude: number;
  status: (typeof REQUEST_STATUSES)[number];
  promoCodeId?: string | null;
  mechanicId?: string | null;
  cancelledReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date | null;
}

const requestSchema = new Schema<IRequest>(
  {
    ...idField,
    customerId: { type: String, ref: 'User', required: true },
    vehicleId: { type: String, ref: 'Vehicle', default: null },
    serviceId: { type: String, ref: 'Service', required: true },
    budgetRange: { type: String, enum: ['LOW', 'MEDIUM', 'PREMIUM'], required: true },
    description: { type: String, default: null },
    photoUrls: { type: [String], default: [] },
    videoUrls: { type: [String], default: [] },
    address: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    status: { type: String, enum: REQUEST_STATUSES, default: 'SEARCHING' },
    promoCodeId: { type: String, ref: 'PromoCode', default: null },
    mechanicId: { type: String, ref: 'Mechanic', default: null },
    cancelledReason: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

// keep the enum export usable for validation elsewhere without a circular import
export const _serviceCategories = SERVICE_CATEGORIES;

requestSchema.index({ status: 1 });
requestSchema.index({ customerId: 1 });
requestSchema.index({ mechanicId: 1 });
requestSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

requestSchema.virtual('customer', { ref: 'User', localField: 'customerId', foreignField: '_id', justOne: true });
requestSchema.virtual('vehicle', { ref: 'Vehicle', localField: 'vehicleId', foreignField: '_id', justOne: true });
requestSchema.virtual('service', { ref: 'Service', localField: 'serviceId', foreignField: '_id', justOne: true });
requestSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });
requestSchema.virtual('promoCode', { ref: 'PromoCode', localField: 'promoCodeId', foreignField: '_id', justOne: true });
requestSchema.virtual('assignments', { ref: 'Assignment', localField: '_id', foreignField: 'requestId' });
requestSchema.virtual('otpVerifications', { ref: 'OTPVerification', localField: '_id', foreignField: 'requestId' });
requestSchema.virtual('chat', { ref: 'Chat', localField: '_id', foreignField: 'requestId', justOne: true });
requestSchema.virtual('review', { ref: 'Review', localField: '_id', foreignField: 'requestId', justOne: true });
requestSchema.virtual('invoice', { ref: 'Invoice', localField: '_id', foreignField: 'requestId', justOne: true });

finalize(requestSchema);

export const RequestModel = model<IRequest>('Request', requestSchema);
export default RequestModel;
