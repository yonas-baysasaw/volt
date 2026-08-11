import { DeviceToken } from '../models';
import { getFirebaseApp, admin } from '../config/firebase';

export async function registerDeviceToken(userId: string, token: string, platform?: string) {
  await DeviceToken.findOneAndUpdate(
    { token },
    { userId, platform, token },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function unregisterDeviceToken(token: string) {
  await DeviceToken.deleteMany({ token });
}

/**
 * Sends a push notification to every device registered to a user.
 * Silently no-ops if Firebase isn't configured (dev/local) so the rest of
 * the notification pipeline (DB row + socket push) still works.
 */
export async function sendPushToUser(userId: string, title: string, body: string, data?: Record<string, string>) {
  const app = getFirebaseApp();
  if (!app) return;

  const tokens = await DeviceToken.find({ userId }).select('token');
  if (tokens.length === 0) return;

  try {
    const response = await admin.messaging(app).sendEachForMulticast({
      tokens: tokens.map((t) => t.token),
      notification: { title, body },
      data,
    });

    // Clean up tokens that are no longer valid (uninstalled app, expired, etc.)
    const staleTokens = response.responses
      .map((r, i) => (!r.success ? tokens[i].token : null))
      .filter((t): t is string => t !== null);

    if (staleTokens.length > 0) {
      await DeviceToken.deleteMany({ token: { $in: staleTokens } });
    }
  } catch (err) {
    console.error('FCM push failed:', err);
  }
}
