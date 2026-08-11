import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IRefreshToken {
  _id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  revoked: boolean;
  createdAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    ...idField,
    token: { type: String, required: true, unique: true },
    userId: { type: String, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

finalize(refreshTokenSchema);

export const RefreshToken = model<IRefreshToken>('RefreshToken', refreshTokenSchema);
export default RefreshToken;
