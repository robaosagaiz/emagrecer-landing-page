/**
 * Declarative source of truth for the deterministic offline render.
 * The web page never imports this file; scripts/render.mjs consumes the same
 * scene timings and burns all essential copy into the exported video.
 */
export const HAWTHORNE_MOTION_TIMELINE = [
  { id: 'continuity', start: 0, duration: 3, title: 'O cuidado continua quando a consulta termina.' },
  { id: 'today', start: 3, duration: 5, title: 'Hoje, em um só lugar.' },
  { id: 'dimensions', start: 8, duration: 4, title: 'O dia, o plano e a evolução conversam entre si.' },
  { id: 'progress', start: 12, duration: 5, title: 'O que muda, aparece no tempo.' },
  { id: 'linha-reta', start: 17, duration: 7, title: 'Glicose em contexto. Não isolada.' },
  { id: 'care', start: 24, duration: 3, title: 'Dados para a equipe. Clareza para o paciente.' },
  { id: 'brand', start: 27, duration: 3, title: 'Dados que transformam decisões em resultados consistentes.' },
] as const;

export type HawthorneMotionScene = (typeof HAWTHORNE_MOTION_TIMELINE)[number];
