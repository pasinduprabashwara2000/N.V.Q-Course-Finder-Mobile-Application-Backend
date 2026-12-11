import { RequestHandler } from 'express';
import User from '../models/User';
import { verifyToken, TokenPayload } from '../utils/token';

export const protect: RequestHandler = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    let payload: TokenPayload;
    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ message: 'Invalid or expired token' });
      return;
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      res.status(401).json({ message: 'Account not found or disabled' });
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

export const restrictTo =
  (...roles: Array<'Admin' | 'User'>): RequestHandler =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }
    next();
  };
