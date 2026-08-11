import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { RefreshToken, User, Mechanic } from '../models';

const SALT_ROUNDS = 12;

export interface AccessTokenPayload {
  userId: string;
  role: 'CUSTOMER' | 'MECHANIC' | 'ADMIN';
  mechanicId?: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRY,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

/**
 * Issues a refresh token, persists it (hashed reference not required since
 * the token itself is a high-entropy UUID-based JWT stored server-side for
 * revocation lookups), and returns the raw token string to send to the client.
 */
export async function issueRefreshToken(userId: string): Promise<string> {
  const jti = uuidv4();
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  const token = jwt.sign({ userId, jti }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.JWT_REFRESH_EXPIRY_DAYS}d`,
  } as jwt.SignOptions);

  await RefreshToken.create({ token, userId, expiresAt });

  return token;
}

export async function rotateRefreshToken(
  oldToken: string
): Promise<{ accessToken: string; refreshToken: string; payload: AccessTokenPayload }> {
  const decoded = jwt.verify(oldToken, env.JWT_REFRESH_SECRET) as { userId: string; jti: string };

  const stored = await RefreshToken.findOne({ token: oldToken });
  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new Error('Invalid or expired refresh token');
  }

  // Revoke the old token (rotation) and issue a new pair
  stored.revoked = true;
  await stored.save();

  const user = await User.findById(decoded.userId);
  if (!user) throw new Error('User not found');
  const mechanicProfile = await Mechanic.findOne({ userId: user.id });

  const payload: AccessTokenPayload = {
    userId: user.id,
    role: user.role,
    mechanicId: mechanicProfile?.id,
  };

  const accessToken = signAccessToken(payload);
  const refreshToken = await issueRefreshToken(user.id);

  return { accessToken, refreshToken, payload };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await RefreshToken.updateMany({ token }, { revoked: true });
}

export function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
