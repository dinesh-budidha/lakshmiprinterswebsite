import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { createApiApp } from './src/server/app.js';
import { getStore } from './src/server/store.js';

const portArgIdx = process.argv.indexOf('--port');
const cliPort = portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) : NaN;
const PORT = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.PORT || 3000);

export async function createApp(options: { attachVite?: boolean; httpServer?: http.Server } = {}) {
  const attachVite = options.attachVite ?? process.env.NODE_ENV !== 'test';
  const app = createApiApp();

  if (attachVite) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const isHmrDisabled = process.env.DISABLE_HMR === 'true';
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: isHmrDisabled ? false : true,
          ws: options.httpServer ? { server: options.httpServer } : isHmrDisabled ? false : undefined,
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

async function startServer() {
  getStore();
  const httpServer = http.createServer();
  const app = await createApp({ attachVite: true, httpServer });
  httpServer.on('request', app);
  httpServer.on('error', (err) => {
    console.error('Failed to bind Lakshmi Printers server:', err);
    process.exit(1);
  });
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Lakshmi Printers full-stack platform running on http://localhost:${PORT}`);
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
