import crypto from 'node:crypto';

function safeEqual(left = '', right = '') {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function authorized(header, token) {
  if (!header?.startsWith('Basic ') || !token) return false;
  try {
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const separator = decoded.indexOf(':');
    const user = decoded.slice(0, separator);
    const password = decoded.slice(separator + 1);
    return safeEqual(user, 'preview') && safeEqual(password, token);
  } catch {
    return false;
  }
}

export function registerPreviewAuditRoute(app, { store, auditToken, previewMode }) {
  app.get('/api/lola/preview-audit', async (request, reply) => {
    if (!previewMode) return reply.code(404).send({ error: 'not_found' });
    if (!authorized(request.headers.authorization, auditToken)) {
      reply.header('WWW-Authenticate', 'Basic realm="Lola Preview Audit", charset="UTF-8"');
      return reply.code(401).send({ error: 'authentication_required' });
    }
    reply.header('cache-control', 'no-store');
    return { events: store.listAudit() };
  });
}
