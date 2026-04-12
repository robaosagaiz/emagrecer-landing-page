import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

const BeforeAfterSlider = ({ beforeImage, afterImage }) => {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef(null);
  const dragging = useRef(false);

  const getPos = useCallback((clientX) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 50;
    return Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onMouseDown = () => { dragging.current = true; };

  const onMouseMove = useCallback((e) => {
    if (!dragging.current) return;
    setSliderPos(getPos(e.clientX));
  }, [getPos]);

  const onMouseUp = useCallback(() => { dragging.current = false; }, []);

  const onTouchMove = useCallback((e) => {
    e.preventDefault();
    setSliderPos(getPos(e.touches[0].clientX));
  }, [getPos]);

  useEffect(() => {
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  // Animate slider on mount for UX hint
  useEffect(() => {
    let dir = -1;
    let pos = 50;
    const hint = setInterval(() => {
      pos += dir * 0.8;
      if (pos <= 35) dir = 1;
      if (pos >= 65) dir = -1;
      setSliderPos(pos);
    }, 16);
    const stop = setTimeout(() => {
      clearInterval(hint);
      setSliderPos(50);
    }, 2000);
    return () => { clearInterval(hint); clearTimeout(stop); };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl select-none shadow-2xl"
      style={{ aspectRatio: '16/9', cursor: 'col-resize' }}
      onMouseDown={onMouseDown}
      onTouchMove={onTouchMove}
      onTouchStart={() => { dragging.current = true; }}
      onTouchEnd={() => { dragging.current = false; }}
    >
      {/* After (right — base layer) */}
      <div className="absolute inset-0">
        <img
          src={afterImage}
          alt="Depois"
          className="w-full h-full object-cover"
          draggable={false}
        />
        <div className="absolute top-4 right-4 bg-emerald-500/90 backdrop-blur-sm text-white px-4 py-1.5 rounded-full text-sm font-bold shadow-lg flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
          Depois do Protocolo
        </div>
      </div>

      {/* Before (left — clipped) */}
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
      >
        <img
          src={beforeImage}
          alt="Antes"
          className="w-full h-full object-cover"
          draggable={false}
          style={{ filter: 'saturate(0.6) brightness(0.85)' }}
        />
        <div className="absolute top-4 left-4 bg-slate-800/90 backdrop-blur-sm text-white px-4 py-1.5 rounded-full text-sm font-bold shadow-lg">
          Antes do Protocolo
        </div>
      </div>

      {/* Divider line + handle */}
      <div
        className="absolute top-0 bottom-0 z-20 pointer-events-none"
        style={{ left: `${sliderPos}%` }}
      >
        <div className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.4)]" style={{ transform: 'translateX(-50%)' }} />
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 bg-white rounded-full shadow-[0_4px_24px_rgba(0,0,0,0.25)] flex items-center justify-center border border-slate-100">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-slate-500">
            <path d="M8 5L3 12L8 19M16 5L21 12L16 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {/* Drag hint text */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-sm text-white text-xs px-3 py-1 rounded-full pointer-events-none">
        ← Arraste para comparar →
      </div>
    </div>
  );
};

export default BeforeAfterSlider;
