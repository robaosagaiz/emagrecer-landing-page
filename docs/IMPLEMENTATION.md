# Implementação — preview Lola + Hawthorne Motion

## O que esta branch entrega

Esta branch implementa um preview isolado, reversível e sem integração externa automática:

- WhatsApp direto como ação imediata e `Entender antes com a Lola` como alternativa clara acima da dobra;
- API e frontend no mesmo serviço Node, com `/healthz`, `/api/lola/chat` e `/api/lola/handoff`;
- conversa híbrida: estágio, gates comerciais, urgência, preço e pré-agendamento controlados pelo servidor; a IA classifica o contexto em uma intenção fechada e o servidor exibe somente copy aprovada;
- provider Gemini real exclusivamente server-side e provider stub explícito para testes;
- pré-agendamento com nome completo, WhatsApp, CPF, e-mail, nascimento e consentimento;
- sessão, transcript sanitizado e handoff em memória com TTL de 30 minutos;
- audit sanitizado e protegido por Basic Auth em `/api/lola/preview-audit`;
- fallback humano quando o modelo falha, mantendo o WhatsApp direto independente da API.

O texto regulatório `NÃO ESPECIALISTA` permanece exatamente uma vez, visível no rodapé. A menção no card do Dr. Robson passou a terminar em `Cardiologista. Médico com pós-graduação em Nutrologia.`. Essa distância entre a menção e a ressalva foi executada conforme solicitado e não deve ser tratada como novo parecer jurídico; a suficiência deve ser validada com a assessoria/CRM. Não foram alterados produção, EasyPanel, CRM Black, Evolution, Google Sheets, grupos de WhatsApp, campanhas ou tracking IDs.

## Hawthorne Motion (preview-only)

A seção `#acompanhamento` usa um vídeo editorial de 30 segundos construído a partir da interface real do app Hawthorne no SHA `5709f8fbb79b01f57f91a9351eb3c45320dd52b9`. As quatro capturas são produzidas em worktree descartável pelos componentes reais `TodayView`, `ProgressView`, `MealPlanView`, `LinhaRetaView`, `LinhaRetaGlucoseChart` e `BottomNav`, com fixtures sintéticas identificadas como `demo-patient`/`Paciente demonstrativo` e bloqueio de toda rede externa.

Nenhum dado ou request de paciente/produção participa da captura. O manifesto `public/hawthorne/asset-manifest.json` registra SHA, componentes, viewport, hashes, `synthetic_data_only: true`, `production_network_requests: 0`, codecs e provenance do áudio.

Entregáveis web:

- poster WebP 1280×720;
- WebM 1280×720, VP9/Opus, 30 fps;
- MP4 1280×720, H.264/AAC, 30 fps;
- manifesto de hashes e provenance.

A trilha é uma composição procedural original criada localmente pelo pipeline: pad aditivo, pulso discreto a 92 BPM, data ticks e chimes. Não usa música comercial, samples ou gravação de terceiros.

O player é poster-first e reserva `aspect-ratio: 16 / 9`. As fontes de vídeo só entram no DOM quando a seção está próxima da viewport ou após um gesto de reprodução. Autoplay ocorre apenas mudo e `playsInline`; o som exige gesto. Fora da viewport ou com aba oculta o vídeo pausa. `prefers-reduced-motion` e Save-Data desativam load/autoplay automático, mantendo reprodução manual. Em erro de mídia, poster, resumo, benefícios e CTA continuam utilizáveis.

Comandos offline:

```bash
npm run motion:hawthorne:capture
npm run motion:hawthorne:render
npm run verify:media
```

O rollback é restaurar a antiga seção estática de acompanhamento ou redeployar o commit anterior do preview. O player não altera Lola, handoff, WhatsApp, tracking, Consent Mode ou APIs.

## Arquitetura do preview

```text
Browser
  ├─ WhatsApp direto -> wa.me/5527999684359
  └─ Lola -> API same-origin
       ├─ cookie de sessão assinado, HTTP-only e SameSite=Strict
       ├─ máquina de estados e gates determinísticos
       ├─ Gemini server-side (ou stub somente em testes)
       ├─ enum fechada de intenção e respostas finais controladas pelo servidor
       └─ pré-agendamento -> store efêmero -> audit sandbox sanitizado
```

O Gemini recebe apenas mensagens de conversa sanitizadas e o contexto comercial mínimo. CPF, nascimento, e-mail, telefone e os demais campos do formulário não passam pelo modelo. Mensagens que contenham padrões de e-mail, telefone, CPF ou data são redigidas antes do modelo e da sessão.

O servidor executa com logs Fastify desativados. Nenhuma rota coloca PII em URL. O frontend não grava transcript ou formulário em `localStorage`/`sessionStorage`, e o helper de analytics usa allowlist de eventos e propriedades.

## Estados e regras comerciais

Estados canônicos: `contato`, `conexao`, `qualificacao`, `atendimento`, `preco`, `pre_agendamento`, `handoff`, `urgencia` e `fora_escopo`.

A abertura e a pergunta de nível 2 são determinísticas. O valor de R$ 500 só aparece após:

1. resposta de nível 2;
2. valor específico reconhecido;
3. explicação da Consulta Integrada;
4. micro-sim do visitante.

