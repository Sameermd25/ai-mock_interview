import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import interviewRoutes from './routes/interviews.js';
import { errorHandler, notFound } from './middleware/errors.js';

const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));

export function createApp() {
  const app = express();
  // Behind a host's proxy, this keeps rate limits per visitor instead of shared by everyone.
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.clientUrl }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, demo: env.llm.demo, model: env.llm.demo ? null : env.llm.model });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/interviews', interviewRoutes);

  app.use('/api', notFound);

  // In production the same server also serves the built React app.
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
