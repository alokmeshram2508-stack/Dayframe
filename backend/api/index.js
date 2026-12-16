import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/config/db.js';
import { loadEnv } from '../src/config/env.js';

let cachedApp = null;

/**
 * Vercel Serverless Function entry point for the Dayframe Express API.
 */
export default async function handler(req, res) {
  const config = loadEnv();
  await connectDatabase(config);
  if (!cachedApp) {
    cachedApp = createApp(config);
  }
  return cachedApp(req, res);
}
