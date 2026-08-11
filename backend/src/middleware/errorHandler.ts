import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error(`[error] ${req.method} ${req.path}:`, err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Mongo duplicate key error (unique index violation) — mirrors Prisma's P2002
  if (err?.code === 11000 || err?.code === 11001) {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }

  // Mongoose "document not found" style errors (CastError on a bad id, etc.)
  if (err?.name === 'CastError') {
    return res.status(404).json({ error: 'Record not found.' });
  }

  if (err?.name === 'ValidationError') {
    return res.status(422).json({ error: 'Validation failed', details: err.errors });
  }

  if (err?.name === 'ZodError') {
    return res.status(422).json({ error: 'Validation failed', details: err.errors });
  }

  return res.status(500).json({ error: 'Internal server error' });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
}
