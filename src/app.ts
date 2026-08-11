import express from 'express';
import 'express-async-errors';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

import authRoutes from './routes/auth.routes';
import walletRoutes from './routes/wallet.routes';
import requestRoutes from './routes/request.routes';
import mechanicRoutes from './routes/mechanic.routes';
import adminRoutes from './routes/admin.routes';
import notificationRoutes from './routes/notification.routes';
import chatRoutes from './routes/chat.routes';
import favoriteRoutes from './routes/favorite.routes';
import promoRoutes from './routes/promo.routes';
import uploadRoutes from './routes/upload.routes';

const app = express();

// --- Security & core middleware -----------------------------------------
app.use(helmet());
app.use(
  cors({
    origin: [env.CLIENT_CUSTOMER_URL, env.CLIENT_MECHANIC_URL, env.CLIENT_ADMIN_URL],
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined'));

// Global rate limiter (per-route limiters add extra protection on auth/OTP)
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// --- Health check ----------------------------------------------------------
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'volt-backend' }));

// --- Routes ------------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/mechanics', mechanicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/promo-codes', promoRoutes);
app.use('/api/uploads', uploadRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
