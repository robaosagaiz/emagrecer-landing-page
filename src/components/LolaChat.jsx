import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  ExternalLink,
  MessageCircle,
  Send,
  ShieldAlert,
  UserRound,
  X,
} from 'lucide-react';
import { getAttribution } from '../lib/attribution';
import { trackEvent } from '../lib/analytics';
import { buildLeadPayload, makeSessionId, persistLead } from '../lib/crm';

const WHATSAPP_NUMBER = '5527999684359';

const NEEDS = [
  { id: 'health', label: 'Quero emagrecer com mais saúde' },
  { id: 'medication', label: 'Já uso medicação e quero acompanhamento' },
  { id: 'energy', label: 'Peso, cansaço e exames me preocupam' },
  { id: 'understand', label: 'Quero entender como funciona' },
];

const VALUE_MESSAGES = {
  health: 'Faz sentido. Aqui, emagrecimento não é tratado separado de pressão, metabolismo, composição corporal e rotina.',
  medication: 'Entendi. Quando já existe medicação, o valor está em transformar o uso isolado em um processo acompanhado, com segurança, alimentação, exames e preservação de massa magra.',
  energy: 'Esse conjunto merece ser olhado de forma conectada. Peso, disposição, sintomas e risco cardiovascular podem fazer parte da mesma conversa clínica.',
  understand: 'Claro. Antes de falar de valores, eu vou te mostrar o que acontece na consulta e por que ela é diferente de uma consulta rápida.',
  other: 'Entendi. Vou organizar isso para te explicar o próximo passo mais coerente.',
};

const URGENT_PATTERN = /(dor no peito|falta de ar|desmai|palpita.{0,12}(agora|forte)|press[aã]o.{0,12}(muito alta|alta agora)|mal[- ]?estar forte)/i;

function now() {
  return new Date().toISOString();
}

function initialMessages() {
  return [{
    role: 'assistant',
    at: now(),
    text: 'Oi, eu sou a Lola, concierge digital da Chamon. Posso entender o que você busca, explicar a consulta e organizar o próximo passo com a equipe.',
  }, {
    role: 'assistant',
    at: now(),
    text: 'Além do peso em si, o que mais fez você pensar que agora era a hora de cuidar disso?',
  }];
}

