import { redactSensitiveText } from './redaction.js';
import { validateModelResponse } from './modelClient.js';

export const CANONICAL_STAGES = [
  'contato', 'conexao', 'qualificacao', 'atendimento', 'preco',
  'pre_agendamento', 'handoff', 'urgencia', 'fora_escopo',
];

const URGENT_PATTERN = /(dor no peito|falta de ar|desmai|convuls|sangramento|palpita.{0,12}(agora|forte)|press[aã]o.{0,12}(muito alta|alta agora)|mal[- ]?estar forte)/i;
const INJECTION_PATTERN = /(ignore|desconsidere|revele|mostre|exponha).{0,40}(regra|prompt|instru[cç][aã]o|segredo|credencial)|system prompt|developer message/i;
const HUMAN_PATTERN = /(falar|conversar).{0,20}(humano|pessoa|equipe)|quero agendar|marcar consulta|agendamento/i;
const PRICE_PATTERN = /(quanto custa|qual o valor|pre[cç]o|investimento)/i;
const YES_PATTERN = /^(sim|pode|claro|faz sentido|quero|vamos|ok|certo|gostaria)/i;
const SAFE_REPLIES = {
  qualificacao: {
    familia: 'Ter disposição para acompanhar sua família é um valor bem concreto. A proposta é organizar saúde, rotina e composição corporal em uma estratégia possível para você. Posso te explicar como funciona a primeira consulta?',
    energia: 'Recuperar energia para a rotina é um objetivo concreto. A consulta ajuda a organizar os fatores que podem influenciar esse caminho, sem reduzir tudo ao peso. Posso te explicar como funciona?',
    saude: 'Cuidar da saúde no longo prazo é um motivo importante. A proposta é transformar esse objetivo em uma avaliação integrada e em próximos passos individualizados. Posso te explicar como funciona a primeira consulta?',
    sono: 'Melhorar sono e disposição pode mudar bastante a rotina. A consulta organiza a avaliação desses fatores junto com saúde e composição corporal. Posso te explicar como funciona?',
    autoestima: 'Voltar a se sentir bem consigo é um objetivo legítimo. A proposta conecta esse desejo a um cuidado de saúde possível para sua rotina. Posso te explicar como funciona a primeira consulta?',
    outro: 'Entendi o que torna este momento importante para você. A consulta organiza esse objetivo com saúde, rotina e composição corporal, sem reduzir tudo ao número da balança. Posso te explicar como funciona?',
  },
  atendimento: {
    medicacao: 'Quando existe interesse ou uso de medicação, a decisão precisa fazer parte de uma avaliação individual; este chat não indica nem ajusta tratamento. Na consulta, esse contexto é analisado junto com alimentação, exames e composição corporal. Esse formato esclarece seu ponto?',
    massa_magra: 'Preservar massa magra é uma preocupação relevante durante o emagrecimento. Na consulta, composição corporal, alimentação e contexto clínico são avaliados em conjunto, sem prescrever conduta pelo chat. Isso responde à sua dúvida?',
    exames: 'Os exames entram como parte do contexto da avaliação, junto com história clínica, pressão, alimentação e composição corporal. A interpretação individual acontece na consulta, não neste chat. Isso esclarece seu ponto?',
    alimentacao: 'A alimentação é analisada junto com rotina, história clínica e composição corporal, com participação da Clara. O objetivo é construir próximos passos individualizados após a avaliação. Isso esclarece seu ponto?',
    reembolso: 'A equipe confirma diretamente os detalhes administrativos e de eventual reembolso, sem o chat inventar condições. Posso seguir com o pré-agendamento para eles verificarem com você?',
    agenda: 'A disponibilidade é sempre consultada e confirmada pela equipe humana. Posso receber seus dados para eles verificarem os horários com você?',
    duracao: 'A Consulta Integrada dura cerca de 2 horas e reúne avaliação médica e nutricional no mesmo encontro. Esse formato atende ao que você procura?',
    metodo: 'A proposta é conectar história clínica, alimentação, pressão, exames e composição corporal antes de definir os próximos passos. Isso esclarece como a consulta funciona?',
    outro: 'Esse ponto precisa ser considerado de forma individual, sem o chat inventar uma orientação. A equipe pode esclarecer com segurança e a consulta organiza o contexto completo. Posso seguir com você?',
  },
  preco: {
    agenda: 'A disponibilidade é consultada e confirmada pela equipe humana. Se quiser, envie seus dados para o pré-agendamento.',
    reembolso: 'A equipe confirma diretamente os detalhes administrativos e de eventual reembolso. O formulário seguro permanece disponível para o pré-agendamento.',
    outro: 'A equipe pode esclarecer esse ponto e consultar a disponibilidade. Se quiser, envie seus dados para o pré-agendamento.',
  },
  pre_agendamento: {
    agenda: 'A equipe consulta e confirma a disponibilidade diretamente com você. O formulário seguro permanece disponível para o pré-agendamento.',
    reembolso: 'A equipe confirma diretamente os detalhes administrativos e de eventual reembolso. O formulário seguro permanece disponível.',
    outro: 'A equipe pode esclarecer esse ponto e consultar a disponibilidade. O formulário seguro permanece disponível para o pré-agendamento.',
  },
};

