import 'dotenv/config';

const PROVIDERS = {
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-3.8-flash',
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'openai/gpt-oss-120b',
  },
};

const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
const apiKey = process.env.LLM_API_KEY || '';

if (provider !== 'demo' && !PROVIDERS[provider]) {
  throw new Error(`LLM_PROVIDER must be gemini, groq or demo (got "${provider}")`);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ai_mock_interview',
  jwtSecret: process.env.JWT_SECRET || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  llm: {
    // Without a key the app still runs, in clearly labelled demo mode.
    demo: provider === 'demo' || !apiKey,
    provider,
    apiKey,
    model: process.env.LLM_MODEL || PROVIDERS[provider]?.model,
    baseUrl: process.env.LLM_BASE_URL || PROVIDERS[provider]?.baseUrl,
  },
};

export function assertEnv() {
  if (env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET is missing or shorter than 32 characters. Set it in server/.env');
  }
}
