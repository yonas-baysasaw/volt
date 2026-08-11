import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/auth';
import { LocationHistory, Message } from '../models';

let io: Server;

export function initSocket(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*', credentials: true }, // tighten to known client origins in production
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('Authentication required'));
    try {
      (socket as any).user = verifyAccessToken(token);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user;
    socket.join(`user:${user.userId}`);
    if (user.mechanicId) socket.join(`mechanic:${user.mechanicId}`);

    // --- Live mechanic location updates -> forwarded to the customer tracking the job
    socket.on('mechanic:location', async ({ requestId, latitude, longitude }) => {
      if (!user.mechanicId) return;
      await LocationHistory.create({ mechanicId: user.mechanicId, latitude, longitude });
      io.to(`request:${requestId}`).emit('mechanic:location', { requestId, latitude, longitude });
    });

    // --- Join a specific request room (customer + assigned mechanic) for live status/chat
    socket.on('request:join', (requestId: string) => {
      socket.join(`request:${requestId}`);
    });

    // --- Chat messages
    socket.on('chat:message', async ({ chatId, content }) => {
      const message = await Message.create({ chatId, senderId: user.userId, content });
      io.to(`chat:${chatId}`).emit('chat:message', message.toJSON());
    });

    socket.on('chat:join', (chatId: string) => socket.join(`chat:${chatId}`));

    socket.on('disconnect', () => {
      // presence cleanup hook if needed
    });
  });

  return io;
}

/** Emit a request status change to everyone watching that request room. */
export function emitRequestStatusUpdate(requestId: string, status: string, payload: Record<string, unknown> = {}) {
  io.to(`request:${requestId}`).emit('request:status', { requestId, status, ...payload });
}

/** Push a new job offer directly to a specific mechanic. */
export function emitJobOffer(mechanicId: string, request: unknown) {
  io.to(`mechanic:${mechanicId}`).emit('job:offer', request);
}

export function getIo() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}
