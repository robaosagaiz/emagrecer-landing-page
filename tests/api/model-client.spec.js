import assert from 'node:assert/strict';
import test from 'node:test';
import { createGeminiModel, validateModelResponse } from '../../server/lib/modelClient.js';

test('provider Gemini usa chave server-side e contrato JSON validado', async () => {
  const calls = [];
  const expected = {
    reply: 'Ter energia para a família é um objetivo concreto. Posso explicar a consulta?',
    stage: 'qualificacao', nivel_2: 'energia para a família', nivel_2_confidence: 0.9,
    real_value_for_patient: 'energia para a família', next_micro_yes: 'Posso explicar?',
    response_key: 'familia',
    value_stage: 'valor_especifico', needs_human_attention: false, attention_reason: '',
    clinical_safety_checkpoint: false, ready_for_prebooking: false,
  };
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      async json() {
        return { candidates: [{ content: { parts: [{ text: JSON.stringify(expected) }] } }] };
      },
    };
  };
  const model = createGeminiModel({
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    modelName: 'gemini-test', apiKey: 'server-only-test-key', fetchImpl,
  });
  const result = validateModelResponse(await model.generate({
    userMessage: 'Quero energia para minha família', expectedStage: 'qualificacao', conversationContext: [],
  }));
  assert.equal(result.stage, 'qualificacao');
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /models\/gemini-test:generateContent\?key=server-only-test-key$/);
  assert.equal(calls[0].options.headers['content-type'], 'application/json');
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.deepEqual(body.generationConfig.responseSchema.properties.stage.enum, ['qualificacao']);
  assert.ok(body.generationConfig.responseSchema.properties.response_key.enum.includes('medicacao'));
  assert.equal(body.generationConfig.thinkingConfig.thinkingBudget, 0);
  assert.equal(body.generationConfig.maxOutputTokens, 1400);
  assert.doesNotMatch(JSON.stringify(body), /cpf|birth_date|date_of_birth|whatsapp|full_name/i);
});
