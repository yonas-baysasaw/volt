import { Request, Response } from 'express';
import { Notification, User } from '../models';
import { getIo } from '../socket/index';
import { sendPushToUser, registerDeviceToken, unregisterDeviceToken } from '../services/push.service';

type NotifType = 'REQUEST_UPDATE' | 'CHAT_MESSAGE' | 'PAYMENT' | 'SYSTEM' | 'PROMO';

/** Create + push (via socket and FCM) a notification to a single user. */
export async function notifyUser(userId: string, type: NotifType, title: string, body: string, data?: Record<string, unknown>) {
  const notification = await Notification.create({ userId, type, title, body, data });
  try {
    getIo().to(`user:${userId}`).emit('notification:new', notification.toJSON());
  } catch {
    // socket not initialized (e.g. in tests) — safe to ignore
  }

  // Push notification for when the app is backgrounded/closed. Fire-and-forget
  // so a slow or misconfigured FCM never blocks the calling request.
  sendPushToUser(userId, title, body, data ? stringifyData(data) : undefined).catch((e) =>
    console.error('Push delivery failed:', e)
  );

  return notification;
}

function stringifyData(data: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]));
}

/** Broadcast a notification to every Admin user (e.g. new request alerts). */
export async function notifyAdmins(type: NotifType, title: string, body: string, data?: Record<string, unknown>) {
  const admins = await User.find({ role: 'ADMIN' }).select('_id');
  await Promise.all(admins.map((a) => notifyUser(a.id, type, title, body, data)));
}

// ---------------------------------------------------------------
// REST endpoints
// ---------------------------------------------------------------
export async function listMyNotifications(req: Request, res: Response) {
  const { userId } = req.user!;
  const notifications = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(50);
  res.json(notifications);
}

export async function markNotificationRead(req: Request, res: Response) {
  const { userId } = req.user!;
  const { id } = req.params;
  const result = await Notification.updateMany({ _id: id, userId }, { isRead: true });
  res.json({ updated: result.modifiedCount });
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const { userId } = req.user!;
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
  res.json({ message: 'All notifications marked as read' });
}

// ---------------------------------------------------------------
// DEVICE TOKEN REGISTRATION (for FCM push)
// ---------------------------------------------------------------
export async function registerDevice(req: Request, res: Response) {
  const { userId } = req.user!;
  const { token, platform } = req.body as { token: string; platform?: string };
  await registerDeviceToken(userId, token, platform);
  res.status(201).json({ message: 'Device registered for push notifications' });
}

export async function unregisterDevice(req: Request, res: Response) {
  const { token } = req.body as { token: string };
  await unregisterDeviceToken(token);
  res.json({ message: 'Device unregistered' });
}
