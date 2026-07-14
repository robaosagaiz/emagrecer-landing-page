import { z } from 'zod';

function onlyDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

export function isValidCpf(value) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (length) => {
    let sum = 0;
    for (let index = 0; index < length; index += 1) {
      sum += Number(cpf[index]) * (length + 1 - index);
    }
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function normalizePhoneE164(value) {
  let digits = onlyDigits(value);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!digits.startsWith('55') && (digits.length === 10 || digits.length === 11)) digits = `55${digits}`;
  if (!/^55\d{10,11}$/.test(digits)) return null;
  return `+${digits}`;
}

export function isValidBirthDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  const today = new Date();
  const oldest = new Date();
  oldest.setUTCFullYear(oldest.getUTCFullYear() - 120);
  return date <= today && date >= oldest;
}

const fullNameSchema = z.string().trim().min(5).max(120).refine(
  (value) => value.split(/\s+/).filter(Boolean).length >= 2,
  'Informe nome e sobrenome.',
);

export const handoffSchema = z.object({
  idempotency_key: z.string().uuid(),
  full_name: fullNameSchema,
  whatsapp: z.string().min(10).max(24).transform((value, context) => {
    const normalized = normalizePhoneE164(value);
    if (!normalized) context.addIssue({ code: 'custom', message: 'WhatsApp inválido.' });
    return normalized;
  }),
  cpf: z.string().min(11).max(18).refine(isValidCpf, 'CPF inválido.'),
  email: z.string().trim().email('E-mail inválido.').max(160).transform((value) => value.toLowerCase()),
  birth_date: z.string().refine(isValidBirthDate, 'Data de nascimento inválida.'),
  consent: z.literal(true, { error: 'O consentimento é obrigatório.' }),
  fictitious_data_confirmed: z.boolean().optional().default(false),
}).strict();

export const chatSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start') }).strict(),
  z.object({ action: z.literal('message'), message: z.string().trim().min(1).max(700) }).strict(),
]);

export function validationError(error) {
  return error.issues?.map((issue) => ({
    field: String(issue.path[0] || 'form'),
    message: issue.message,
  })) || [{ field: 'form', message: 'Dados inválidos.' }];
}
