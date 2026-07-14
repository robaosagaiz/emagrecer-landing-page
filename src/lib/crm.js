import { submitLolaHandoff } from './lolaApi';

function onlyDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

export function isValidCpf(value) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (length) => {
    let sum = 0;
    for (let index = 0; index < length; index += 1) sum += Number(cpf[index]) * (length + 1 - index);
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function isValidBirthDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date <= new Date();
}

export function makeIdempotencyKey() {
  return crypto.randomUUID();
}

export async function createPreBooking(data, idempotencyKey) {
  return submitLolaHandoff({
    idempotency_key: idempotencyKey,
    full_name: data.fullName.trim(),
    whatsapp: data.whatsapp.trim(),
    cpf: data.cpf.trim(),
    email: data.email.trim(),
    birth_date: data.birthDate,
    consent: data.consent,
    fictitious_data_confirmed: data.fictitiousDataConfirmed,
  });
}
