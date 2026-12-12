import { ErrorRequestHandler, RequestHandler } from 'express';

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

interface AppError extends Error {
  status?: number;
  code?: number;
  path?: string;
  keyValue?: Record<string, unknown>;
  errors?: Record<string, { message: string }>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err: AppError, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    res.status(400).json({ message: errors.length ? errors.join('\n') : 'Validation failed', errors });
    return;
  }
  if (err.name === 'CastError') {
    res.status(400).json({ message: `Invalid ${err.path}` });
    return;
  }
  if (err.code === 11000) {
    res.status(409).json({ message: 'Duplicate value', fields: Object.keys(err.keyValue || {}) });
    return;
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
};
