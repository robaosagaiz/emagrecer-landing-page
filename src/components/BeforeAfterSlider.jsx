import React, { useState, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const patients = [
  { name: 'Natália', age: 36, weightLost: '17kg', timeframe: '4 meses', image: '/natalia.png' },
  { name: 'Gabriel', age: 36, weightLost: '25kg', timeframe: '5 meses', image: '/gabriel.png' },
  { name: 'Márcia', age: 45, weightLost: '12kg', timeframe: '6 meses', image: '/marcia.png' },
  { name: 'Glesiane', age: 43, weightLost: '17,5kg', timeframe: '6 meses', image: '/glesiane.png' },
  { name: 'Rafael', age: 39, weightLost: '36kg', timeframe: '2 anos', image: '/rafael.png' },
];

const SECONDARY = '#F14875';
const COUNT = patients.length;
const SWIPE_THRESHOLD = 80;
const VISIBLE = 3;

export default function BeforeAfterSlider() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [exitDir, setExitDir] = useState(null);
  const startXRef = useRef(null);

  const goNext = useCallback(() => {
    if (exitDir) return;
    setExitDir('left');
    setTimeout(() => {
      setActiveIdx(prev => (prev + 1) % COUNT);
      setExitDir(null);
      setOffset(0);
    }, 350);
  }, [exitDir]);

  const goPrev = useCallback(() => {
    if (exitDir) return;
    setExitDir('right');
    setTimeout(() => {
      setActiveIdx(prev => (prev - 1 + COUNT) % COUNT);
      setExitDir(null);
      setOffset(0);
    }, 350);
  }, [exitDir]);

  const handleDragStart = useCallback((e) => {
    if (exitDir) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    startXRef.current = clientX;
    setDragging(true);
  }, [exitDir]);

  const handleDragMove = useCallback((e) => {
    if (!dragging || startXRef.current === null) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    setOffset(clientX - startXRef.current);
  }, [dragging]);

  const handleDragEnd = useCallback(() => {
    if (!dragging) return;
    setDragging(false);
    if (offset > SWIPE_THRESHOLD) {
      goPrev();
    } else if (offset < -SWIPE_THRESHOLD) {
      goNext();
    } else {
      setOffset(0);
    }
    startXRef.current = null;
  }, [dragging, offset, goNext, goPrev]);

  // Stack: bottom → top = [depthFromTop=2, 1, 0]
  const stackCards = Array.from({ length: VISIBLE }, (_, stackPos) => {
    const depthFromTop = VISIBLE - 1 - stackPos;
    const patientIdx = (activeIdx + depthFromTop) % COUNT;
    return { patient: patients[patientIdx], stackPos, depthFromTop, isTop: depthFromTop === 0 };
  });

  return (
    <div
      className="flex flex-col items-center select-none"
      onMouseMove={handleDragMove}
      onMouseUp={handleDragEnd}
      onMouseLeave={handleDragEnd}
      onTouchMove={handleDragMove}
      onTouchEnd={handleDragEnd}
    >
      {/* Card Stack */}
      <div className="relative w-72 h-[480px]">
        {stackCards.map(({ patient, stackPos, depthFromTop, isTop }) => {
          let transform, cardOpacity, transition;

          // Fan rotations for back cards: alternating spread like a card deck
          const fanRotations = [0, 6, -10]; // top=0, second=+6deg, third=-10deg
          const fanOffsetX = [0, 10, -14];  // slight horizontal spread

          if (isTop) {
            const tx = exitDir === 'left' ? -620 : exitDir === 'right' ? 620 : offset;
            const rot = exitDir === 'left' ? -22 : exitDir === 'right' ? 22 : offset * 0.08;
            transform = `translateX(${tx}px) rotate(${rot}deg)`;
            cardOpacity = exitDir ? 0 : 1;
            transition = dragging ? 'none' : 'all 0.35s cubic-bezier(0.36, 0.07, 0.19, 0.97)';
          } else {
            const dragProg = Math.min(Math.abs(offset) / SWIPE_THRESHOLD, 1);
            const exitProg = exitDir ? 1 : 0;
            const progress = Math.max(dragProg, exitProg);
            // As top card is swiped away, back cards straighten up and move forward
            const baseRot = fanRotations[depthFromTop] ?? fanRotations[fanRotations.length - 1];
            const rot = baseRot * (1 - progress * 0.6);
            const scale = (1 - depthFromTop * 0.05) + depthFromTop * 0.025 * progress;
            const ty = depthFromTop * 14 - depthFromTop * 8 * progress;
            const tx = (fanOffsetX[depthFromTop] ?? 0) * (1 - progress * 0.6);
            transform = `translateX(${tx}px) translateY(${ty}px) rotate(${rot}deg) scale(${scale})`;
            cardOpacity = 1 - depthFromTop * 0.08;
            transition = 'all 0.35s cubic-bezier(0.36, 0.07, 0.19, 0.97)';
          }

          return (
            <div
              key={`${patient.name}-${stackPos}`}
              className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl"
              style={{
                zIndex: stackPos,
                transform,
                opacity: cardOpacity,
                transition,
                cursor: isTop ? (dragging ? 'grabbing' : 'grab') : 'default',
                touchAction: 'none',
              }}
              onMouseDown={isTop ? handleDragStart : undefined}
              onTouchStart={isTop ? handleDragStart : undefined}
            >
              <img
                src={patient.image}
                alt={`${patient.name} antes e depois`}
                className="w-full h-full object-cover pointer-events-none"
                draggable="false"
              />

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/20 to-transparent" />

              {/* Info overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-5 pb-6">
                <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: SECONDARY }}>
                  Resultado Real
                </p>
                <h3 className="text-white text-2xl font-bold leading-tight">
                  {patient.name}, {patient.age} anos
                </h3>
                <div className="flex items-baseline gap-1.5 mt-1.5">
                  <span className="text-white/80 text-sm">Perdeu</span>
                  <span className="text-white font-extrabold text-lg" style={{ color: '#fbb6ce' }}>
                    {patient.weightLost}
                  </span>
                  <span className="text-white/80 text-sm">em {patient.timeframe}</span>
                </div>
              </div>

              {/* Swipe hint arrows — fade in as user drags */}
              {isTop && (
                <>
                  <div
                    className="absolute top-1/2 left-3 -translate-y-1/2"
                    style={{
                      opacity: offset > 20 ? Math.min((offset - 20) / 60, 0.9) : 0,
                      transition: 'opacity 0.1s',
                    }}
                  >
                    <div className="bg-black/30 backdrop-blur-sm rounded-full p-2">
                      <ChevronLeft className="text-white w-6 h-6" />
                    </div>
                  </div>
                  <div
                    className="absolute top-1/2 right-3 -translate-y-1/2"
                    style={{
                      opacity: offset < -20 ? Math.min((-offset - 20) / 60, 0.9) : 0,
                      transition: 'opacity 0.1s',
                    }}
                  >
                    <div className="bg-black/30 backdrop-blur-sm rounded-full p-2">
                      <ChevronRight className="text-white w-6 h-6" />
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Navigation row */}
      <div className="flex items-center gap-4 mt-6">
        <button
          onClick={goPrev}
          disabled={!!exitDir}
          className="w-11 h-11 rounded-full bg-white shadow-md flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 transition-all active:scale-95"
        >
          <ChevronLeft className="w-5 h-5 text-slate-600" />
        </button>

        <div className="flex gap-2 items-center">
          {patients.map((_, i) => (
            <div
              key={i}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: i === activeIdx ? '20px' : '8px',
                backgroundColor: i === activeIdx ? SECONDARY : '#CBD5E1',
              }}
            />
          ))}
        </div>

        <button
          onClick={goNext}
          disabled={!!exitDir}
          className="w-11 h-11 rounded-full bg-white shadow-md flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 transition-all active:scale-95"
        >
          <ChevronRight className="w-5 h-5 text-slate-600" />
        </button>
      </div>

      <p className="text-slate-400 text-xs mt-3">
        Arraste os cards ou use as setas para navegar
      </p>
    </div>
  );
}