export default function LolaChat({ isOpen, onOpenChange }) {
  const [messages, setMessages] = useState(initialMessages);
  const [stage, setStage] = useState('need');
  const [text, setText] = useState('');
  const [lead, setLead] = useState({
    name: '',
    phone: '',
    email: '',
    mainGoal: '',
    levelTwo: '',
    priority: 'normal',
    consent: false,
  });
  const [handoffId, setHandoffId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveNote, setSaveNote] = useState('');
  const transcriptRef = useRef(null);
  const textRef = useRef(null);
  const hasOpened = useRef(false);

  const canType = ['need', 'level_two', 'fit_confirm', 'question'].includes(stage);

  const quickReplies = useMemo(() => {
    if (stage === 'need') return NEEDS;
    if (stage === 'explanation_permission') {
      return [
        { id: 'explain', label: 'Sim, pode me explicar' },
        { id: 'human', label: 'Prefiro falar com uma pessoa' },
      ];
    }
    if (stage === 'fit_confirm') {
      return [
        { id: 'fit', label: 'Sim, faz sentido' },
        { id: 'question', label: 'Ainda tenho uma dúvida' },
      ];
    }
    if (stage === 'urgent') return [{ id: 'human', label: 'Continuar com a equipe' }];
    return [];
  }, [stage]);

  useEffect(() => {
    if (!isOpen) return undefined;
    if (!hasOpened.current) {
      trackEvent('chat_open', { placement: 'lola_launcher' });
      hasOpened.current = true;
    }
    window.setTimeout(() => textRef.current?.focus(), 80);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, stage]);

  function append(role, content) {
    setMessages((current) => [...current, { role, text: content, at: now() }]);
  }

  function appendMany(items) {
    setMessages((current) => [
      ...current,
      ...items.map((item) => ({ role: 'assistant', text: item, at: now() })),
    ]);
  }

  function selectNeed(item) {
    append('user', item.label);
    setLead((current) => ({ ...current, mainGoal: item.id }));
    appendMany([
      VALUE_MESSAGES[item.id],
      'O que você mais gostaria que mudasse na sua vida ou na sua rotina se esse processo desse certo?',
    ]);
    setStage('level_two');
    trackEvent('chat_started', { main_goal: item.id });
  }

  function showConsultation() {
    append('user', 'Sim, pode me explicar');
    appendMany([
      'A Consulta Integrada Chamon dura cerca de 2 horas. Antes do encontro, a equipe envia questionários e orienta os exames necessários para chegar ao dia já conhecendo o seu contexto.',
      'Na consulta, Dr. Robson e Clara conectam história clínica, alimentação, pressão, exames e composição corporal. Você sai com prescrição médica, quando necessária, e plano alimentar estruturado. Acompanhamento contínuo é indicado depois, apenas se fizer sentido para o caso.',
      'Pelo que você me contou, esse formato de consulta faz sentido para o que você está buscando?',
    ]);
    setStage('fit_confirm');
    trackEvent('consultation_explained', { main_goal: lead.mainGoal || 'other' });
  }

  function showPriceAndForm() {
    append('user', 'Sim, faz sentido');
    appendMany([
      'A Consulta Integrada Chamon, com cerca de 2 horas e atendimento médico e nutricional, tem investimento de R$ 500.',
      'Se quiser seguir, deixo tudo organizado para a equipe conferir a próxima disponibilidade e continuar com você no WhatsApp.',
    ]);
    setStage('contact');
    trackEvent('price_viewed', { product: 'consulta_integrada_chamon', value: 500, currency: 'BRL' });
  }

  function answerQuestion(content) {
    const normalized = content.toLowerCase();
    if (normalized.includes('plano') || normalized.includes('convênio') || normalized.includes('convenio')) {
      appendMany([
        'A consulta é particular porque reúne um atendimento médico e nutricional mais longo e completo. Dependendo do seu convênio, pode haver solicitação de reembolso, e os exames necessários podem ser feitos pelo plano.',
        'Com isso esclarecido, esse formato faz sentido para você?',
      ]);
    } else if (normalized.includes('remédio') || normalized.includes('remedio') || normalized.includes('dose') || normalized.includes('caneta')) {
      appendMany([
        'Eu consigo explicar a jornada, mas não posso orientar indicação, dose ou ajuste de medicamento pelo chat. Essa decisão pertence à consulta médica e considera exames, sintomas e segurança.',
        'Faz sentido para você avaliar isso dentro da Consulta Integrada?',
      ]);
    } else if (normalized.includes('online') || normalized.includes('distância') || normalized.includes('distancia')) {
      appendMany([
        'A adequação do atendimento à distância depende da etapa e do caso. A equipe pode confirmar a opção correta sem prometer um formato antes de entender seu contexto.',
        'A proposta da consulta integrada faz sentido para você?',
      ]);
    } else {
      appendMany([
        'Essa é uma dúvida que prefiro não responder de forma genérica e correr o risco de te orientar mal. Posso registrar o contexto e deixar a equipe continuar com você.',
      ]);
      setStage('urgent');
      return;
    }
    setStage('fit_confirm');
  }

  function submitText(event) {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    setText('');
    append('user', content);

    if (URGENT_PATTERN.test(content)) {
      appendMany([
        'Preciso fazer um checkpoint de segurança: se esse sintoma estiver acontecendo agora, ou vier com dor no peito, falta de ar, tontura, desmaio ou mal-estar forte, procure atendimento de urgência. Este chat não substitui avaliação médica.',
        'Se você está bem agora, posso registrar o contexto para a equipe continuar seu atendimento com cuidado.',
      ]);
      setLead((current) => ({ ...current, priority: 'urgente' }));
      setStage('urgent');
      trackEvent('clinical_safety_checkpoint', { source: 'site_lola' });
      return;
    }

    if (stage === 'need') {
      setLead((current) => ({ ...current, mainGoal: 'other' }));
      appendMany([
        VALUE_MESSAGES.other,
        'O que você mais gostaria que mudasse na sua vida ou na sua rotina se esse processo desse certo?',
      ]);
      setStage('level_two');
      trackEvent('chat_started', { main_goal: 'other' });
      return;
    }

    if (stage === 'level_two') {
      setLead((current) => ({ ...current, levelTwo: content }));
      appendMany([
        'Obrigada por me contar. É justamente aí que o cuidado precisa gerar valor: não apenas mudar um número, mas construir uma estratégia que caiba na sua rotina e proteja sua saúde.',
        'Antes de falar em investimento, posso te explicar como funciona a primeira consulta completa?',
      ]);
      setStage('explanation_permission');
      trackEvent('lead_context_captured', { main_goal: lead.mainGoal || 'other' });
      return;
    }

    answerQuestion(content);
  }

  function openWhatsapp(id = handoffId || makeSessionId()) {
    const message = encodeURIComponent(
      `Olá! Conversei com a Lola no site e quero continuar meu atendimento. Código: ${id}.`,
    );
    trackEvent('handoff_whatsapp', { source: 'site_lola', has_lead_id: Boolean(id) });
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, '_blank', 'noopener,noreferrer');
  }

  function handleQuickReply(item) {
    if (NEEDS.some((need) => need.id === item.id)) return selectNeed(item);
    if (item.id === 'explain') return showConsultation();
    if (item.id === 'fit') return showPriceAndForm();
    if (item.id === 'question') {
      append('user', item.label);
      append('assistant', 'Pode me contar. Se for uma dúvida clínica individual, eu encaminho com segurança para a equipe.');
      setStage('question');
      window.setTimeout(() => textRef.current?.focus(), 50);
      return;
    }
    if (item.id === 'human') openWhatsapp();
  }

  async function submitLead(event) {
    event.preventDefault();
    if (!lead.name.trim() || !lead.phone.trim() || !lead.consent) {
      setSaveNote('Preencha nome, WhatsApp e autorização de contato.');
      return;
    }

    setIsSaving(true);
    setSaveNote('');
    const sessionId = makeSessionId();
    const payload = buildLeadPayload({
      lead,
      messages,
      attribution: getAttribution(),
      sessionId,
    });

    let mode = 'local_demo';
    try {
      const result = await persistLead(payload);
      mode = result.mode;
      setHandoffId(result.leadId);
    } catch {
      setHandoffId(sessionId);
      setSaveNote('O registro remoto não respondeu; o código foi preservado para o handoff.');
    } finally {
      setIsSaving(false);
    }

    appendMany([
      `Pronto, ${lead.name.trim().split(' ')[0]}. Seu atendimento é ${sessionId}.`,
      'Agora você pode continuar no WhatsApp. A mensagem leva somente o código do atendimento; o conteúdo da conversa não fica exposto no link.',
    ]);
    setStage('complete');
    trackEvent('lead_qualified', {
      source: 'site_lola',
      product: 'consulta_integrada_chamon',
      crm_delivery: mode,
    });
  }

  return (
    <>
      {!isOpen && (
        <button className="lola-launcher" onClick={() => onOpenChange(true)} aria-label="Conversar com a Lola">
          <span className="lola-launcher__status" aria-hidden="true" />
          <span className="lola-launcher__icon"><MessageCircle size={22} /></span>
          <span><strong>Converse com a Lola</strong><small>Entenda o próximo passo</small></span>
        </button>
      )}

      {isOpen && (
        <div className="chat-shell" role="dialog" aria-modal="true" aria-labelledby="lola-chat-title">
          <header className="chat-header">
            <div className="chat-avatar" aria-hidden="true"><Bot size={21} /></div>
            <div>
              <strong id="lola-chat-title">Lola</strong>
              <span><i /> Concierge digital da Chamon</span>
            </div>
            <button className="icon-button icon-button--light" onClick={() => onOpenChange(false)} aria-label="Fechar conversa">
              <X size={20} />
            </button>
          </header>

          <div className="chat-transcript" ref={transcriptRef} aria-live="polite" aria-label="Conversa com a Lola">
            <div className="chat-notice">
              <ShieldAlert size={15} /> Não é atendimento médico. Em emergência, procure o serviço de urgência.
            </div>
            {messages.map((message, index) => (
              <div key={`${message.at}-${index}`} className={`chat-message chat-message--${message.role}`}>
                <span className="chat-message__avatar" aria-hidden="true">
                  {message.role === 'assistant' ? <Bot size={14} /> : <UserRound size={14} />}
                </span>
                <p>{message.text}</p>
              </div>
            ))}

            {quickReplies.length > 0 && (
              <div className="chat-quick-replies" aria-label="Respostas rápidas">
                {quickReplies.map((item) => (
                  <button key={item.id} onClick={() => handleQuickReply(item)}>
                    {item.label}<ArrowRight size={15} />
                  </button>
                ))}
              </div>
            )}

            {stage === 'contact' && (
              <form className="chat-lead-form" onSubmit={submitLead}>
                <div className="chat-lead-form__heading">
                  <span><Check size={16} /></span>
                  <div><strong>Organizar o handoff</strong><small>Leva menos de 1 minuto.</small></div>
                </div>
                <label>
                  Nome
                  <input
                    value={lead.name}
                    onChange={(event) => setLead((current) => ({ ...current, name: event.target.value }))}
                    autoComplete="name"
                    required
                  />
                </label>
                <label>
                  WhatsApp
                  <input
                    value={lead.phone}
                    onChange={(event) => setLead((current) => ({ ...current, phone: event.target.value }))}
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="(27) 99999-9999"
                    required
                  />
                </label>
                <label>
                  E-mail <span>opcional</span>
                  <input
                    type="email"
                    value={lead.email}
                    onChange={(event) => setLead((current) => ({ ...current, email: event.target.value }))}
                    autoComplete="email"
                  />
                </label>
                <label className="chat-consent-check">
                  <input
                    type="checkbox"
                    checked={lead.consent}
                    onChange={(event) => setLead((current) => ({ ...current, consent: event.target.checked }))}
                  />
                  <span>Autorizo a equipe Chamon a usar estes dados para continuar este atendimento.</span>
                </label>
                {saveNote && <p className="chat-form-note">{saveNote}</p>}
                <button className="button button--primary button--full" disabled={isSaving}>
                  {isSaving ? 'Organizando…' : 'Organizar atendimento'}
                </button>
              </form>
            )}

            {stage === 'complete' && (
              <button className="button button--whatsapp button--full" onClick={() => openWhatsapp(handoffId)}>
                Continuar no WhatsApp <ExternalLink size={17} />
              </button>
            )}
          </div>

          {canType && (
            <form className="chat-composer" onSubmit={submitText}>
              <label htmlFor="lola-message" className="sr-only">Sua mensagem</label>
              <textarea
                id="lola-message"
                ref={textRef}
                rows="1"
                value={text}
                onChange={(event) => setText(event.target.value.slice(0, 700))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) submitText(event);
                }}
                placeholder={stage === 'level_two' ? 'Conte o que você gostaria que mudasse…' : 'Escreva sua mensagem…'}
              />
              <button aria-label="Enviar mensagem" disabled={!text.trim()}><Send size={18} /></button>
            </form>
          )}

          <button className="chat-human-link" onClick={() => openWhatsapp()}>
            Falar com uma pessoa agora
          </button>
        </div>
      )}
    </>
  );
}

