import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IDeviceToken {
  _id: string;
  userId: string;
  token: string;
  platform?: string | null;
  createdAt: Date;
}

const deviceTokenSchema = new Schema<IDeviceToken>(
  {
    ...idField,
    userId: { type: String, ref: 'User', required: true },
    token: { type: String, required: true, unique: true },
    platform: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

deviceTokenSchema.index({ userId: 1 });

finalize(deviceTokenSchema);

export const DeviceToken = model<IDeviceToken>('DeviceToken', deviceTokenSchema);
export default DeviceToken;
