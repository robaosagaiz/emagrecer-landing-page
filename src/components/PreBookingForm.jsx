import { useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { createPreBooking, isValidBirthDate, isValidCpf, makeIdempotencyKey } from '../lib/crm';

const INITIAL = {
  fullName: '', whatsapp: '', cpf: '', email: '', birthDate: '', consent: false,
  fictitiousDataConfirmed: false,
};

export default function PreBookingForm({ previewMode, allowRealPii, onComplete }) {
  const [data, setData] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [pending, setPending] = useState(false);
  const idempotencyKey = useRef(makeIdempotencyKey());

  function update(field, value) {
    setData((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  }

  function validate() {
    const next = {};
    if (data.fullName.trim().split(/\s+/).length < 2) next.full_name = 'Informe nome e sobrenome.';
    if (!/^\+?[\d()\s-]{10,24}$/.test(data.whatsapp)) next.whatsapp = 'Informe um WhatsApp válido.';
    if (!isValidCpf(data.cpf)) next.cpf = 'CPF inválido.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) next.email = 'E-mail inválido.';
    if (!isValidBirthDate(data.birthDate)) next.birth_date = 'Data de nascimento inválida.';
    if (!data.consent) next.consent = 'O consentimento é obrigatório.';
    if (previewMode && !allowRealPii && !data.fictitiousDataConfirmed) {
      next.fictitious_data_confirmed = 'Confirme que está usando dados fictícios.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (pending || !validate()) return;
    setPending(true);
    try {
      const response = await createPreBooking(data, idempotencyKey.current);
      onComplete(response);
    } catch (error) {
      const serverErrors = Object.fromEntries((error.fields || []).map((item) => [item.field, item.message]));
      setErrors(Object.keys(serverErrors).length ? serverErrors : { form: error.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="chat-lead-form" onSubmit={submit} noValidate>
      <div className="chat-lead-form__heading">
        <span><Check size={16} /></span>
        <div><strong>Solicitar pré-agendamento</strong><small>A equipe ainda consultará a disponibilidade.</small></div>
      </div>
      <label>Nome completo
        <input aria-label="Nome completo" autoComplete="name" value={data.fullName} onChange={(event) => update('fullName', event.target.value)} required />
        {errors.full_name && <small className="field-error">{errors.full_name}</small>}
      </label>
      <label>WhatsApp
        <input aria-label="WhatsApp" autoComplete="tel" inputMode="tel" placeholder="(27) 99999-9999" value={data.whatsapp} onChange={(event) => update('whatsapp', event.target.value)} required />
        {errors.whatsapp && <small className="field-error">{errors.whatsapp}</small>}
      </label>
      <label>CPF
        <input aria-label="CPF" autoComplete="off" inputMode="numeric" value={data.cpf} onChange={(event) => update('cpf', event.target.value)} required />
        {errors.cpf && <small className="field-error">{errors.cpf}</small>}
      </label>
      <label>E-mail
        <input aria-label="E-mail" type="email" autoComplete="email" value={data.email} onChange={(event) => update('email', event.target.value)} required />
        {errors.email && <small className="field-error">{errors.email}</small>}
      </label>
      <label>Data de nascimento
        <input aria-label="Data de nascimento" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={data.birthDate} onChange={(event) => update('birthDate', event.target.value)} required />
        {errors.birth_date && <small className="field-error">{errors.birth_date}</small>}
      </label>
      <label className="chat-consent-check">
        <input type="checkbox" checked={data.consent} onChange={(event) => update('consent', event.target.checked)} />
        <span>Autorizo o cadastro destes dados, o contato da equipe Chamon e a consulta de disponibilidade para concluir o agendamento.</span>
      </label>
      {errors.consent && <small className="field-error">{errors.consent}</small>}
      {previewMode && !allowRealPii && (
        <label className="chat-consent-check chat-demo-confirm">
          <input type="checkbox" checked={data.fictitiousDataConfirmed} onChange={(event) => update('fictitiousDataConfirmed', event.target.checked)} />
          <span>Confirmo que estou usando somente dados fictícios nesta demonstração.</span>
        </label>
      )}
      {errors.fictitious_data_confirmed && <small className="field-error">{errors.fictitious_data_confirmed}</small>}
      {errors.form && <p className="chat-form-note">{errors.form}</p>}
      <button className="button button--primary button--full" disabled={pending}>
        {pending ? 'Enviando…' : 'Enviar dados para a equipe'}
      </button>
    </form>
  );
}
