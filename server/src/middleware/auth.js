import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Sign in to continue.');
  try {
    req.userId = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }).sub;
  } catch {
    throw new HttpError(401, 'Your session expired. Sign in again.');
  }
  next();
}
