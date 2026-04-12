import React, { useState, useRef, useEffect, useCallback } from 'react';

/**
 * BeforeAfterSlider
 *
 * When `handleOnly={true}` the slider position only changes when the user
 * drags the centre handle — not by touching anywhere on the image area.
 * This allows a parent card‑drag component (e.g. Framer Motion) to own the
 * rest of the touch surface without fighting with this slider.
 */
const BeforeAfterSlider = ({ beforeImage, afterImage, handleOnly = false }) => {
  const [pos, setPos] = useState(50);
  const containerRef = useRef(null);
  const dragging = useRef(false);

  const calcPos = useCallback((clientX) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    return Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
  }, []);

  const startDrag = useCallback(
    (e) => {
      dragging.current = true;
      setPos(calcPos(e.clientX));
    },
    [calcPos],
  );

  const stopDrag = useCallback(() => {
    dragging.current = false;
  }, []);

  const onPointerMove = useCallback(
    (e) => {
      if (!dragging.current) return;
      setPos(calcPos(e.clientX));
    },
    [calcPos],
  );

  useEffect(() => {
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stopDrag);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDrag);
    };
  }, [onPointerMove, stopDrag]);

  // Swing left↔right once on mount as a UX hint
  useEffect(() => {
    let direction = -1;
    let current = 50;
    const id = setInterval(() => {
      current += direction * 1.2;
      if (current <= 28) direction = 1;
      if (current >= 72) direction = -1;
      setPos(current);
    }, 18);
    const stopId = setTimeout(() => {
      clearInterval(id);
      setPos(50);
    }, 2200);
    return () => {
      clearInterval(id);
      clearTimeout(stopId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{ cursor: handleOnly ? 'default' : 'col-resize' }}
      /* Only capture container-level pointer events when not in handleOnly mode */
      onPointerDown={handleOnly ? undefined : startDrag}
    >
      {/* ── After image (base) ───────────────────────────────────────── */}
      <div className="absolute inset-0">
        <img
          src={afterImage}
          alt="Depois"
          className="w-full h-full object-cover object-top"
          draggable={false}
        />
        <div className="absolute top-3 right-3 bg-emerald-500/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-bold shadow pointer-events-none">
          ✓ Depois
        </div>
      </div>

      {/* ── Before image (clipped to left of slider) ─────────────────── */}
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <img
          src={beforeImage}
          alt="Antes"
          className="w-full h-full object-cover object-top"
          draggable={false}
          style={{ filter: 'saturate(0.45) brightness(0.80)' }}
        />
        <div className="absolute top-3 left-3 bg-slate-800/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-bold shadow pointer-events-none">
          Antes
        </div>
      </div>

      {/* ── Divider line + draggable handle ──────────────────────────── */}
      <div
        className="absolute top-0 bottom-0 z-20"
        style={{ left: `${pos}%`, pointerEvents: 'none' }}
      >
        {/* Vertical line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-sm"
          style={{ transform: 'translateX(-50%)' }}
        />

        {/* Handle circle — only this element starts a slider drag */}
        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2
                     w-10 h-10 bg-white rounded-full shadow-xl
                     flex items-center justify-center border border-slate-100
                     active:scale-95 transition-transform"
          style={{ pointerEvents: 'auto', cursor: 'col-resize', touchAction: 'none' }}
          onPointerDown={(e) => {
            e.stopPropagation(); // prevent parent card drag from starting
            startDrag(e);
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="text-slate-500"
          >
            <path
              d="M8 5L3 12L8 19M16 5L21 12L16 19"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default BeforeAfterSlider;
