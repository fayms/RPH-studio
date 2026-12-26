import dotenv from 'dotenv';
import express from 'express';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LocalStore } from './server/localStore.ts';
import { createLocalRouter } from './server/localRoutes.ts';
import { createGeminiRouter } from './server/geminiRoutes.ts';
import { createWorkspaceRouter } from './server/workspaceRoutes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));

function detectLanAddresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const net of entries) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  const store = new LocalStore(dataDir);
  // Warm up local store so data/rph-studio.json is seeded on first boot
  await store.getState();

  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(String(process.env.GEMINI_API_KEY || '').trim());
    const workspaceConfigured = Boolean(String(process.env.VITE_GOOGLE_CLIENT_ID || '').trim());
    res.json({
      ok: true,
      storageMode: 'local',
      geminiConfigured,
      geminiModel: String(process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash',
      workspaceConfigured,
      dataDir,
      version: '1.0.0',
    });
  });

  app.use('/api/local', createLocalRouter(store));
  app.use('/api/ai', createGeminiRouter(store));
  app.use('/api/workspace', createWorkspaceRouter(store));

  if (isProd) {
    const distDir = path.join(__dirname, 'dist');
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      console.error('Production build not found in dist/. Run "npm run build" first.');
      process.exit(1);
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, host, () => {
    console.log('');
    console.log('====================================================');
    console.log(`  RPH Studio (Self-Hosted • ${isProd ? 'Production' : 'Dev'})`);
    console.log('====================================================');
    console.log(`  Local URL : http://localhost:${port}`);
    for (const ip of detectLanAddresses()) {
      console.log(`  LAN URL   : http://${ip}:${port}`);
    }
    console.log(`  Data Dir  : ${dataDir}`);
    console.log(`  Gemini AI : ${process.env.GEMINI_API_KEY ? `Configured (${process.env.GEMINI_MODEL || 'gemini-2.5-flash'})` : 'Not set (Manual/Local mode active)'}`);
    console.log('====================================================');
    console.log('');
  });
}

startServer().catch((err) => {
  console.error('Failed to start RPH Studio server:', err);
  process.exit(1);
});
