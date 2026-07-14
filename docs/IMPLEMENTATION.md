# Implementação — redesign premium + Lola

## Escopo desta branch

- Nova landing responsiva para a `Consulta Integrada Chamon`.
- Identidade Chamon como sistema principal; vinho/coral e assinatura visual da Clara como acentos.
- Fotos reais da equipe armazenadas localmente para reduzir dependência externa.
- Copy com Consulta Integrada como produto de entrada e acompanhamento apenas após indicação.
- Lola funcional no frontend: conexão, nível 2, valor específico, explicação da consulta, micro-sim, preço, cadastro consentido e handoff seguro para WhatsApp.
- Captura first/last-touch de UTM, GCLID, GBRAID, WBRAID e FBCLID.
- Consent Mode v2 e eventos de funil sem PII.
- Auditoria local de demonstração em `/?auditoria=1` durante `npm run dev`.

## O que não é ativado nesta branch

A branch não altera produção, n8n, CRM Black, Google Sheets, Google Ads, Meta Ads ou EasyPanel. A gravação remota só acontece quando `VITE_CRM_LEAD_ENDPOINT` recebe um endpoint próprio do site. Sem a variável, o navegador guarda até 30 conversas localmente para validar UX e auditoria.

O endpoint não deve ser o webhook atual da Evolution. Ele precisa ser uma fachada nova com validação, CORS restrito, rate limit e idempotência.

## Contrato do CRM

Payload: `site-lola-lead-v1`.

Mapeamento mínimo para `Leads`:

- `lead_id` e `idempotency_key`: código `LP-...`.
- `contact_key`: `phone:<digits>` após captura consentida.
- `phone_e164`, `name_manual`, `source_category=site_lola`.
- `source_evidence=chat_lola_emagrecer_chamon_cloud`.
- `campaign_label`, `main_goal`, `lifecycle_stage=qualificando`.
- `pipeline_stage=atendimento`, `conversion_status=nao_convertido`.
- `priority` e timestamps.

Mapeamento mínimo para `Interactions`:

- Uma interação por mensagem, com `direction=inbound|assistant_outbound`.
- `contact_key`, `lead_id`, `timestamp`, `message_type=text`.
- Histórico bruto preservado no backend protegido; nunca enviado a Ads.

O webhook deve responder `2xx` com `{ "lead_id": "LP-..." }`. Deduplicar por `idempotency_key`.

## Tracking preservado

- Google Tag Manager: `GTM-NVGHB8ZQ`.
- Google Analytics 4: `G-YWRKDJGBGX`.
- Google Ads: `AW-17473187329`.
- Outras tags existentes no GTM continuam pertencendo ao mesmo contêiner; não foi adicionado Pixel Meta hardcoded para evitar disparo duplicado.

Eventos enviados ao `dataLayer`:

- `landing_ready`
- `cta_click`
- `chat_open`
- `chat_started`
- `lead_context_captured`
- `consultation_explained`
- `price_viewed`
- `lead_qualified`
- `handoff_whatsapp`
- `faq_open`
- `consent_update`
- `clinical_safety_checkpoint`

Nome, telefone, e-mail, transcrição e contexto clínico são bloqueados no helper de analytics.

## Critérios de aceite

1. Build Vite conclui sem erro.
2. Os três IDs de tracking existem no HTML de origem e no `dist/index.html`.
3. O fallback `noscript` do GTM continua presente.
4. UTM e click IDs são preservados como first/last touch.
5. CTA principal abre a Lola; WhatsApp aparece como handoff, não como primeira etapa.
6. Preço só aparece depois de contexto, explicação e micro-sim.
7. Handoff leva apenas código do atendimento no link.
8. Conteúdo de saúde e PII não entram no `dataLayer`.
9. Chat oferece humano a qualquer momento e checkpoint de segurança.
10. Layout funciona em 390 px, 768 px e desktop sem overflow horizontal.

## Pendências para produção

- Criar o webhook dedicado e o painel central autenticado de auditoria.
- Conectar agenda real para oferecer duas opções sem inventar disponibilidade.
- Revisar o texto regulatório final e confirmar o cadastro da pós-graduação no CRM-ES.
- Importar histórias reais da pasta `Resultados` somente quando houver acesso aos arquivos e montagem educativa compatível com a Resolução CFM 2.336/2023.
- Configurar no GTM quais eventos viram conversões de GA4, Google Ads e Meta e validar deduplicação no modo Preview.

