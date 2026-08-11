import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface INotification {
  _id: string;
  userId: string;
  type: 'REQUEST_UPDATE' | 'CHAT_MESSAGE' | 'PAYMENT' | 'SYSTEM' | 'PROMO';
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    ...idField,
    userId: { type: String, ref: 'User', required: true },
    type: { type: String, enum: ['REQUEST_UPDATE', 'CHAT_MESSAGE', 'PAYMENT', 'SYSTEM', 'PROMO'], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    data: { type: Schema.Types.Mixed, default: null },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

notificationSchema.index({ userId: 1, isRead: 1 });

notificationSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });

finalize(notificationSchema);

export const Notification = model<INotification>('Notification', notificationSchema);
export default Notification;
