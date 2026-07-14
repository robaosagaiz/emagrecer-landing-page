import { useEffect, useRef, useState } from 'react';
import {
  Bot, ExternalLink, Loader2, MessageCircle, Send, ShieldAlert, UserRound, X,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { sendLolaMessage, startLolaChat } from '../lib/lolaApi';
import PreBookingForm from './PreBookingForm';

const WHATSAPP_NUMBER = '5527999684359';

function newMessage(role, text) {
  return { id: crypto.randomUUID(), role, text };
}

export default function LolaChat({ isOpen, onOpenChange, onDirectWhatsapp }) {
  const [messages, setMessages] = useState([]);
  const [stage, setStage] = useState('contato');
  const [text, setText] = useState('');
  const [pending, setPending] = useState(true);
  const [started, setStarted] = useState(false);
  const [readyForPrebooking, setReadyForPrebooking] = useState(false);
  const [quickReplies, setQuickReplies] = useState([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [allowRealPii, setAllowRealPii] = useState(false);
  const [handoff, setHandoff] = useState(null);
  const [statusNote, setStatusNote] = useState('');
  const transcriptRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    if (!isOpen || started) return undefined;
    let active = true;
    trackEvent('chat_open', { placement: 'lola_launcher' });
    startLolaChat()
      .then((result) => {
        if (!active) return;
        setMessages(result.messages.map((item) => newMessage('assistant', item)));
        setStage(result.stage);
        setPreviewMode(Boolean(result.preview_mode));
        setAllowRealPii(Boolean(result.allow_real_pii));
        setStarted(true);
        trackEvent('chat_started', { stage: result.stage });
      })
      .catch(() => {
        if (!active) return;
        setMessages([
          newMessage('assistant', 'Oi, eu sou a Lola, concierge digital da Chamon.'),
          newMessage('assistant', 'Meu atendimento inteligente está indisponível agora, mas você ainda pode falar diretamente com a equipe no WhatsApp.'),
        ]);
        setStatusNote('A API da Lola não respondeu. O WhatsApp direto continua funcionando.');
        setStarted(true);
      })
      .finally(() => active && setPending(false));
    return () => { active = false; };
  }, [isOpen, started]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.setTimeout(() => textRef.current?.focus(), 100);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, readyForPrebooking, handoff]);

  async function send(content) {
    const normalized = content.trim().slice(0, 700);
    if (!normalized || pending || handoff) return;
    setText('');
    setQuickReplies([]);
    setStatusNote('');
    setMessages((current) => [...current, newMessage('user', normalized)]);
    setPending(true);
    try {
      const result = await sendLolaMessage(normalized);
      setMessages((current) => [...current, newMessage('assistant', result.reply)]);
      setStage(result.stage);
      setQuickReplies(result.quick_replies || []);
      setReadyForPrebooking(Boolean(result.ready_for_prebooking));
      setPreviewMode(Boolean(result.preview_mode));
      setAllowRealPii(Boolean(result.allow_real_pii));
      if (result.input_redacted) setStatusNote('Dados cadastrais digitados no chat foram removidos antes do processamento. Use somente o formulário seguro.');
      if (result.clinical_safety_checkpoint) trackEvent('clinical_safety_checkpoint', { source: 'site_lola' });
      if (result.stage === 'atendimento') trackEvent('consultation_explained', { product: 'consulta_integrada_chamon' });
      if (result.stage === 'preco') trackEvent('price_viewed', { product: 'consulta_integrada_chamon', value: 500, currency: 'BRL' });
    } catch {
      setMessages((current) => [...current, newMessage('assistant', 'Não consegui continuar o atendimento inteligente agora. Você pode falar direto no WhatsApp ou tentar novamente em instantes.')]);
      setStatusNote('Falha temporária da API. Nenhum dado foi salvo no navegador.');
    } finally {
      setPending(false);
    }
  }

  function submitMessage(event) {
    event.preventDefault();
    send(text);
  }

  function completePrebooking(result) {
    setHandoff(result);
    setReadyForPrebooking(false);
    trackEvent('prebooking_completed', { source: 'site_lola', result: 'received' });
  }

  function openHandoffWhatsapp() {
    if (!handoff?.code) return;
    const message = encodeURIComponent(`Olá! Código: ${handoff.code}`);
    trackEvent('handoff_whatsapp', { source: 'site_lola' });
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <>
      {!isOpen && (
        <button className="lola-launcher" onClick={() => onOpenChange(true)} aria-label="Conversar com a Lola">
          <span className="lola-launcher__status" aria-hidden="true" />
          <span className="lola-launcher__icon"><MessageCircle size={22} /></span>
          <span><strong>Converse com a Lola</strong><small>Entenda antes de falar</small></span>
        </button>
      )}

      {isOpen && (
        <div className="chat-shell" role="dialog" aria-modal="true" aria-labelledby="lola-chat-title">
          <header className="chat-header">
            <div className="chat-avatar" aria-hidden="true"><Bot size={21} /></div>
            <div><strong id="lola-chat-title">Lola</strong><span><i /> Concierge digital da Chamon</span></div>
            <button className="icon-button icon-button--light" onClick={() => onOpenChange(false)} aria-label="Fechar conversa"><X size={20} /></button>
          </header>

          <div className="chat-transcript" ref={transcriptRef} aria-live="polite" aria-label="Conversa com a Lola">
            <div className="chat-notice"><ShieldAlert size={15} /> Não envie dados cadastrais pelo chat. Em emergência, procure o serviço de urgência.</div>
            {messages.map((message) => (
              <div key={message.id} className={`chat-message chat-message--${message.role}`}>
                <span className="chat-message__avatar" aria-hidden="true">{message.role === 'assistant' ? <Bot size={14} /> : <UserRound size={14} />}</span>
                <p>{message.text}</p>
              </div>
            ))}
            {pending && <div className="chat-loading"><Loader2 size={17} /> Lola está respondendo…</div>}
            {statusNote && <p className="chat-form-note" role="status">{statusNote}</p>}
            {quickReplies.length > 0 && !pending && (
              <div className="chat-quick-replies" aria-label="Respostas rápidas">
                {quickReplies.map((reply) => <button key={reply} onClick={() => send(reply)}>{reply}</button>)}
              </div>
            )}
            {readyForPrebooking && !handoff && (
              <PreBookingForm previewMode={previewMode} allowRealPii={allowRealPii} onComplete={completePrebooking} />
            )}
            {handoff && (
              <div className="chat-complete">
                <strong>Pré-agendamento {handoff.code}</strong>
                <p>Dados recebidos. A equipe vai consultar a disponibilidade e concluir o agendamento com você.</p>
                <button className="button button--whatsapp button--full" onClick={openHandoffWhatsapp}>Continuar no WhatsApp <ExternalLink size={17} /></button>
              </div>
            )}
          </div>

          {!handoff && started && (
            <form className="chat-composer" onSubmit={submitMessage}>
              <label htmlFor="lola-message" className="sr-only">Sua mensagem</label>
              <textarea
                id="lola-message" ref={textRef} rows="1" value={text} disabled={pending}
                onChange={(event) => setText(event.target.value.slice(0, 700))}
                onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) submitMessage(event); }}
                placeholder={stage === 'conexao' ? 'Conte o que gostaria que mudasse…' : 'Escreva sua mensagem…'}
              />
              <button aria-label="Enviar mensagem" disabled={!text.trim() || pending}><Send size={18} /></button>
            </form>
          )}

          <button className="chat-human-link" onClick={() => onDirectWhatsapp('chat_human_link')}>Falar direto no WhatsApp</button>
        </div>
      )}
    </>
  );
}
