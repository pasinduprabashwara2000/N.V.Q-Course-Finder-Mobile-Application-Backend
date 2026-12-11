import jwt, { SignOptions } from 'jsonwebtoken';
import type { UserDoc } from '../models/User';

export interface TokenPayload {
  sub: string;
  role: 'Admin' | 'User';
}

const secret = (): string => {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set');
  return s;
};

export const signToken = (user: UserDoc): string =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, secret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
  });

export const verifyToken = (token: string): TokenPayload => jwt.verify(token, secret()) as unknown as TokenPayload;
