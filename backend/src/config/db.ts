import mongoose from 'mongoose';
import { env } from './env';

mongoose.set('strictQuery', true);

declare global {
  // eslint-disable-next-line no-var
  var __voltMongoConn: Promise<typeof mongoose> | undefined;
}

/**
 * Lazily connects to MongoDB and reuses the connection across hot reloads
 * in dev, mirroring the old singleton PrismaClient pattern.
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (!global.__voltMongoConn) {
    mongoose.connection.on('connected', () => console.log('🍃 MongoDB connected'));
    mongoose.connection.on('error', (err) => console.error('MongoDB connection error:', err));

    global.__voltMongoConn = mongoose
      .connect(env.MONGODB_URI, {
        autoIndex: env.NODE_ENV !== 'production',
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        global.__voltMongoConn = undefined;
        if (err?.name === 'MongooseServerSelectionError') {
          console.error(
            '\n❌ Could not reach MongoDB.\n' +
              `   URI: ${env.MONGODB_URI}\n\n` +
              '   Make sure MongoDB is actually running before starting the backend:\n' +
              '     • Docker: run `docker compose up --build` from the project root, or\n' +
              '     • Local install: start it with `mongod` (or your OS service), or\n' +
              '     • MongoDB Atlas: point MONGODB_URI in .env at your Atlas connection string.\n'
          );
        }
        throw err;
      });
  }
  return global.__voltMongoConn;
}

export default mongoose;
