import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  Hash,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { KanjiEntry } from '../types/kanji';
import { UI_COPY } from '../utils/i18n';
import { parseStrokeStart } from '../utils/kana';

interface StrokeStageProps {
  kanji: KanjiEntry;
}

export const StrokeStage: React.FC<StrokeStageProps> = ({ kanji }) => {
  const t = UI_COPY;
  const [mode, setMode] = useState<'animate' | 'practice'>('animate');
  const [visibleStrokes, setVisibleStrokes] = useState<number>(kanji.st.length);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [animKey, setAnimKey] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawnPaths, setDrawnPaths] = useState<Array<Array<{ x: number; y: number }>>>([]);
  const currentPathRef = useRef<Array<{ x: number; y: number }>>([]);

  const strokeStarts = useMemo(
    () => kanji.st.map((d) => parseStrokeStart(d)),
    [kanji.st]
  );

  useEffect(() => {
    setVisibleStrokes(kanji.st.length);
    setIsPlaying(false);
    setDrawnPaths([]);
    setAnimKey((k) => k + 1);
  }, [kanji.c, kanji.st.length]);

  useEffect(() => {
    if (!isPlaying) return;
    if (visibleStrokes >= kanji.st.length) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = Math.round(780 / speed);
    const timer = window.setTimeout(() => {
      setVisibleStrokes((prev) => {
        const next = prev + 1;
        if (next >= kanji.st.length) {
          setIsPlaying(false);
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleStrokes, kanji.st.length, speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 10;

    for (const path of drawnPaths) {
      if (path.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
      }
      ctx.stroke();
    }
  }, [drawnPaths, mode]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (visibleStrokes >= kanji.st.length || visibleStrokes === 0) {
      setVisibleStrokes(1);
      setAnimKey((k) => k + 1);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setVisibleStrokes(0);
    setAnimKey((k) => k + 1);
    window.setTimeout(() => {
      setVisibleStrokes(1);
      setIsPlaying(true);
    }, 60);
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setVisibleStrokes((v) => Math.max(0, v - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    setVisibleStrokes((v) => Math.min(kanji.st.length, v + 1));
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    currentPathRef.current = [pt];
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = getCanvasPoint(e);
    currentPathRef.current.push(pt);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && currentPathRef.current.length >= 2) {
      const pts = currentPathRef.current;
      const p1 = pts[pts.length - 2];
      const p2 = pts[pts.length - 1];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (currentPathRef.current.length > 1) {
      setDrawnPaths((prev) => [...prev, currentPathRef.current]);
    }
    currentPathRef.current = [];
  };

  const activeStrokeIdx = visibleStrokes > 0 ? visibleStrokes - 1 : -1;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col gap-5 h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Stroke Stage Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'animate'}
            onClick={() => setMode('animate')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'animate'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.animateTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'practice'}
            onClick={() => {
              setIsPlaying(false);
              setMode('practice');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'practice'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>{t.practiceTab}</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono-num">
          {mode === 'animate'
            ? `${visibleStrokes} / ${kanji.st.length} ${t.strokesLabel}`
            : `${kanji.st.length} ${t.strokesLabel}`}
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[300px] aspect-square bg-[#FBFBFD] border border-slate-200 rounded-lg overflow-hidden select-none">
        <svg
          viewBox="0 0 109 109"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <line
            x1="54.5"
            y1="0"
            x2="54.5"
            y2="109"
            stroke="#CBD5E1"
            strokeWidth="0.6"
            strokeDasharray="2.5 2.5"
          />
          <line
            x1="0"
            y1="54.5"
            x2="109"
            y2="54.5"
            stroke="#CBD5E1"
            strokeWidth="0.6"
            strokeDasharray="2.5 2.5"
          />
          <line
            x1="0"
            y1="0"
            x2="109"
            y2="109"
            stroke="#E2E8F0"
            strokeWidth="0.4"
            strokeDasharray="2 3"
          />
          <line
            x1="109"
            y1="0"
            x2="0"
            y2="109"
            stroke="#E2E8F0"
            strokeWidth="0.4"
            strokeDasharray="2 3"
          />
        </svg>

        <svg
          key={`${kanji.c}-${animKey}`}
          viewBox="0 0 109 109"
          className="relative z-10 w-full h-full"
          role="img"
          aria-label={`Stroke diagram for ${kanji.c}`}
        >
          {(mode === 'animate' || showGuide) &&
            kanji.st.map((d, i) => (
              <path
                key={`ghost-${i}`}
                d={d}
                fill="none"
                stroke={mode === 'practice' ? '#CBD5E1' : '#E2E8F0'}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

          {mode === 'animate' &&
            kanji.st.slice(0, visibleStrokes).map((d, i) => {
              const isCurrent = i === activeStrokeIdx && visibleStrokes > 0;
              return (
                <path
                  key={`stroke-${i}-${isCurrent ? 'cur' : 'done'}`}
                  d={d}
                  fill="none"
                  stroke={isCurrent ? '#C83E37' : '#0F172A'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isCurrent ? 'animate-stroke-draw' : ''}
                  style={
                    isCurrent
                      ? ({
                          strokeDasharray: 320,
                          ['--stroke-len' as string]: 320,
                          ['--stroke-duration' as string]: `${Math.round(520 / speed)}ms`,
                        } as React.CSSProperties)
                      : undefined
                  }
                />
              );
            })}

          {mode === 'animate' &&
            showNumbers &&
            strokeStarts.map((pt, i) => {
              const isVisible = i < visibleStrokes;
              const isCurrent = i === activeStrokeIdx;
              return (
                <g
                  key={`num-${i}`}
                  transform={`translate(${Math.min(101, Math.max(8, pt.x))}, ${Math.min(101, Math.max(8, pt.y))})`}
                  className="pointer-events-none"
                >
                  <circle
                    r="4.5"
                    fill={
                      isCurrent
                        ? '#C83E37'
                        : isVisible
                        ? '#0F172A'
                        : '#94A3B8'
                    }
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FFFFFF"
                    fontSize="5"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {i + 1}
                  </text>
                </g>
              );
            })}
        </svg>

        {mode === 'practice' && (
          <canvas
            ref={canvasRef}
            width={300}
            height={300}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute inset-0 z-20 w-full h-full touch-none cursor-crosshair"
          />
        )}
      </div>

      {mode === 'animate' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C83E37] hover:bg-[#B0322C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? t.pause : t.play}</span>
            </button>
            <button
              type="button"
              onClick={handlePrev}
              disabled={visibleStrokes <= 0}
              aria-label={t.prevStroke}
              className="p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={visibleStrokes >= kanji.st.length}
              aria-label={t.nextStroke}
              className="p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={t.reset}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.reset}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 1.5 : 0.5))
              }
              className="px-2.5 py-2 text-xs font-mono-num font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {speed}x
            </button>
            <button
              type="button"
              onClick={() => setShowNumbers((n) => !n)}
              className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showNumbers
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              <span>{showNumbers ? t.numbersOn : t.numbersOff}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDrawnPaths((p) => p.slice(0, -1))}
              disabled={drawnPaths.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>{t.undoStroke}</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawnPaths([])}
              disabled={drawnPaths.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{t.clearCanvas}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showGuide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showGuide ? t.showGuide : t.hideGuide}</span>
          </button>
        </div>
      )}

      <div className="border-t border-slate-100 pt-4 mt-auto">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-slate-600">
            {t.strokeSequenceTitle}
          </h3>
          <span className="text-xs text-slate-400 font-mono-num">
            1–{kanji.st.length}
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
          {kanji.st.map((_, stepIdx) => {
            const count = stepIdx + 1;
            const isSelected = mode === 'animate' && visibleStrokes === count;
            return (
              <button
                key={`step-${stepIdx}`}
                type="button"
                onClick={() => {
                  setMode('animate');
                  setIsPlaying(false);
                  setVisibleStrokes(count);
                }}
                className={`relative shrink-0 w-12 h-12 rounded-lg border transition-colors p-1 cursor-pointer ${
                  isSelected
                    ? 'border-[#C83E37] bg-[#C83E37]/5'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
                title={`Stroke ${count}`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-mono-num text-slate-400">
                  {count}
                </span>
                <svg viewBox="0 0 109 109" className="w-full h-full">
                  {kanji.st.slice(0, count).map((d, j) => (
                    <path
                      key={j}
                      d={d}
                      fill="none"
                      stroke={j === stepIdx ? '#C83E37' : '#334155'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </svg>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
