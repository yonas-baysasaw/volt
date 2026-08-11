import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IChat {
  _id: string;
  requestId: string;
  customerId: string;
  mechanicId: string;
  createdAt: Date;
}

const chatSchema = new Schema<IChat>(
  {
    ...idField,
    requestId: { type: String, ref: 'Request', required: true, unique: true },
    customerId: { type: String, ref: 'User', required: true },
    mechanicId: { type: String, ref: 'Mechanic', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

chatSchema.virtual('request', { ref: 'Request', localField: 'requestId', foreignField: '_id', justOne: true });
chatSchema.virtual('customer', { ref: 'User', localField: 'customerId', foreignField: '_id', justOne: true });
chatSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });
chatSchema.virtual('messages', { ref: 'Message', localField: '_id', foreignField: 'chatId' });

finalize(chatSchema);

export const Chat = model<IChat>('Chat', chatSchema);
export default Chat;
