import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: 'Too many attempts. Wait a few minutes and try again.' },
});

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });
const sign = (u) => jwt.sign({ sub: String(u._id) }, env.jwtSecret, { expiresIn: '7d' });
const str = (v) => (typeof v === 'string' ? v.trim() : '');

router.post('/register', limiter, async (req, res) => {
  const name = str(req.body?.name);
  const email = str(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || name.length > 60) throw new HttpError(400, 'Enter your name (up to 60 characters).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (password.length < 8 || password.length > 72) throw new HttpError(400, 'Password must be 8 to 72 characters.');
  if (await User.exists({ email })) throw new HttpError(409, 'That email already has an account. Sign in instead.');

  try {
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'That email already has an account. Sign in instead.');
    throw err;
  }
});

router.post('/login', limiter, async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const user = email ? await User.findOne({ email }).select('+passwordHash') : null;
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(401, 'Account not found. Sign in again.');
  res.json({ user: publicUser(user) });
});

export default router;
