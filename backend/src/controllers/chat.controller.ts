import { Request, Response } from 'express';
import { Chat, Message } from '../models';
import { AppError } from '../middleware/errorHandler';

async function assertChatAccess(chatId: string, userId: string, mechanicId?: string) {
  const chat = await Chat.findById(chatId);
  if (!chat) throw new AppError('Chat not found', 404);
  const isCustomer = chat.customerId === userId;
  const isMechanic = chat.mechanicId === mechanicId;
  if (!isCustomer && !isMechanic) throw new AppError('You do not have access to this chat', 403);
  return chat;
}

// GET /api/chats/request/:requestId — resolve the chat for a given request
export async function getChatByRequest(req: Request, res: Response) {
  const { requestId } = req.params;
  const { userId, mechanicId } = req.user!;

  const chat = await Chat.findOne({ requestId })
    .populate('customer', 'name profilePictureUrl')
    .populate({ path: 'mechanic', populate: { path: 'user', select: 'name profilePictureUrl' } });
  if (!chat) throw new AppError('No chat exists for this request yet', 404);

  const isCustomer = chat.customerId === userId;
  const isMechanic = chat.mechanicId === mechanicId;
  if (!isCustomer && !isMechanic) throw new AppError('You do not have access to this chat', 403);

  res.json(chat);
}

// GET /api/chats/:id/messages — paginated history
export async function getChatMessages(req: Request, res: Response) {
  const { id } = req.params;
  const { userId, mechanicId } = req.user!;
  const cursor = req.query.cursor as string | undefined;
  const take = Math.min(parseInt((req.query.limit as string) ?? '30', 10), 100);

  await assertChatAccess(id, userId, mechanicId);

  const filter: Record<string, unknown> = { chatId: id };
  if (cursor) {
    const cursorMessage = await Message.findById(cursor);
    if (cursorMessage) {
      // Prisma's cursor pagination walked backwards (desc createdAt) from the
      // cursor row, excluding it — replicate with a compound createdAt/_id filter.
      filter.$or = [
        { createdAt: { $lt: cursorMessage.createdAt } },
        { createdAt: cursorMessage.createdAt, _id: { $lt: cursorMessage.id } },
      ];
    }
  }

  const messages = await Message.find(filter).sort({ createdAt: -1, _id: -1 }).limit(take);

  res.json({ messages: messages.reverse(), nextCursor: messages.length === take ? messages[0]?.id : null });
}

// PATCH /api/chats/:id/read — mark all messages from the other party as read
export async function markChatRead(req: Request, res: Response) {
  const { id } = req.params;
  const { userId, mechanicId } = req.user!;

  await assertChatAccess(id, userId, mechanicId);

  await Message.updateMany({ chatId: id, senderId: { $ne: userId }, isRead: false }, { isRead: true });

  res.json({ message: 'Chat marked as read' });
}
