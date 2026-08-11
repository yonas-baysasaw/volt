import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, AccessTokenPayload } from '../utils/auth';

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = header.slice('Bearer '.length);
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired access token' });
  }
}

export function requireRole(...roles: Array<'CUSTOMER' | 'MECHANIC' | 'ADMIN'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this resource' });
    }
    next();
  };
}

/** Ensures a mechanic is approved by Admin before they can act on jobs. */
export async function requireApprovedMechanic(req: Request, res: Response, next: NextFunction) {
  const { Mechanic } = await import('../models');
  if (!req.user?.mechanicId) {
    return res.status(403).json({ error: 'Mechanic profile required' });
  }
  const mechanic = await Mechanic.findById(req.user.mechanicId);
  if (!mechanic || mechanic.approvalStatus !== 'APPROVED') {
    return res.status(403).json({ error: 'Mechanic account is not yet approved by Admin' });
  }
  next();
}
