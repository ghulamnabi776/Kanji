import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KanjiEntry } from '../types/kanji';
import { parseStrokeStart } from '../utils/kana';
import {
  getKanjiSpokenReading,
  speakJapanese,
  unlockAudio,
} from '../utils/sound';

interface Point {
  x: number;
  y: number;
  t?: number;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

interface GuidedStrokePadProps {
  kanji: KanjiEntry;
  mode: 'trace' | 'faint' | 'blank';
  showPeekHint?: boolean;
  soundEnabled?: boolean;
  speakOnFirstStroke?: boolean;
  resetSignal?: number;
  onStrokeProgress?: (completedCount: number, totalCount: number) => void;
  onMistake?: (reason: string) => void;
  onStrokeSuccess?: (completedCount: number, totalCount: number) => void;
  onCompleteKanji: () => void;
}

export const GuidedStrokePad: React.FC<GuidedStrokePadProps> = ({
  kanji,
  mode,
  showPeekHint = false,
  soundEnabled = true,
  speakOnFirstStroke = false,
  resetSignal = 0,
  onStrokeProgress,
  onMistake,
  onStrokeSuccess,
  onCompleteKanji,
}) => {
  const [currentStroke, setCurrentStroke] = useState<number>(0);
  const [justSnappedIdx, setJustSnappedIdx] = useState<number>(-1);
  const [shakePad, setShakePad] = useState<boolean>(false);

  const [sampledStrokes, setSampledStrokes] = useState<Point[][]>([]);
  const [strokeLengths, setStrokeLengths] = useState<number[]>([]);
  const hiddenPathRefs = useRef<Array<SVGPathElement | null>>([]);

  const padRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCssSizeRef = useRef<{ w: number; h: number }>({ w: 320, h: 320 });

  const isDrawingRef = useRef<boolean>(false);
  const activePointerIdRef = useRef<number | null>(null);
  const livePointsRef = useRef<Point[]>([]);
  const spokenThisRoundRef = useRef<boolean>(false);
  const missClearTimerRef = useRef<number | null>(null);
  const rafDrawRef = useRef<number | null>(null);

  const strokeStarts = useMemo(
    () => kanji.st.map((d) => parseStrokeStart(d)),
    [kanji.st]
  );

  // Sample target SVG stroke paths on Kanji change
  useEffect(() => {
    const samples: Point[][] = [];
    const lengths: number[] = [];

    kanji.st.forEach((_, idx) => {
      const el = hiddenPathRefs.current[idx];
      if (!el) {
        samples.push([]);
        lengths.push(50);
        return;
      }
      try {
        const len = Math.max(8, el.getTotalLength());
        lengths.push(len);
        const count = Math.max(16, Math.ceil(len / 2.5));
        const pts: Point[] = [];
        for (let i = 0; i <= count; i++) {
          const p = el.getPointAtLength((i / count) * len);
          pts.push({ x: p.x, y: p.y });
        }
        samples.push(pts);
      } catch {
        samples.push([]);
        lengths.push(50);
      }
    });

    setSampledStrokes(samples);
    setStrokeLengths(lengths);
  }, [kanji.c, kanji.st]);

  // Keep live ink canvas scaled sharply to devicePixelRatio without layout shifts
  const syncCanvasSize = useCallback(() => {
    const pad = padRef.current;
    const canvas = canvasRef.current;
    if (!pad || !canvas) return;
    const rect = pad.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvasCssSizeRef.current = { w, h };
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }, []);

  useEffect(() => {
    syncCanvasSize();
    const pad = padRef.current;
    if (!pad || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncCanvasSize());
    ro.observe(pad);
    return () => ro.disconnect();
  }, [syncCanvasSize]);

  const clearLiveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const renderLiveCanvas = useCallback(
    (pts: Point[], style: 'ink' | 'retry' = 'ink') => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = canvasCssSizeRef.current;
      const dpr = canvas.width / Math.max(1, w);
      const scaleX = w / 109;
      const scaleY = h / 109;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (pts.length === 0) return;

      const isDark = document.documentElement.classList.contains('dark');
      const strokeColor =
        style === 'retry'
          ? '#EF4444'
          : isDark
          ? '#FB7185'
          : '#2563EB';
      const glowColor =
        style === 'retry'
          ? 'rgba(239, 68, 68, 0.28)'
          : isDark
          ? 'rgba(251, 113, 133, 0.36)'
          : 'rgba(37, 99, 235, 0.24)';

      const baseWidth = Math.max(10, Math.min(18, 5.4 * scaleX));

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = style === 'retry' ? 6 : 8;

      if (pts.length === 1) {
        const p = pts[0];
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.arc(p.x * scaleX, p.y * scaleY, baseWidth * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Soft outer halo stroke for tactile ink richness
      ctx.globalAlpha = style === 'retry' ? 0.22 : 0.18;
      ctx.lineWidth = baseWidth * 1.45;
      ctx.beginPath();
      ctx.moveTo(pts[0].x * scaleX, pts[0].y * scaleY);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = ((pts[i].x + pts[i + 1].x) / 2) * scaleX;
        const midY = ((pts[i].y + pts[i + 1].y) / 2) * scaleY;
        ctx.quadraticCurveTo(pts[i].x * scaleX, pts[i].y * scaleY, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x * scaleX, last.y * scaleY);
      ctx.stroke();

      // Main smooth ink path using quadratic midpoint curves
      ctx.globalAlpha = style === 'retry' ? 0.78 : 0.94;
      ctx.shadowBlur = 0;
      ctx.lineWidth = baseWidth;
      ctx.beginPath();
      ctx.moveTo(pts[0].x * scaleX, pts[0].y * scaleY);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = ((pts[i].x + pts[i + 1].x) / 2) * scaleX;
        const midY = ((pts[i].y + pts[i + 1].y) / 2) * scaleY;
        ctx.quadraticCurveTo(pts[i].x * scaleX, pts[i].y * scaleY, midX, midY);
      }
      ctx.lineTo(last.x * scaleX, last.y * scaleY);
      ctx.stroke();

      // Glowing brush tip dot while actively drawing
      if (style === 'ink') {
        ctx.fillStyle = isDark ? '#FFE4E6' : '#EFF6FF';
        ctx.beginPath();
        ctx.arc(
          last.x * scaleX,
          last.y * scaleY,
          Math.max(2.5, baseWidth * 0.24),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    },
    []
  );

  // Reset pad on Kanji/mode/resetSignal change
  useEffect(() => {
    if (missClearTimerRef.current) {
      window.clearTimeout(missClearTimerRef.current);
      missClearTimerRef.current = null;
    }
    if (rafDrawRef.current) {
      cancelAnimationFrame(rafDrawRef.current);
      rafDrawRef.current = null;
    }
    setCurrentStroke(0);
    setJustSnappedIdx(-1);
    isDrawingRef.current = false;
    activePointerIdRef.current = null;
    livePointsRef.current = [];
    spokenThisRoundRef.current = false;
    clearLiveCanvas();
    onStrokeProgress?.(0, kanji.st.length);
  }, [kanji.c, mode, resetSignal, kanji.st.length, clearLiveCanvas]);

  useEffect(() => {
    if (justSnappedIdx < 0) return;
    const t = window.setTimeout(() => setJustSnappedIdx(-1), 420);
    return () => window.clearTimeout(t);
  }, [justSnappedIdx]);

  useEffect(() => {
    if (!shakePad) return;
    const t = window.setTimeout(() => setShakePad(false), 360);
    return () => window.clearTimeout(t);
  }, [shakePad]);

  useEffect(() => {
    return () => {
      if (missClearTimerRef.current) window.clearTimeout(missClearTimerRef.current);
      if (rafDrawRef.current) cancelAnimationFrame(rafDrawRef.current);
    };
  }, []);

  const toSvgCoords = (clientX: number, clientY: number): Point => {
    const el = padRef.current;
    if (!el) return { x: 54.5, y: 54.5, t: performance.now() };
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 109;
    const y = ((clientY - rect.top) / rect.height) * 109;
    return {
      x: Math.max(0, Math.min(109, x)),
      y: Math.max(0, Math.min(109, y)),
      t: performance.now(),
    };
  };

  const evaluateDrawnStroke = useCallback(
    (drawn: Point[], strokeIdx: number): { ok: boolean; reason?: string } => {
      const target = sampledStrokes[strokeIdx];
      const len = strokeLengths[strokeIdx] || 40;
      if (!target || target.length < 2) {
        return { ok: drawn.length >= 2 };
      }

      if (drawn.length < 2) {
        return { ok: false, reason: 'Drag smoothly along the stroke.' };
      }

      const startPt = target[0];
      const endPt = target[target.length - 1];
      const isShortDot = len < 16;
      const startTol = isShortDot ? 24 : 21;
      const endTol = isShortDot ? 26 : 25;
      const trackTol = 24;

      const firstFew = drawn.slice(0, Math.min(4, drawn.length));
      const minStartDist = Math.min(...firstFew.map((p) => dist(p, startPt)));
      if (minStartDist > startTol) {
        return {
          ok: false,
          reason: `Start near the glowing dot for stroke ${strokeIdx + 1}.`,
        };
      }

      if (isShortDot) {
        let onTrack = 0;
        for (const p of drawn) {
          const minD = Math.min(...target.map((tp) => dist(p, tp)));
          if (minD <= trackTol + 4) onTrack++;
        }
        if (onTrack / drawn.length >= 0.5) {
          return { ok: true };
        }
        return {
          ok: false,
          reason: `Draw the short stroke ${strokeIdx + 1} cleanly.`,
        };
      }

      const lastFew = drawn.slice(-Math.min(4, drawn.length));
      const minEndDist = Math.min(...lastFew.map((p) => dist(p, endPt)));

      let furthestIdx = 0;
      let onTrackCount = 0;
      const matchedIndices: number[] = [];

      for (const p of drawn) {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let j = 0; j < target.length; j++) {
          const d = dist(p, target[j]);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = j;
          }
        }
        if (bestDist <= trackTol) {
          onTrackCount++;
          matchedIndices.push(bestIdx);
          if (bestIdx <= furthestIdx + Math.ceil(target.length * 0.45)) {
            furthestIdx = Math.max(furthestIdx, bestIdx);
          }
        }
      }

      const onTrackRatio = onTrackCount / drawn.length;
      const progressRatio = furthestIdx / (target.length - 1);

      if (onTrackRatio < 0.52) {
        return {
          ok: false,
          reason: 'Follow along the path of the stroke closely.',
        };
      }

      if (matchedIndices.length >= 4) {
        const half = Math.floor(matchedIndices.length / 2);
        const avgFirst =
          matchedIndices.slice(0, half).reduce((a, b) => a + b, 0) / half;
        const avgSecond =
          matchedIndices.slice(half).reduce((a, b) => a + b, 0) /
          (matchedIndices.length - half);
        if (avgSecond + 1 < avgFirst) {
          return {
            ok: false,
            reason: 'Wrong direction — trace from the dot toward the arrow.',
          };
        }
      }

      if (minEndDist > endTol && progressRatio < 0.72) {
        return {
          ok: false,
          reason: 'Finish the stroke all the way to the end.',
        };
      }

      return { ok: true };
    },
    [sampledStrokes, strokeLengths]
  );

  const scheduleCanvasRedraw = useCallback(() => {
    if (rafDrawRef.current) return;
    rafDrawRef.current = requestAnimationFrame(() => {
      rafDrawRef.current = null;
      if (!isDrawingRef.current) return;
      renderLiveCanvas(livePointsRef.current, 'ink');
    });
  }, [renderLiveCanvas]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (currentStroke >= kanji.st.length) return;
    e.preventDefault();
    syncCanvasSize();
    if (soundEnabled) {
      unlockAudio();
    }

    if (missClearTimerRef.current) {
      window.clearTimeout(missClearTimerRef.current);
      missClearTimerRef.current = null;
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }

    if (speakOnFirstStroke && !spokenThisRoundRef.current) {
      spokenThisRoundRef.current = true;
      speakJapanese(getKanjiSpokenReading(kanji), soundEnabled);
    }

    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;
    const pt = toSvgCoords(e.clientX, e.clientY);
    livePointsRef.current = [pt];
    renderLiveCanvas(livePointsRef.current, 'ink');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current) return;
    if (
      activePointerIdRef.current !== null &&
      e.pointerId !== activePointerIdRef.current
    ) {
      return;
    }

    const native = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof native.getCoalescedEvents === 'function'
        ? native.getCoalescedEvents()
        : null;
    const events = coalesced && coalesced.length > 0 ? coalesced : [native];

    let changed = false;
    const pts = livePointsRef.current;

    for (const ev of events) {
      const pt = toSvgCoords(ev.clientX, ev.clientY);
      const prev = pts[pts.length - 1];
      if (!prev || dist(prev, pt) >= 0.75) {
        pts.push(pt);
        changed = true;
      }
    }

    if (changed) {
      scheduleCanvasRedraw();
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current) return;
    if (
      activePointerIdRef.current !== null &&
      e.pointerId !== activePointerIdRef.current
    ) {
      return;
    }
    isDrawingRef.current = false;
    activePointerIdRef.current = null;

    if (rafDrawRef.current) {
      cancelAnimationFrame(rafDrawRef.current);
      rafDrawRef.current = null;
    }

    const drawn = [...livePointsRef.current];
    livePointsRef.current = [];

    if (drawn.length < 2) {
      clearLiveCanvas();
      return;
    }

    const result = evaluateDrawnStroke(drawn, currentStroke);
    if (result.ok) {
      clearLiveCanvas();
      const snapped = currentStroke;
      setJustSnappedIdx(snapped);
      const nextStroke = currentStroke + 1;
      setCurrentStroke(nextStroke);
      onStrokeProgress?.(nextStroke, kanji.st.length);
      onStrokeSuccess?.(nextStroke, kanji.st.length);

      if (nextStroke >= kanji.st.length) {
        onCompleteKanji();
      }
    } else {
      setShakePad(true);
      renderLiveCanvas(drawn, 'retry');
      missClearTimerRef.current = window.setTimeout(() => {
        clearLiveCanvas();
        missClearTimerRef.current = null;
      }, 240);
      onMistake?.(
        result.reason ||
          `Try stroke ${currentStroke + 1} again from the glowing dot.`
      );
    }
  };

