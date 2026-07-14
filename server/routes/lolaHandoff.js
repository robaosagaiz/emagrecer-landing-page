import crypto from 'node:crypto';
import { sanitizedAuditEvent } from '../lib/redaction.js';
import { handoffSchema, validationError } from '../lib/validation.js';

function makeCode() {
  const date = new Date().toISOString().slice(2, 10).replaceAll('-', '');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LP-${date}-${random}`;
}

export function registerLolaHandoffRoute(app, {
  store, adapter, ensureSession, previewMode, allowRealPii,
}) {
  app.post('/api/lola/handoff', {
    config: { rateLimit: { max: 8, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const session = ensureSession(request, reply);
    const parsed = handoffSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(422).send({ error: 'invalid_prebooking', fields: validationError(parsed.error) });
    if (previewMode && !allowRealPii && !parsed.data.fictitious_data_confirmed) {
      return reply.code(422).send({
        error: 'preview_requires_fictitious_data',
        fields: [{ field: 'fictitious_data_confirmed', message: 'No preview, confirme que está usando dados fictícios.' }],
      });
    }

    const existingCode = store.getIdempotent(session.id, parsed.data.idempotency_key);
    if (existingCode) {
      return {
        code: existingCode,
        idempotent_replay: true,
        message: 'Dados recebidos. A equipe vai consultar a disponibilidade e concluir o agendamento com você.',
      };
    }
    if (!['preco', 'pre_agendamento', 'urgencia'].includes(session.stage)) {
      return reply.code(409).send({ error: 'prebooking_not_ready' });
    }

    const code = makeCode();
    const createdAt = new Date().toISOString();
    const record = {
      schema_version: 'site-lola-handoff-v2',
      prebooking_id: code,
      idempotency_key: parsed.data.idempotency_key,
      pipeline_stage: 'pre_agendamento',
      lifecycle_stage: 'qualificando',
      conversion_status: 'nao_convertido',
      registration_data_status: 'complete',
      event_type: 'site_prebooking_completed',
      full_name: parsed.data.full_name,
      phone_e164: parsed.data.whatsapp,
      cpf: parsed.data.cpf.replace(/\D/g, ''),
      email: parsed.data.email,
      birth_date: parsed.data.birth_date,
      consent_contact: true,
      consent_at: createdAt,
      created_at: createdAt,
      expires_at: new Date(Date.now() + store.ttlMs).toISOString(),
    };
    const auditEvent = sanitizedAuditEvent({
      code,
      stage: 'pre_agendamento',
      status: 'complete',
      createdAt,
    });
    // Reserva a chave antes do primeiro await: dois POSTs simultâneos da mesma
    // sessão nunca conseguem gerar códigos LP diferentes.
    store.saveHandoff({
      session,
      key: parsed.data.idempotency_key,
      code,
      record,
      auditEvent,
    });
    await adapter.notify(auditEvent);
    session.stage = 'handoff';

    return reply.code(201).send({
      code,
      idempotent_replay: false,
      message: 'Dados recebidos. A equipe vai consultar a disponibilidade e concluir o agendamento com você.',
    });
  });
}
