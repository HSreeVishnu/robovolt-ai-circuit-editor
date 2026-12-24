import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  runConnectionTest,
  runProviderChat,
  validateCredentialsBody,
  validateMessages,
  type WorkspaceContextPayload,
} from './server/aiProxy.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Strict security headers without blocking AI Studio iframe preview
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Strict JSON payload size limit
  app.use(express.json({ limit: '128kb' }));

  // Minimal health check (never exposes env vars)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mode: 'transient-byok-proxy' });
  });

  // Handle malformed JSON safely without echoing body/secrets
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ ok: false, error: 'Malformed JSON request payload.' });
      return;
    }
    if (err.type === 'entity.too.large') {
      res.status(413).json({ ok: false, error: 'Request payload exceeds the 128KB limit.' });
      return;
    }
    next(err);
  });

  // Transient BYOK connection test endpoint
  app.post('/api/ai/test', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ ok: false, message: 'Request body must be a JSON object.' });
      return;
    }

    const validation = validateCredentialsBody(req.body as Record<string, unknown>);
    if (!validation.ok || !validation.data) {
      res.status(400).json({ ok: false, message: validation.error ?? 'Invalid provider configuration.' });
      return;
    }

    const result = await runConnectionTest(validation.data);
    res.status(result.status).json({
      ok: result.ok,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      message: result.message,
    });
  });

  // Transient BYOK chat completion endpoint
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const credsValidation = validateCredentialsBody(body);
    if (!credsValidation.ok || !credsValidation.data) {
      res.status(400).json({ ok: false, error: credsValidation.error ?? 'Invalid provider configuration.' });
      return;
    }

    const messagesValidation = validateMessages(body.messages);
    if (!messagesValidation.ok || !messagesValidation.data) {
      res.status(400).json({ ok: false, error: messagesValidation.error ?? 'Invalid messages.' });
      return;
    }

    const rawContext = body.context;
    const context: WorkspaceContextPayload | undefined =
      rawContext && typeof rawContext === 'object' ? (rawContext as WorkspaceContextPayload) : undefined;

    const result = await runProviderChat(credsValidation.data, messagesValidation.data, context);
    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        provider: result.provider,
        model: result.model,
        error: result.error ?? 'Provider request failed.',
      });
      return;
    }

    res.json({
      ok: true,
      provider: result.provider,
      model: result.model,
      reply: result.reply,
      disclaimer:
        'AI-generated suggestion. Not compiled, electrically simulated, or verified on physical hardware.',
    });
  });

  // Unknown API route handler
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API route not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    // Only log startup address, never request data or secrets
    console.log(`RoboVolt server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RoboVolt server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
