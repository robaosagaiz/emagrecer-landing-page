import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import BeforeAfterSlider from './BeforeAfterSlider';

/**
 * Visual position data for each depth in the stack.
 * Index 0 = front card, 1 = first card behind, etc.
 */
const STACK = [
  { rotate: 0,    y: 0,  x: 0,   scale: 1.00, opacity: 1.00 },
  { rotate: 5,    y: 12, x: 14,  scale: 0.95, opacity: 1.00 },
  { rotate: -6,   y: 22, x: -10, scale: 0.90, opacity: 0.90 },
  { rotate: 8,    y: 30, x: 18,  scale: 0.85, opacity: 0.75 },
];

const CARD_W = 300;
const CARD_H = 440;
// Extra vertical room so the fanned cards are never clipped
const CONTAINER_H = CARD_H + 50;

export default function CardStackCarousel({ cards }) {
  const [active, setActive] = useState(0);
  const n = cards.length;

  const advance = useCallback(() => {
    setActive((p) => (p + 1) % n);
  }, [n]);

  const retreat = useCallback(() => {
    setActive((p) => (p - 1 + n) % n);
  }, [n]);

  /**
   * For each card index compute how deep it sits in the visible stack.
   * stackDepth = 0 → front, 1 → second, …, undefined → hidden.
   */
  const stackDepth = (cardIdx) => {
    const d = (cardIdx - active + n) % n;
    return d < STACK.length ? d : null;
  };

  // Render back‑to‑front so the front card sits on top in the DOM
  const renderOrder = Array.from({ length: n }, (_, i) => i)
    .filter((i) => stackDepth(i) !== null)
    .sort((a, b) => stackDepth(b) - stackDepth(a));

  return (
    <div className="flex flex-col items-center gap-6 select-none">
      {/* ── Card stack ──────────────────────────────────────────────── */}
      <div
        className="relative"
        style={{ width: CARD_W, height: CONTAINER_H }}
      >
        {renderOrder.map((cardIdx) => {
          const depth = stackDepth(cardIdx);
          if (depth === null) return null;
          const cfg = STACK[depth];
          const isFront = depth === 0;

          return (
            <motion.div
              key={cardIdx}
              className="absolute top-0 left-0 rounded-3xl overflow-hidden shadow-2xl"
              style={{
                width: CARD_W,
                height: CARD_H,
                zIndex: 10 + (STACK.length - depth),
                cursor: isFront ? 'grab' : 'default',
              }}
              animate={{
                rotate: cfg.rotate,
                y: cfg.y,
                x: cfg.x,
                scale: cfg.scale,
                opacity: cfg.opacity,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              /* Only the front card is draggable */
              drag={isFront ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              whileDrag={{ scale: 1.04, cursor: 'grabbing' }}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 80) advance();
              }}
            >
              {/* Portrait before/after slider fills the card */}
              <BeforeAfterSlider
                beforeImage={cards[cardIdx].before}
                afterImage={cards[cardIdx].after}
                handleOnly
              />

              {/* Bottom overlay — patient result */}
              <div
                className="absolute inset-x-0 bottom-0 px-4 py-4 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)',
                }}
              >
                <p className="text-white text-sm font-semibold leading-snug">
                  {cards[cardIdx].label}
                </p>
                <p className="text-emerald-400 font-extrabold text-xl leading-tight">
                  {cards[cardIdx].result}
                </p>
              </div>

              {/* Swipe hint — only front card, only visible briefly via CSS */}
              {isFront && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/45 backdrop-blur-sm text-white text-xs px-3 py-1 rounded-full pointer-events-none whitespace-nowrap">
                  ← Deslize o card →
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* ── Navigation ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mt-2">
        <button
          onClick={retreat}
          aria-label="Anterior"
          className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm text-lg leading-none"
        >
          ‹
        </button>

        <div className="flex gap-2 items-center">
          {cards.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`Card ${i + 1}`}
              className="rounded-full transition-all duration-300"
              style={{
                width: i === active ? 20 : 8,
                height: 8,
                backgroundColor: i === active ? '#F14875' : '#cbd5e1',
              }}
            />
          ))}
        </div>

        <button
          onClick={advance}
          aria-label="Próximo"
          className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm text-lg leading-none"
        >
          ›
        </button>
      </div>

      <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
        * Resultados individuais podem variar. Imagens ilustrativas — fotos reais dos pacientes serão inseridas em breve.
      </p>
    </div>
  );
}
