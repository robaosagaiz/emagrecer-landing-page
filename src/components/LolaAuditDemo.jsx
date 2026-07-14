import { useMemo, useState } from 'react';
import { ChevronLeft, MessageSquareText, X } from 'lucide-react';
import { getLocalAuditConversations } from '../lib/crm';

export default function LolaAuditDemo({ onClose }) {
  const conversations = useMemo(() => getLocalAuditConversations(), []);
  const [selected, setSelected] = useState(conversations[0] || null);

  return (
    <div className="audit-demo" role="dialog" aria-modal="true" aria-labelledby="audit-title">
      <header className="audit-demo__header">
        <div>
          <span className="eyebrow">Demonstração local</span>
          <h2 id="audit-title">Conversas da Lola</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Fechar auditoria">
          <X size={20} />
        </button>
      </header>

      <div className="audit-demo__body">
        <aside className="audit-demo__list" aria-label="Lista de conversas">
          {conversations.length === 0 ? (
            <div className="audit-demo__empty">
              <MessageSquareText size={28} />
              <p>Conclua um atendimento local para ele aparecer aqui.</p>
            </div>
          ) : conversations.map((conversation) => (
            <button
              key={conversation.lead_id}
              className={selected?.lead_id === conversation.lead_id ? 'is-active' : ''}
              onClick={() => setSelected(conversation)}
            >
              <strong>{conversation.name_manual || 'Lead sem nome'}</strong>
              <span>{conversation.lead_id}</span>
              <small>{conversation.main_goal || 'emagrecimento'}</small>
            </button>
          ))}
        </aside>

        <main className="audit-demo__conversation">
          {!selected ? (
            <div className="audit-demo__empty"><ChevronLeft size={24} /><p>Selecione uma conversa.</p></div>
          ) : (
            <>
              <div className="audit-demo__summary">
                <div><span>Atendimento</span><strong>{selected.lead_id}</strong></div>
                <div><span>Etapa</span><strong>{selected.pipeline_stage}</strong></div>
                <div><span>Origem</span><strong>{selected.source_category}</strong></div>
              </div>
              <div className="audit-demo__messages">
                {selected.conversation?.messages?.map((message, index) => (
                  <p key={`${message.at}-${index}`} className={message.role === 'assistant' ? 'is-lola' : 'is-lead'}>
                    <span>{message.role === 'assistant' ? 'Lola' : 'Lead'}</span>
                    {message.text}
                  </p>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

