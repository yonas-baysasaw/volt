import mongoose, { ClientSession } from 'mongoose';

// Cached after the first attempt so we don't retry-and-fail on every single call —
// once we know this MongoDB instance doesn't support transactions, skip straight
// to the non-transactional fallback path.
let transactionsSupported: boolean | null = null;

function isUnsupportedTransactionError(err: any): boolean {
  const message = String(err?.message ?? '');
  return (
    err?.code === 20 || // IllegalOperation: "Transaction numbers are only allowed on a replica set member or mongos"
    /Transaction numbers are only allowed/i.test(message) ||
    /This MongoDB deployment does not support/i.test(message)
  );
}

/**
 * Replacement for Prisma's `prisma.$transaction(async (tx) => { ... })`.
 *
 * Uses a real MongoDB transaction when available (replica set / Atlas / sharded
 * cluster). On a plain standalone MongoDB — which doesn't support multi-document
 * transactions at all — this automatically falls back to running the same writes
 * without a session, so the app works out of the box with zero MongoDB setup.
 * You lose atomicity in that fallback case (a mid-way failure won't roll back
 * earlier writes), which is an acceptable trade-off for local dev; use a replica
 * set or MongoDB Atlas in production for real atomicity.
 */
export async function withTransaction<T>(fn: (session: ClientSession | undefined) => Promise<T>): Promise<T> {
  if (transactionsSupported === false) {
    return fn(undefined);
  }

  const session = await mongoose.startSession();
  try {
    let result: T;
    try {
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      transactionsSupported = true;
      return result!;
    } catch (err) {
      if (isUnsupportedTransactionError(err)) {
        transactionsSupported = false;
        console.warn(
          '[db] MongoDB transactions are not supported on this connection (standalone server) — ' +
            'falling back to non-transactional writes. This is fine for local dev; use a replica set ' +
            'or MongoDB Atlas in production for atomic multi-document writes.'
        );
        return fn(undefined);
      }
      throw err;
    }
  } finally {
    await session.endSession();
  }
}
