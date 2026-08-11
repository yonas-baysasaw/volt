import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IOTPVerification {
  _id: string;
  userId: string;
  requestId?: string | null;
  purpose: 'SIGNUP_VERIFICATION' | 'JOB_COMPLETION' | 'PASSWORD_RESET' | 'LOGIN_2FA';
  code: string;
  expiresAt: Date;
  verified: boolean;
  attempts: number;
  createdAt: Date;
}

const otpVerificationSchema = new Schema<IOTPVerification>(
  {
    ...idField,
    userId: { type: String, ref: 'User', required: true },
    requestId: { type: String, ref: 'Request', default: null },
    purpose: {
      type: String,
      enum: ['SIGNUP_VERIFICATION', 'JOB_COMPLETION', 'PASSWORD_RESET', 'LOGIN_2FA'],
      required: true,
    },
    code: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    verified: { type: Boolean, default: false },
    attempts: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

otpVerificationSchema.index({ userId: 1, purpose: 1 });

finalize(otpVerificationSchema);

export const OTPVerification = model<IOTPVerification>('OTPVerification', otpVerificationSchema);
export default OTPVerification;