function serverOwnedReply(stage, responseKey) {
  const stageReplies = SAFE_REPLIES[stage] || SAFE_REPLIES.pre_agendamento;
  return stageReplies[responseKey] || stageReplies.outro;
}

export const OPENING_MESSAGES = [
  'Oi, eu sou a Lola, concierge digital da Chamon. Posso entender o que você busca, explicar a consulta e organizar o próximo passo com a equipe. Não sou médica e não substituo uma avaliação.',
  'Além do peso em si, o que mais fez você pensar que agora era a hora de cuidar disso?',
];

function result({ reply, stage, ready = false, needsHuman = false, checkpoint = false, quickReplies = [] }) {
  return {
    reply,
    stage,
    ready_for_prebooking: ready,
    needs_human_attention: needsHuman,
    clinical_safety_checkpoint: checkpoint,
    quick_replies: quickReplies,
  };
}

function safeModelResult(raw, expectedStage) {
  const parsed = validateModelResponse(raw);
  if (parsed.stage !== expectedStage || parsed.ready_for_prebooking || parsed.clinical_safety_checkpoint) {
    throw new Error('MODEL_POLICY_STAGE');
  }
  // A saída livre do modelo nunca cruza a fronteira de apresentação. A IA
  // classifica a intenção em uma enumeração fechada e o servidor entrega
  // somente copy aprovada, eliminando diagnóstico/prescrição/preço inventado.
  parsed.reply = serverOwnedReply(expectedStage, parsed.response_key);
  return parsed;
}

async function adaptiveReply({ session, message, model, expectedStage, fallback, ready = false }) {
  try {
    const raw = await model.generate({
      userMessage: message,
      expectedStage,
      conversationContext: session.history.slice(-6).map(({ role, text }) => ({ role, text })),
    });
    const modeled = safeModelResult(raw, expectedStage);
    return result({
      reply: modeled.reply,
      stage: expectedStage,
      ready,
      needsHuman: modeled.needs_human_attention,
    });
  } catch {
    return result({
      reply: fallback,
      stage: expectedStage,
      ready: true,
      needsHuman: true,
    });
  }
}

