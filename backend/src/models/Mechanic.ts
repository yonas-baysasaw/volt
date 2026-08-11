import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export const SERVICE_CATEGORIES = [
  'INSPECTION',
  'REPAIR',
  'BATTERY_DIAGNOSIS',
  'CHARGING_ISSUE',
  'HOME_CHARGER_INSTALLATION',
  'MAINTENANCE',
  'EMERGENCY',
  'OTHER',
] as const;

export interface IMechanic {
  _id: string;
  userId: string;
  nationalId: string;
  drivingLicenseUrl?: string | null;
  businessLicenseUrl: string;
  yearsExperience: number;
  certificateUrls: string[];
  garageAddress: string;
  latitude?: number | null;
  longitude?: number | null;
  specializations: string[];
  availability: 'ONLINE' | 'OFFLINE' | 'BUSY';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  approvedAt?: Date | null;
  approvedById?: string | null;
  averageRating: number;
  totalRatings: number;
  totalJobsCompleted: number;
  rankPoints: number;
  createdAt: Date;
  updatedAt: Date;
}

const mechanicSchema = new Schema<IMechanic>(
  {
    ...idField,
    userId: { type: String, ref: 'User', required: true, unique: true },
    nationalId: { type: String, required: true },
    drivingLicenseUrl: { type: String, default: null },
    businessLicenseUrl: { type: String, required: true },
    yearsExperience: { type: Number, required: true },
    certificateUrls: { type: [String], default: [] },
    garageAddress: { type: String, required: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    specializations: { type: [String], enum: SERVICE_CATEGORIES, default: [] },
    availability: { type: String, enum: ['ONLINE', 'OFFLINE', 'BUSY'], default: 'OFFLINE' },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING',
    },
    approvedAt: { type: Date, default: null },
    approvedById: { type: String, ref: 'User', default: null },
    averageRating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    totalJobsCompleted: { type: Number, default: 0 },
    rankPoints: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

mechanicSchema.index({ approvalStatus: 1 });
mechanicSchema.index({ availability: 1 });
mechanicSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

mechanicSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });
mechanicSchema.virtual('wallet', { ref: 'Wallet', localField: '_id', foreignField: 'mechanicId', justOne: true });
mechanicSchema.virtual('assignments', { ref: 'Assignment', localField: '_id', foreignField: 'mechanicId' });
mechanicSchema.virtual('requestsHandled', { ref: 'Request', localField: '_id', foreignField: 'mechanicId' });
mechanicSchema.virtual('reviewsReceived', { ref: 'Review', localField: '_id', foreignField: 'mechanicId' });
mechanicSchema.virtual('chats', { ref: 'Chat', localField: '_id', foreignField: 'mechanicId' });
mechanicSchema.virtual('favoritedBy', { ref: 'FavoriteMechanic', localField: '_id', foreignField: 'mechanicId' });
mechanicSchema.virtual('documents', { ref: 'MechanicDocument', localField: '_id', foreignField: 'mechanicId' });
mechanicSchema.virtual('locationHistory', { ref: 'LocationHistory', localField: '_id', foreignField: 'mechanicId' });

finalize(mechanicSchema);

export const Mechanic = model<IMechanic>('Mechanic', mechanicSchema);
export default Mechanic;
