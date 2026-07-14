const LOCAL_STORAGE_KEY = 'chamon_lola_conversations_v1';

function makeId(prefix = 'LP') {
  const date = new Date().toISOString().slice(2, 10).replaceAll('-', '');
  const random = crypto.randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase();
  return `${prefix}-${date}-${random}`;
}

function normalizePhone(value = '') {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55')) return digits;
  return `55${digits}`;
}

function readLocalConversations() {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalConversation(payload) {
  try {
    const current = readLocalConversations();
    window.localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify([payload, ...current].slice(0, 30)),
    );
  } catch {
    // O handoff continua mesmo em navegação privada ou com storage bloqueado.
  }
}

export function buildLeadPayload({ lead, messages, attribution, sessionId }) {
  const createdAt = new Date().toISOString();
  const phone = normalizePhone(lead.phone);
  const leadId = sessionId || makeId();

  return {
    schema_version: 'site-lola-lead-v1',
    idempotency_key: leadId,
    lead_id: leadId,
    contact_key: phone ? `phone:${phone}` : `site:${leadId}`,
    phone_e164: phone ? `+${phone}` : '',
    name_manual: lead.name?.trim() || '',
    email: lead.email?.trim().toLowerCase() || '',
    source_category: 'site_lola',
    source_confidence: 1,
    source_evidence: 'chat_lola_emagrecer_chamon_cloud',
    campaign_label: attribution?.last_touch?.utm_campaign || '',
    main_goal: lead.mainGoal || 'emagrecimento',
    nivel_2: lead.levelTwo || '',
    lifecycle_stage: 'qualificando',
    pipeline_stage: 'atendimento',
    conversion_status: 'nao_convertido',
    priority: lead.priority || 'normal',
    consent_contact: Boolean(lead.consent),
    consent_at: lead.consent ? createdAt : '',
    created_at: createdAt,
    updated_at: createdAt,
    attribution,
    conversation: {
      channel: 'website',
      session_id: leadId,
      messages: messages.map(({ role, text, at }) => ({ role, text, at })),
    },
  };
}

export async function persistLead(payload) {
  const endpoint = import.meta.env.VITE_CRM_LEAD_ENDPOINT;

  if (!endpoint) {
    saveLocalConversation({ ...payload, delivery_status: 'local_demo' });
    return { leadId: payload.lead_id, mode: 'local_demo' };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    saveLocalConversation({ ...payload, delivery_status: 'remote_error' });
    throw new Error(`CRM respondeu com status ${response.status}`);
  }

  const result = await response.json().catch(() => ({}));
  return { leadId: result.lead_id || payload.lead_id, mode: 'remote' };
}

export function getLocalAuditConversations() {
  return readLocalConversations();
}

export function makeSessionId() {
  return makeId();
}

