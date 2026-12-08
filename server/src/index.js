import mongoose from 'mongoose';
import { createApp } from './app.js';
import { assertEnv, env } from './config/env.js';

try {
  assertEnv();
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
  createApp().listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}`);
    console.log(env.llm.demo ? 'AI: DEMO MODE (no LLM_API_KEY set)' : `AI: ${env.llm.provider} / ${env.llm.model}`);
  });
} catch (err) {
  console.error('Could not start the server:', err.message);
  process.exit(1);
}
