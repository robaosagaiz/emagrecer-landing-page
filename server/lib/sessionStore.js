import crypto from 'node:crypto';

function nowIso() {
  return new Date().toISOString();
}

export class EphemeralSessionStore {
  constructor({ ttlMs = 30 * 60 * 1000 } = {}) {
    this.ttlMs = ttlMs;
    this.sessions = new Map();
    this.handoffs = new Map();
    this.idempotency = new Map();
    this.auditEvents = [];
  }

  cleanup() {
    const threshold = Date.now() - this.ttlMs;
    for (const [id, session] of this.sessions) {
      if (session.lastSeen < threshold) this.sessions.delete(id);
    }
    for (const [code, handoff] of this.handoffs) {
      if (handoff.createdAtMs < threshold) this.handoffs.delete(code);
    }
    for (const [key, item] of this.idempotency) {
      if (item.createdAtMs < threshold) this.idempotency.delete(key);
    }
    this.auditEvents = this.auditEvents.filter((event) => (
      Date.parse(event.created_at) >= threshold
    ));
  }

  create() {
    this.cleanup();
    const id = crypto.randomUUID();
    const session = {
      id,
      stage: 'contato',
      history: [],
      facts: {
        levelTwoCaptured: false,
        valueSpecific: false,
        consultationExplained: false,
        microYes: false,
      },
      started: false,
      lastSeen: Date.now(),
      createdAt: nowIso(),
    };
    this.sessions.set(id, session);
    return session;
  }

  get(id) {
    this.cleanup();
    const session = this.sessions.get(id);
    if (session) session.lastSeen = Date.now();
    return session || null;
  }

  addMessage(session, role, text) {
    session.history.push({ role, text, at: nowIso() });
    session.history = session.history.slice(-12);
    session.lastSeen = Date.now();
  }

  getIdempotent(sessionId, key) {
    const item = this.idempotency.get(`${sessionId}:${key}`);
    return item?.code || null;
  }

  saveHandoff({ session, key, code, record, auditEvent }) {
    const createdAtMs = Date.now();
    this.handoffs.set(code, { ...record, createdAtMs });
    this.idempotency.set(`${session.id}:${key}`, { code, createdAtMs });
    this.auditEvents.unshift(auditEvent);
    this.auditEvents = this.auditEvents.slice(0, 100);
  }

  listAudit() {
    this.cleanup();
    return [...this.auditEvents];
  }

  destroy() {
    this.sessions.clear();
    this.handoffs.clear();
    this.idempotency.clear();
    this.auditEvents = [];
  }
}
