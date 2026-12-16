import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const run = (command, envOverrides = {}) => {
  console.log(`[build] Running: ${command}`);
  execSync(command, {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      ...envOverrides,
    },
  });
};

const isRemoteCi = Boolean(process.env.RENDER || process.env.CI);
const hasBackendDeps = fs.existsSync(path.join(rootDir, 'backend', 'node_modules', 'express'));
const hasFrontendVite = fs.existsSync(path.join(rootDir, 'frontend', 'node_modules', 'vite'));

if (isRemoteCi || !hasBackendDeps) {
  run('npm --prefix backend install --omit=dev');
}

if (isRemoteCi || !hasFrontendVite) {
  run('npm --prefix frontend install --include=dev', {
    NODE_ENV: 'development',
    npm_config_production: 'false',
  });
}

run('npm --prefix frontend run build');
