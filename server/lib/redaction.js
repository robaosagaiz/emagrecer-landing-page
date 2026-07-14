const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const PHONE_PATTERN = /(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?9?\d{4}[-\s]?\d{4}/g;
const DATE_PATTERN = /\b(?:\d{2}[/-]\d{2}[/-]\d{4}|\d{4}-\d{2}-\d{2})\b/g;
const EXPLICIT_NAME_PATTERN = /\b(meu nome [ée]|me chamo|sou (?:o|a))\s+[A-ZÀ-Ý][\p{L}'-]+(?:\s+[A-ZÀ-Ý][\p{L}'-]+){1,3}/giu;

export function redactSensitiveText(value = '') {
  const withoutControls = Array.from(String(value), (character) => (
    character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 ? ' ' : character
  )).join('');
  return withoutControls
    .replace(EMAIL_PATTERN, '[email removido]')
    .replace(CPF_PATTERN, '[cpf removido]')
    .replace(PHONE_PATTERN, '[telefone removido]')
    .replace(DATE_PATTERN, '[data removida]')
    .replace(EXPLICIT_NAME_PATTERN, '[nome removido]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700);
}

export function containsSensitivePattern(value = '') {
  const text = String(value);
  return [EMAIL_PATTERN, CPF_PATTERN, PHONE_PATTERN, DATE_PATTERN, EXPLICIT_NAME_PATTERN].some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(text);
  });
}

export function sanitizedAuditEvent({ code, stage, status = 'received', createdAt }) {
  return Object.freeze({
    event: 'site_prebooking_completed',
    code,
    pipeline_stage: stage,
    registration_data_status: status,
    created_at: createdAt,
    adapter: 'sandbox',
  });
}
