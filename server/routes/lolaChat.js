import { advanceConversation, OPENING_MESSAGES } from '../lib/conversationPolicy.js';
import { containsSensitivePattern, redactSensitiveText } from '../lib/redaction.js';
import { chatSchema, validationError } from '../lib/validation.js';

export function registerLolaChatRoute(app, { store, model, ensureSession, previewMode, allowRealPii }) {
  app.post('/api/lola/chat', {
    config: { rateLimit: { max: 25, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const parsed = chatSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(422).send({ error: 'invalid_request', fields: validationError(parsed.error) });
    const session = ensureSession(request, reply);

    if (parsed.data.action === 'start') {
      if (!session.started) {
        session.started = true;
        session.stage = 'conexao';
        OPENING_MESSAGES.forEach((text) => store.addMessage(session, 'assistant', text));
      }
      return {
        messages: OPENING_MESSAGES,
        stage: session.stage,
        ready_for_prebooking: false,
        preview_mode: previewMode,
        allow_real_pii: allowRealPii,
      };
    }

    const hadSensitivePattern = containsSensitivePattern(parsed.data.message);
    const sanitized = redactSensitiveText(parsed.data.message);
    store.addMessage(session, 'user', sanitized);
    const outcome = await advanceConversation({ session, rawMessage: sanitized, model });
    store.addMessage(session, 'assistant', outcome.reply);
    return {
      ...outcome,
      input_redacted: hadSensitivePattern,
      preview_mode: previewMode,
      allow_real_pii: allowRealPii,
    };
  });
}
