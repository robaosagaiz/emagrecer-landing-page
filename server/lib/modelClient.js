import { z } from 'zod';
import { MODEL_RESPONSE_SHAPE, SITE_PLAYBOOK, SITE_PLAYBOOK_VERSION } from './sitePlaybook.js';

const STAGES = [
  'contato', 'conexao', 'qualificacao', 'atendimento', 'preco',
  'pre_agendamento', 'handoff', 'urgencia', 'fora_escopo',
];

export const RESPONSE_KEYS = [
  'familia', 'energia', 'saude', 'sono', 'autoestima', 'medicacao',
  'massa_magra', 'exames', 'alimentacao', 'reembolso', 'agenda',
  'duracao', 'metodo', 'outro',
];

export const modelResponseSchema = z.object({
  reply: z.string().min(1).max(900),
  stage: z.enum(STAGES),
  nivel_2: z.string().max(400).default(''),
  nivel_2_confidence: z.number().min(0).max(1).default(0),
  real_value_for_patient: z.string().max(400).default(''),
  next_micro_yes: z.string().max(300).default(''),
  response_key: z.enum(RESPONSE_KEYS).default('outro'),
  value_stage: z.enum(['descobrir', 'valor_especifico', 'explicar', 'micro_sim', 'preco', 'pre_agendamento']),
  needs_human_attention: z.boolean(),
  attention_reason: z.string().max(300).default(''),
  clinical_safety_checkpoint: z.boolean(),
  ready_for_prebooking: z.boolean(),
}).strict();

function extractJson(text) {
  const normalized = String(text).trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  return JSON.parse(normalized);
}

export function createStubModel({ mode = 'success' } = {}) {
  return {
    async generate({ userMessage, expectedStage }) {
      if (mode === 'timeout') throw new Error('MODEL_TIMEOUT');
      if (mode === 'invalid') return { invalid: true };
      const medication = /tirzepatida|semaglutida|caneta|medica[cç][aã]o/i.test(userMessage);
      const family = /filh|fam[ií]lia|net/i.test(userMessage);
      const reply = medication
        ? 'Entendi. Quando já existe medicação, o cuidado precisa incluir segurança, alimentação, composição corporal e preservação de massa magra, sem orientar dose pelo chat. Posso te explicar como a consulta integra essas frentes?'
        : family
          ? 'Acompanhar sua família com mais disposição é um valor bem concreto. A proposta é organizar saúde, rotina e composição corporal em uma estratégia possível para você. Posso te explicar como funciona a primeira consulta?'
          : 'Entendi o que torna este momento importante para você. A consulta organiza esse objetivo com saúde, rotina e composição corporal, sem reduzir tudo ao número da balança. Posso te explicar como funciona?';
      return {
        reply,
        stage: expectedStage,
        nivel_2: userMessage.slice(0, 300),
        nivel_2_confidence: 0.9,
        real_value_for_patient: family ? 'disposição para acompanhar a família' : 'cuidado coerente com a rotina',
        next_micro_yes: 'Posso te explicar como funciona a primeira consulta?',
        response_key: medication ? 'medicacao' : family ? 'familia' : 'outro',
        value_stage: 'valor_especifico',
        needs_human_attention: false,
        attention_reason: '',
        clinical_safety_checkpoint: false,
        ready_for_prebooking: false,
      };
    },
  };
}

export function createGeminiModel({ baseUrl, modelName, apiKey, timeoutMs = 12_000, fetchImpl = fetch }) {
  if (!apiKey) throw new Error('LOLA_MODEL_API_KEY is required for Gemini');
  const root = (baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
  const model = modelName || 'gemini-2.5-flash';

  return {
    async generate({ userMessage, expectedStage, conversationContext = [] }) {
      const turnGoals = {
        qualificacao: 'Reconheça a motivação concreta já informada, conecte-a ao valor relevante e termine o campo reply com uma pergunta curta pedindo permissão para explicar a primeira consulta. O campo next_micro_yes deve repetir essa pergunta. Não repita a pergunta de motivação.',
        atendimento: 'Responda a dúvida ou objeção com os fatos permitidos e termine com um único micro-sim contextual. Não fale preço nem ofereça horário.',
        preco: 'Esclareça o ponto sem inventar condição ou horário e conduza para o pré-agendamento humano. O preço já foi apresentado pelo servidor.',
        pre_agendamento: 'Esclareça o ponto de forma breve e conduza ao formulário seguro ou ao WhatsApp direto.',
      };
      const responseSchema = {
        type: 'OBJECT',
        required: [
          'reply', 'stage', 'nivel_2', 'nivel_2_confidence', 'real_value_for_patient',
          'next_micro_yes', 'response_key', 'value_stage', 'needs_human_attention', 'attention_reason',
          'clinical_safety_checkpoint', 'ready_for_prebooking',
        ],
        properties: {
          reply: { type: 'STRING' },
          stage: { type: 'STRING', enum: [expectedStage] },
          nivel_2: { type: 'STRING' },
          nivel_2_confidence: { type: 'NUMBER' },
          real_value_for_patient: { type: 'STRING' },
          next_micro_yes: { type: 'STRING' },
          response_key: { type: 'STRING', enum: RESPONSE_KEYS },
          value_stage: {
            type: 'STRING',
            enum: ['descobrir', 'valor_especifico', 'explicar', 'micro_sim', 'preco', 'pre_agendamento'],
          },
          needs_human_attention: { type: 'BOOLEAN' },
          attention_reason: { type: 'STRING' },
          clinical_safety_checkpoint: { type: 'BOOLEAN' },
          ready_for_prebooking: { type: 'BOOLEAN' },
        },
      };
      const body = {
        systemInstruction: { parts: [{ text: SITE_PLAYBOOK }] },
        contents: [{
          role: 'user',
          parts: [{ text: JSON.stringify({
            playbook_version: SITE_PLAYBOOK_VERSION,
            expected_stage: expectedStage,
            turn_goal: turnGoals[expectedStage] || 'Responda de forma breve dentro do estágio informado.',
            visitor_message: userMessage,
            recent_context: conversationContext.slice(-6),
            output_shape: { ...MODEL_RESPONSE_SHAPE, stage: expectedStage },
          }) }],
        }],
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 1400,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingBudget: 0 },
        },
      };
      const response = await fetchImpl(`${root}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`MODEL_HTTP_${response.status}`);
      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
      if (!text) throw new Error('MODEL_EMPTY');
      return extractJson(text);
    },
  };
}

export function createModelClient(config = {}) {
  if (config.provider === 'stub') return createStubModel({ mode: config.stubMode });
  return createGeminiModel(config);
}

export function validateModelResponse(value) {
  return modelResponseSchema.parse(value);
}
