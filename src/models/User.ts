import { Schema, model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { idField, finalize } from './plugin';

export type Role = 'CUSTOMER' | 'MECHANIC' | 'ADMIN';

export interface IUser {
  _id: string;
  role: Role;
  name: string;
  email?: string | null;
  phone: string;
  passwordHash: string;
  profilePictureUrl?: string | null;
  isPhoneVerified: boolean;
  isEmailVerified: boolean;
  isActive: boolean;
  referralCode: string;
  referredById?: string | null;
  referralBonusAwarded: boolean;
  deviceTokens: string[];
  loyaltyPoints: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    ...idField,
    role: { type: String, enum: ['CUSTOMER', 'MECHANIC', 'ADMIN'], default: 'CUSTOMER' },
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    phone: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    profilePictureUrl: { type: String, default: null },
    isPhoneVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    referralCode: { type: String, unique: true, default: () => uuidv4() },
    referredById: { type: String, ref: 'User', default: null },
    referralBonusAwarded: { type: Boolean, default: false },
    deviceTokens: { type: [String], default: [] },
    loyaltyPoints: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

userSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// Relations (mirror Prisma's `include` shape via populate)
userSchema.virtual('mechanicProfile', { ref: 'Mechanic', localField: '_id', foreignField: 'userId', justOne: true });
userSchema.virtual('wallet', { ref: 'Wallet', localField: '_id', foreignField: 'userId', justOne: true });
userSchema.virtual('vehicles', { ref: 'Vehicle', localField: '_id', foreignField: 'ownerId' });
userSchema.virtual('savedLocations', { ref: 'Location', localField: '_id', foreignField: 'userId' });
userSchema.virtual('requests', { ref: 'Request', localField: '_id', foreignField: 'customerId' });
userSchema.virtual('favoriteMechanics', { ref: 'FavoriteMechanic', localField: '_id', foreignField: 'customerId' });
userSchema.virtual('reviewsGiven', { ref: 'Review', localField: '_id', foreignField: 'authorId' });
userSchema.virtual('notifications', { ref: 'Notification', localField: '_id', foreignField: 'userId' });
userSchema.virtual('referredBy', { ref: 'User', localField: 'referredById', foreignField: '_id', justOne: true });
userSchema.virtual('referrals', { ref: 'User', localField: '_id', foreignField: 'referredById' });

finalize(userSchema);

export const User = model<IUser>('User', userSchema);
export default User;
