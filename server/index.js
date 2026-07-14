import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import Fastify from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { createHandoffAdapter } from './lib/handoffAdapter.js';
import { createModelClient } from './lib/modelClient.js';
import { EphemeralSessionStore } from './lib/sessionStore.js';
import { registerLolaChatRoute } from './routes/lolaChat.js';
import { registerLolaHandoffRoute } from './routes/lolaHandoff.js';
import { registerPreviewAuditRoute } from './routes/previewAudit.js';

const here = dirname(fileURLToPath(import.meta.url));

export function readConfig(env = process.env) {
  const previewMode = (env.LOLA_ENV || 'preview') === 'preview';
  const provider = env.LOLA_MODEL_PROVIDER || 'gemini';
  return {
    env: env.LOLA_ENV || 'preview',
    previewMode,
    allowRealPii: env.LOLA_ALLOW_REAL_PII === 'true',
    provider,
    baseUrl: env.LOLA_MODEL_BASE_URL,
    modelName: env.LOLA_MODEL_NAME || 'gemini-2.5-flash',
    apiKey: env.LOLA_MODEL_API_KEY,
    sessionSecret: env.LOLA_SESSION_SECRET || '',
    auditToken: env.LOLA_PREVIEW_AUDIT_TOKEN || '',
    adapterMode: env.LOLA_HANDOFF_ADAPTER || 'sandbox',
    port: Number(env.PORT || 3000),
    host: env.HOST || '0.0.0.0',
  };
}

export async function buildApp(options = {}) {
  const config = { ...readConfig(options.env), ...options.config };
  if (config.sessionSecret.length < 32) {
    throw new Error('LOLA_SESSION_SECRET must have at least 32 characters');
  }
  if (config.previewMode && config.auditToken.length < 16) {
    throw new Error('LOLA_PREVIEW_AUDIT_TOKEN must have at least 16 characters');
  }
  const app = Fastify({
    logger: false,
    bodyLimit: 16 * 1024,
    trustProxy: true,
  });
  const store = options.store || new EphemeralSessionStore();
  const model = options.model || createModelClient(config);
  const adapter = options.adapter || createHandoffAdapter({ mode: config.adapterMode });

  await app.register(fastifyCookie, { secret: config.sessionSecret, hook: 'onRequest' });
  await app.register(fastifyRateLimit, {
    global: false,
    // Sprint A fica atrás do proxy do EasyPanel. O endereço do socket é o bucket
    // não falsificável deste preview; cookies e X-Forwarded-For não o alteram.
    // A ativação pública futura terá limiter distribuído no edge/conector.
    keyGenerator: (request) => request.raw.socket.remoteAddress || request.ip,
  });

  app.addHook('onRequest', async (request, reply) => {
    reply.headers({
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com; frame-src https://www.googletagmanager.com; base-uri 'self'; form-action 'self'",
    });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const origin = request.headers.origin;
      const expected = `${request.protocol}://${request.headers.host}`;
      if (origin && origin !== expected) return reply.code(403).send({ error: 'same_origin_required' });
    }
  });

  function ensureSession(request, reply) {
    const signed = request.cookies.lola_session;
    let sessionId = '';
    if (signed) {
      const result = request.unsignCookie(signed);
      if (result.valid) sessionId = result.value;
    }
    let session = sessionId ? store.get(sessionId) : null;
    if (!session) {
      session = store.create();
      reply.setCookie('lola_session', session.id, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: request.protocol === 'https',
        signed: true,
        maxAge: Math.floor(store.ttlMs / 1000),
      });
    }
    return session;
  }

  app.get('/healthz', async (_request, reply) => {
    reply.header('cache-control', 'no-store');
    return { status: 'ok' };
  });
  app.get('/api/lola/config', async () => ({
    preview_mode: config.previewMode,
    allow_real_pii: config.allowRealPii,
  }));

  registerLolaChatRoute(app, {
    store, model, ensureSession, previewMode: config.previewMode, allowRealPii: config.allowRealPii,
  });
  registerLolaHandoffRoute(app, {
    store, adapter, ensureSession, previewMode: config.previewMode, allowRealPii: config.allowRealPii,
  });
  registerPreviewAuditRoute(app, { store, auditToken: config.auditToken, previewMode: config.previewMode });

  if (options.serveStatic !== false) {
    await app.register(fastifyStatic, {
      root: join(here, '..', 'dist'),
      wildcard: false,
      setHeaders(reply, filePath) {
        const normalizedPath = filePath.replaceAll('\\', '/');
        if (!normalizedPath.includes('/hawthorne/')) return;
        reply.header(
          'cache-control',
          normalizedPath.endsWith('/asset-manifest.json')
            ? 'no-cache'
            : 'public, max-age=3600, stale-while-revalidate=86400',
        );
      },
    });
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.url.startsWith('/api/')) return reply.sendFile('index.html');
      return reply.code(404).send({ error: 'not_found' });
    });
  }

  app.addHook('onClose', async () => store.destroy());
  app.decorate('lolaStore', store);
  return app;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const config = readConfig();
  const app = await buildApp({ config });
  try {
    await app.listen({ port: config.port, host: config.host });
  } catch (error) {
    process.stderr.write(`Server failed to start: ${error.message}\n`);
    process.exit(1);
  }
}
