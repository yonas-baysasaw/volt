import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IMessage {
  _id: string;
  chatId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    ...idField,
    chatId: { type: String, ref: 'Chat', required: true },
    senderId: { type: String, ref: 'User', required: true },
    content: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

messageSchema.index({ chatId: 1 });

messageSchema.virtual('chat', { ref: 'Chat', localField: 'chatId', foreignField: '_id', justOne: true });
messageSchema.virtual('sender', { ref: 'User', localField: 'senderId', foreignField: '_id', justOne: true });

finalize(messageSchema);

export const Message = model<IMessage>('Message', messageSchema);
export default Message;