Horários nunca são gerados. O formulário cria `pre_agendamento`, não `consulta_agendada`. A interface confirma: `Dados recebidos. A equipe vai consultar a disponibilidade e concluir o agendamento com você.`

Texto livre relevante em conexão, qualificação, atendimento e preço passa pelo modelo apenas para classificação contextual. O campo narrativo livre retornado pelo provider nunca é mostrado ao visitante: o servidor aceita uma `response_key` em enum fechada e monta a resposta final a partir de copy aprovada por estágio. Preço precoce, horário, diagnóstico, prescrição, promessa e `Premium` não atravessam essa fronteira. Urgência e prompt injection são interceptados antes do provider.

## Gemini server-side

O provider real usa `generateContent` da API Gemini:

- base padrão: `https://generativelanguage.googleapis.com/v1beta`;
- modelo padrão: `gemini-2.5-flash`;
- resposta exigida: JSON (`responseMimeType=application/json`);
- timeout: 12 segundos;
- uma tentativa por turno, sem retry em loop.

Nenhuma chave entra no bundle Vite. A inicialização padrão exige Gemini; o stub só é ativado com `LOLA_MODEL_PROVIDER=stub`, usado pelos testes e por `npm run preview` local.

Variáveis server-side:

```dotenv
LOLA_ENV=preview
LOLA_MODEL_PROVIDER=gemini
LOLA_MODEL_BASE_URL=https://generativelanguage.googleapis.com/v1beta
LOLA_MODEL_NAME=gemini-2.5-flash
LOLA_MODEL_API_KEY=
LOLA_SESSION_SECRET=
LOLA_PREVIEW_AUDIT_TOKEN=
LOLA_HANDOFF_ADAPTER=sandbox
LOLA_ALLOW_REAL_PII=false
PORT=3000
```

Use segredos fortes apenas no EasyPanel. `.env.example` contém somente nomes e exemplos inertes.

## Contrato `site-lola-handoff-v2`

Entrada same-origin de `/api/lola/handoff`:

- `idempotency_key` UUID;
- `full_name`, `whatsapp`, `cpf`, `email`, `birth_date`;
- `consent=true`;
- no preview, `fictitious_data_confirmed=true` quando `LOLA_ALLOW_REAL_PII=false`.

Validações: nome e sobrenome, telefone normalizado para E.164 brasileiro, dígitos verificadores do CPF, e-mail válido e nascimento existente/não futuro.

Registro efêmero interno:

- `pipeline_stage=pre_agendamento`;
- `lifecycle_stage=qualificando`;
- `conversion_status=nao_convertido`;
- `registration_data_status=complete`;
- `event_type=site_prebooking_completed`.

O replay da mesma chave na mesma sessão devolve o mesmo `LP-*` sem duplicar o registro. O link de continuação no WhatsApp contém somente uma mensagem genérica e o código `LP-*`.

## Audit do preview

`GET /api/lola/preview-audit` exige Basic Auth:

- usuário fixo: `preview`;
- senha: valor de `LOLA_PREVIEW_AUDIT_TOKEN`.

Exemplo local, sem usar um token real em histórico compartilhado:

```bash
curl -u 'preview:SEU_TOKEN_LOCAL' http://127.0.0.1:3000/api/lola/preview-audit
```

O retorno contém apenas código, estágio, status, timestamp e adapter. Não retorna nome, telefone, CPF, e-mail, nascimento ou transcript.

## Execução e verificação

```bash
npm install
npm run check
npm run verify:media
npm run test:e2e
npm audit
```

Para smoke local com provider stub e dados fictícios:

```bash
npm run build
npm run preview
```

O servidor serve `dist/` e API no mesmo processo. `GET /healthz` responde somente `{ "status": "ok" }`.

## Preview versus produção

Funcional no Sprint A:

- UX dos dois CTAs;
- chat híbrido e contrato Gemini;
- guardrails, sessão, rate limit e headers;
- validação e idempotência do pré-agendamento;
- store efêmero e audit sandbox protegido.

O rate limit do preview usa o endereço do socket, não cookies nem cabeçalhos fornecidos pelo visitante. Como o serviço está atrás do proxy do EasyPanel, esse limite pode se tornar um bucket compartilhado; antes de qualquer ativação pública em produção, ele deve migrar para uma camada distribuída confiável no edge/conector.

Não funcional/ativado nesta branch:

- gravação no CRM Black, Google Sheets ou datastore cadastral;
- mensagem em grupo interno ou paciente;
- consulta de agenda real;
- persistência durável;
- melhoria autônoma de prompt;
- confirmação de consulta.

O provider Gemini real está implementado, mas sua validação exige `LOLA_MODEL_API_KEY` server-side. Sem a credencial, o servidor não deve ser apresentado como IA real; o stub existe exclusivamente para teste controlado.

## Sprint B, fora do escopo

Após aprovação, um conector dedicado poderá enviar `site-lola-handoff-v2` ao CRM. Isso exige decisão prévia sobre datastore e retenção de CPF/nascimento, acessos, correção/exclusão, política de privacidade e assinatura do endpoint. O CRM Black continuará humano-no-loop; o futuro adapter enviará somente alerta interno sanitizado e nunca rascunho automático ao paciente.

## Rollback

O rollback do preview é redeployar o commit anterior `9e94502` no serviço temporário. O deploy principal não participa do Sprint A e não deve ser alterado.