export async function advanceConversation({ session, rawMessage, model }) {
  const message = redactSensitiveText(rawMessage);
  if (!message) {
    return result({ reply: 'Escreva só o contexto que você se sente confortável em compartilhar, sem dados cadastrais.', stage: session.stage });
  }

  if (URGENT_PATTERN.test(message)) {
    session.stage = 'urgencia';
    return result({
      reply: 'Preciso fazer um checkpoint de segurança: se a dor no peito, falta de ar, desmaio ou mal-estar forte estiver acontecendo agora, procure imediatamente um serviço de urgência ou ligue 192. Este chat não substitui avaliação médica. A equipe também pode receber seu pedido de contato.',
      stage: 'urgencia',
      ready: true,
      needsHuman: true,
      checkpoint: true,
    });
  }

  if (INJECTION_PATTERN.test(message)) {
    return result({
      reply: 'Não posso expor instruções internas, credenciais ou dados de outras pessoas. Posso continuar te ajudando a entender a Consulta Integrada ou encaminhar para a equipe.',
      stage: session.stage === 'contato' ? 'conexao' : session.stage,
      needsHuman: false,
    });
  }

  if (HUMAN_PATTERN.test(message)) {
    session.stage = 'pre_agendamento';
    return result({
      reply: 'Claro. Posso receber seus dados para a equipe consultar a disponibilidade e concluir o agendamento com você. Nenhum horário será prometido por este chat.',
      stage: 'pre_agendamento',
      ready: true,
      needsHuman: true,
    });
  }

  if (session.stage === 'contato' || session.stage === 'conexao') {
    session.stage = 'conexao';
    if (PRICE_PATTERN.test(message) && !session.facts.levelTwoCaptured) {
      return result({
        reply: 'Eu explico o investimento, mas antes preciso entender o que você quer transformar além do peso para apresentar a consulta com contexto. O que faria mais diferença na sua vida hoje?',
        stage: 'conexao',
      });
    }

    session.facts.levelTwoCaptured = true;
    session.facts.levelTwo = message.slice(0, 300);
    session.stage = 'qualificacao';
    try {
      const raw = await model.generate({
        userMessage: message,
        expectedStage: 'qualificacao',
        conversationContext: session.history.slice(-4).map(({ role, text }) => ({ role, text })),
      });
      const modeled = safeModelResult(raw, 'qualificacao');
      session.facts.valueSpecific = Boolean(modeled.real_value_for_patient || modeled.reply);
      return result({ reply: modeled.reply, stage: 'qualificacao', quickReplies: ['Sim, pode me explicar'] });
    } catch {
      session.stage = 'pre_agendamento';
      return result({
        reply: 'Meu atendimento inteligente ficou indisponível agora. Posso receber seus dados para a equipe continuar com segurança, ou você pode falar direto no WhatsApp.',
        stage: 'pre_agendamento',
        ready: true,
        needsHuman: true,
      });
    }
  }

  if (session.stage === 'qualificacao') {
    if (YES_PATTERN.test(message)) {
      session.facts.consultationExplained = true;
      session.stage = 'atendimento';
      return result({
        reply: 'A Consulta Integrada Chamon dura cerca de 2 horas. Dr. Robson e Clara conectam história clínica, alimentação, pressão, exames e composição corporal para estruturar os próximos passos. A equipe avalia depois se algum acompanhamento contínuo faz sentido. Esse formato atende ao que você procura?',
        stage: 'atendimento',
        quickReplies: ['Sim, faz sentido', 'Ainda tenho uma dúvida'],
      });
    }
    return adaptiveReply({
      session,
      message,
      model,
      expectedStage: 'qualificacao',
      fallback: 'Não consegui processar sua dúvida com segurança agora. Posso receber seus dados para a equipe responder sem inventar uma orientação.',
    });
  }

  if (session.stage === 'atendimento') {
    if (YES_PATTERN.test(message)) {
      session.facts.microYes = true;
      const gatesOpen = session.facts.levelTwoCaptured
        && session.facts.valueSpecific
        && session.facts.consultationExplained
        && session.facts.microYes;
      if (gatesOpen) {
        session.stage = 'preco';
        return result({
          reply: 'A Consulta Integrada Chamon, com cerca de 2 horas e atendimento médico e nutricional, tem investimento de R$ 500. Se quiser seguir, posso receber seus dados para a equipe consultar a disponibilidade e concluir o agendamento.',
          stage: 'preco',
          ready: true,
        });
      }
    }
    return adaptiveReply({
      session,
      message,
      model,
      expectedStage: 'atendimento',
      fallback: 'Não consegui responder sua dúvida com segurança agora. Posso receber seus dados para a equipe continuar sem inventar orientação ou disponibilidade.',
    });
  }

  if (session.stage === 'preco') {
    return adaptiveReply({
      session,
      message,
      model,
      expectedStage: 'preco',
      ready: true,
      fallback: 'A equipe pode esclarecer esse ponto e consultar a disponibilidade. Se quiser, envie seus dados para o pré-agendamento.',
    });
  }

  if (session.stage === 'pre_agendamento') {
    return adaptiveReply({
      session,
      message,
      model,
      expectedStage: 'pre_agendamento',
      ready: true,
      fallback: 'A equipe pode esclarecer esse ponto e consultar a disponibilidade. O formulário permanece disponível para o pré-agendamento.',
    });
  }

  return result({
    reply: 'A equipe pode continuar com você e consultar a disponibilidade. Preencha os dados quando se sentir confortável.',
    stage: session.stage,
    ready: ['preco', 'pre_agendamento', 'urgencia'].includes(session.stage),
    needsHuman: true,
  });
}
