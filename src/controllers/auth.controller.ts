import { RequestHandler, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import User, { UserDoc } from '../models/User';
import { signToken } from '../utils/token';

const googleClient = new OAuth2Client();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sendAuth = (res: Response, user: UserDoc, status = 200) => {
  res.status(status).json({ token: signToken(user), user: user.toSafeJSON() });
};

export const register: RequestHandler = async (req, res, next) => {
  try {
    const { name, email, password } = req.body as { name?: string; email?: string; password?: string };
    if (!name || !email || !password) {
      res.status(400).json({ message: 'name, email and password are required' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ message: 'Invalid email' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ message: 'Password must be at least 8 characters' });
      return;
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      res.status(409).json({ message: 'Email already registered' });
      return;
    }

    const user = await User.create({
      name,
      email,
      hashedPassword: await User.hashPassword(password),
    });
    sendAuth(res, user, 201);
  } catch (err) {
    next(err);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ message: 'email and password are required' });
      return;
    }
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+hashedPassword');
    if (!user || !(await user.comparePassword(password))) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ message: 'Account disabled' });
      return;
    }
    sendAuth(res, user);
  } catch (err) {
    next(err);
  }
};

// Mobile app signs in with Google, gets an ID token, and posts it here.
export const google: RequestHandler = async (req, res, next) => {
  try {
    const { idToken } = req.body as { idToken?: string };
    if (!idToken) {
      res.status(400).json({ message: 'idToken is required' });
      return;
    }

    const audience = (process.env.GOOGLE_CLIENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!audience.length) {
      res.status(500).json({ message: 'GOOGLE_CLIENT_IDS is not configured' });
      return;
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken, audience });
      payload = ticket.getPayload();
    } catch {
      res.status(401).json({ message: 'Invalid Google token' });
      return;
    }
    if (!payload || !payload.email || !payload.email_verified) {
      res.status(401).json({ message: 'Google email not verified' });
      return;
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] }).select('+googleId');

    if (!user) {
      user = await User.create({ name: payload.name || email.split('@')[0], email, googleId: payload.sub });
    } else if (!user.googleId) {
      user.googleId = payload.sub; // link existing email account to Google
      await user.save();
    }
    if (!user.isActive) {
      res.status(403).json({ message: 'Account disabled' });
      return;
    }

    sendAuth(res, user);
  } catch (err) {
    next(err);
  }
};

export const me: RequestHandler = (req, res) => {
  res.json({ user: req.user!.toSafeJSON() });
};