  const directionArrowPt = useMemo(() => {
    const pts = sampledStrokes[currentStroke];
    if (!pts || pts.length < 2) return null;
    const targetIdx = Math.min(
      pts.length - 1,
      Math.max(1, Math.floor(pts.length * 0.28))
    );
    const p0 = pts[0];
    const p1 = pts[targetIdx];
    const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
    return { x: p1.x, y: p1.y, angle };
  }, [sampledStrokes, currentStroke]);

  const showGuideDot = mode === 'trace' || showPeekHint;

  return (
    <div
      className={`w-full max-w-[360px] aspect-square surface-card rounded-2xl p-4 sm:p-5 border-2 relative overflow-hidden select-none transition-transform duration-150 ${
        shakePad ? 'translate-x-1.5 border-amber-400 dark:border-amber-500' : ''
      }`}
    >
      <svg className="sr-only" viewBox="0 0 109 109" aria-hidden="true">
        {kanji.st.map((d, i) => (
          <path
            key={`sampler-${i}`}
            ref={(el) => {
              hiddenPathRefs.current[i] = el;
            }}
            d={d}
          />
        ))}
      </svg>

      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className="relative w-full h-full touch-none cursor-crosshair rounded-xl bg-[#FFFDF9] dark:bg-[#22070A] border border-[#DDD2C0] dark:border-[#6E1821]"
      >
        <svg
          viewBox="0 0 109 109"
          className="w-full h-full pointer-events-none"
          role="img"
          aria-label={`Interactive writing practice pad for ${kanji.c}`}
        >
          {/* Calligraphy Paper Border & Crosshair Guide */}
          <rect
            x="1.5"
            y="1.5"
            width="106"
            height="106"
            rx="4"
            fill="none"
            className="stroke-[#C9BFA9] dark:stroke-[#7A1C26]"
            strokeWidth="0.6"
            opacity="0.55"
          />
          <line
            x1="54.5"
            y1="2"
            x2="54.5"
            y2="107"
            className="stroke-[#C9BFA9] dark:stroke-[#7A1C26]"
            strokeWidth="0.6"
            strokeDasharray="2.5 2.5"
            opacity="0.6"
          />
          <line
            x1="2"
            y1="54.5"
            x2="107"
            y2="54.5"
            className="stroke-[#C9BFA9] dark:stroke-[#7A1C26]"
            strokeWidth="0.6"
            strokeDasharray="2.5 2.5"
            opacity="0.6"
          />

          {/* Ghost Reference Paths */}
          {(mode === 'trace' || mode === 'faint' || showPeekHint) &&
            kanji.st.map((d, i) => {
              if (i < currentStroke) return null;
              const isCurrent = i === currentStroke;
              return (
                <path
                  key={`ghost-${i}`}
                  d={d}
                  fill="none"
                  className={
                    isCurrent && showGuideDot
                      ? 'stroke-[#3B82F6] dark:stroke-[#FB7185]/85'
                      : mode === 'faint'
                      ? 'stroke-[#D2C7B5] dark:stroke-[#5C151D]'
                      : 'stroke-[#E5DEC9] dark:stroke-[#4A1016]'
                  }
                  strokeWidth={isCurrent && showGuideDot ? '5.4' : '4.3'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={isCurrent && showGuideDot ? '3 3' : undefined}
                />
              );
            })}

          {/* Locked & Snapped Filled Strokes */}
          {kanji.st.map((d, i) => {
            if (i >= currentStroke) return null;
            const snappedNow = i === justSnappedIdx;
            return (
              <path
                key={`locked-${i}`}
                d={d}
                fill="none"
                stroke={snappedNow ? '#10B981' : undefined}
                className={
                  snappedNow
                    ? 'transition-all duration-300'
                    : 'stroke-[#181A1F] dark:stroke-[#FBF7F7] transition-colors duration-300'
                }
                strokeWidth={snappedNow ? '6.4' : '5.1'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Snap Burst Ring when stroke locks */}
          {justSnappedIdx >= 0 && strokeStarts[justSnappedIdx] && (
            <circle
              cx={strokeStarts[justSnappedIdx].x}
              cy={strokeStarts[justSnappedIdx].y}
              r="7.5"
              fill="none"
              stroke="#10B981"
              strokeWidth="1.4"
              opacity="0.7"
            />
          )}

          {/* Pulsing Start Dot & Direction Arrow */}
          {showGuideDot &&
            currentStroke < kanji.st.length &&
            strokeStarts[currentStroke] && (
              <g>
                <circle
                  cx={strokeStarts[currentStroke].x}
                  cy={strokeStarts[currentStroke].y}
                  r="5.6"
                  fill="#10B981"
                  opacity="0.28"
                >
                  <animate
                    attributeName="r"
                    values="4.2;7.4;4.2"
                    dur="1.4s"
                    repeatCount="indefinite"
                  />
                </circle>
                <circle
                  cx={strokeStarts[currentStroke].x}
                  cy={strokeStarts[currentStroke].y}
                  r="3.1"
                  fill="#10B981"
                />
                {directionArrowPt && (
                  <g
                    transform={`translate(${directionArrowPt.x}, ${directionArrowPt.y}) rotate(${directionArrowPt.angle})`}
                  >
                    <path
                      d="M -2.6 -2.2 L 2.2 0 L -2.6 2.2 Z"
                      className="fill-[#2563EB] dark:fill-[#FDA4AF]"
                      opacity="0.92"
                    />
                  </g>
                )}
              </g>
            )}

          {/* Stroke Number */}
          {mode === 'trace' &&
            currentStroke < kanji.st.length &&
            strokeStarts[currentStroke] && (
              <text
                x={Math.min(101, Math.max(7, strokeStarts[currentStroke].x - 7))}
                y={Math.min(103, Math.max(9, strokeStarts[currentStroke].y - 5))}
                className="fill-[#2563EB] dark:fill-[#FDA4AF]"
                fontSize="6.4"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {currentStroke + 1}
              </text>
            )}
        </svg>

        {/* Zero-Lag 60fps High-DPI Canvas Layer for Live Finger/Stylus/Mouse Ink */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-10 w-full h-full pointer-events-none"
        />
      </div>
    </div>
  );
};
