import admin from 'firebase-admin';
import { env } from './env';

let initialized = false;

/**
 * Lazily initializes Firebase Admin. In production, provide credentials via
 * GOOGLE_APPLICATION_CREDENTIALS (a service account JSON path) or the
 * FIREBASE_SERVICE_ACCOUNT_JSON env var containing the JSON directly.
 */
export function getFirebaseApp(): admin.app.App | null {
  if (!env.FCM_PROJECT_ID) return null; // not configured — push is a no-op

  if (!initialized) {
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    admin.initializeApp({
      credential: serviceAccountJson
        ? admin.credential.cert(JSON.parse(serviceAccountJson))
        : admin.credential.applicationDefault(),
      projectId: env.FCM_PROJECT_ID,
    });
    initialized = true;
  }

  return admin.app();
}

export { admin };
