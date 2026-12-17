import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes'].includes(String(value).trim().toLowerCase());
};

const parsePort = (value, fallback = 5000) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0 || parsed > 65535) return fallback;
  return parsed;
};

/**
 * Validates and loads environment configuration without storing secrets in source code.
 * @returns {object} Normalized runtime config.
 */
export const loadEnv = () => {
  const isHostedProduction = Boolean(process.env.RENDER || process.env.VERCEL);
  const nodeEnv = process.env.NODE_ENV?.trim() || (isHostedProduction ? 'production' : 'development');
  const jwtSecret = process.env.JWT_SECRET?.trim();

  if (!jwtSecret || jwtSecret.length < 16) {
    throw new Error(
      'Missing or weak JWT_SECRET environment variable. Copy backend/.env.example to backend/.env and set a random JWT_SECRET of at least 16 characters.'
    );
  }

  const rawProvider = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const validProviders = new Set(['mock', 'openai', 'gemini']);
  if (rawProvider && !validProviders.has(rawProvider)) {
    throw new Error(`Invalid AI_PROVIDER "${rawProvider}". Expected one of: mock, openai, gemini.`);
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const openAiKey = process.env.OPENAI_API_KEY?.trim() || '';
  const aiApiKey = process.env.AI_API_KEY?.trim() || geminiKey || openAiKey || '';

  let aiProvider = rawProvider || 'mock';
  if (aiProvider === 'mock' && aiApiKey) {
    if (geminiKey || aiApiKey.startsWith('AIza')) {
      aiProvider = 'gemini';
    } else if (openAiKey || aiApiKey.startsWith('sk-')) {
      aiProvider = 'openai';
    }
  }

  const allowMemoryFallback =
    nodeEnv !== 'production' && parseBoolean(process.env.ALLOW_MEMORY_DB_FALLBACK, false);

  const mongodbUri = process.env.MONGODB_URI?.trim() || '';
  if (!mongodbUri && !allowMemoryFallback && nodeEnv !== 'test') {
    throw new Error(
      'Missing MONGODB_URI environment variable. Configure MONGODB_URI in backend/.env.'
    );
  }

  return {
    nodeEnv,
    port: parsePort(process.env.PORT, 5000),
    clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim(),
    serveFrontend: parseBoolean(process.env.SERVE_FRONTEND, true),
    mongodbUri,
    allowMemoryFallback,
    jwtSecret,
    jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
    ai: {
      provider: aiProvider,
      apiKey: aiApiKey,
      model: process.env.AI_MODEL?.trim() || '',
      baseUrl: process.env.AI_BASE_URL?.trim() || '',
      timeoutMs: parsePort(process.env.AI_TIMEOUT_MS, 15000),
    },
  };
};
