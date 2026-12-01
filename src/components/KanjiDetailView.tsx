import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eraser,
  Eye,
  EyeOff,
  Layers,
  Pause,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Undo2,
  Volume2,
} from 'lucide-react';
import { CompoundWord, JlptLevel, KanjiEntry } from '../types/kanji';
import { formatRomanUrduMeanings } from '../utils/i18n';
import { katakanaToHiragana, parseStrokeStart, toRomaji } from '../utils/kana';
import { getRadicalMeta } from '../utils/radicals';
import { speakJapanese, unlockAudio } from '../utils/sound';
import { KanjiVocabularySection } from './KanjiVocabularySection';

interface KanjiDetailViewProps {
  kanji: KanjiEntry;
  kanjiList: KanjiEntry[];
  isLearned: boolean;
  vocabList: CompoundWord[];
  customWords: CompoundWord[];
  onBackHome: (filterLevel?: 'ALL' | JlptLevel) => void;
  onToggleLearned: (kanjiChar: string) => void;
  onOpenRadicals: () => void;
  onOpenPractice: () => void;
  onOpenWord: (word: CompoundWord, allWords: CompoundWord[]) => void;
  onStartCombine: (kanjiChar: string) => void;
  onAddWordWithKanji: (kanjiChar: string) => void;
}

function easeBrush(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const KanjiDetailView: React.FC<KanjiDetailViewProps> = ({
  kanji,
  kanjiList,
  isLearned,
  vocabList,
  customWords,
  onBackHome,
  onToggleLearned,
  onOpenRadicals,
  onOpenPractice,
  onOpenWord,
  onStartCombine,
  onAddWordWithKanji,
}) => {
  const [stageMode, setStageMode] = useState<'animate' | 'practice'>('animate');
  const [speed, setSpeed] = useState<0.6 | 1 | 1.4>(1);
  const [showGuide, setShowGuide] = useState<boolean>(true);

  // Smooth rAF stroke animation state
  const [completedStrokes, setCompletedStrokes] = useState<number>(kanji.st.length);
  const [activeStrokeIndex, setActiveStrokeIndex] = useState<number>(-1);
  const [activeProgress, setActiveProgress] = useState<number>(0); // 0..1
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [penTip, setPenTip] = useState<{ x: number; y: number } | null>(null);
  const [pathLengths, setPathLengths] = useState<number[]>([]);

  const svgPathRefs = useRef<Array<SVGPathElement | null>>([]);
  const rafRef = useRef<number | null>(null);

  // Practice canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawnPaths, setDrawnPaths] = useState<Array<Array<{ x: number; y: number }>>>([]);
  const currentPathRef = useRef<Array<{ x: number; y: number }>>([]);

  const strokeStarts = useMemo(
    () => kanji.st.map((d) => parseStrokeStart(d)),
    [kanji.st]
  );

  const radicalMeta = useMemo(() => getRadicalMeta(kanji.rn), [kanji.rn]);

  const sameRadicalKanji = useMemo(() => {
    if (!kanji.rn) return [];
    return kanjiList.filter((k) => k.rn === kanji.rn);
  }, [kanji.rn, kanjiList]);

  // Measure actual SVG stroke lengths on mount/kanji/stageMode change
  useEffect(() => {
    const measured = kanji.st.map((_, idx) => {
      const el = svgPathRefs.current[idx];
      if (!el) return 100;
      try {
        return Math.max(12, el.getTotalLength());
      } catch {
        return 100;
      }
    });
    setPathLengths(measured);
  }, [kanji.c, kanji.st, stageMode]);

  // Reset and start calm auto-play when Kanji changes (respect reduced motion on auto-play)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setStageMode('animate');
    setDrawnPaths([]);
    if (prefersReduced) {
      setIsPlaying(false);
      setCompletedStrokes(kanji.st.length);
      setActiveStrokeIndex(-1);
      setActiveProgress(0);
      setPenTip(null);
      return;
    }

    setCompletedStrokes(0);
    setActiveStrokeIndex(0);
    setActiveProgress(0);
    setPenTip(null);

    const timer = window.setTimeout(() => {
      setIsPlaying(true);
    }, 180);
    return () => {
      window.clearTimeout(timer);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [kanji.c, kanji.st.length]);

  // Smooth 60fps requestAnimationFrame sequential SVG path stroke animation loop
  useEffect(() => {
    if (!isPlaying || stageMode !== 'animate') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    if (activeStrokeIndex < 0 || activeStrokeIndex >= kanji.st.length) {
      setIsPlaying(false);
      setActiveStrokeIndex(-1);
      setPenTip(null);
      return;
    }

    const totalLen = pathLengths[activeStrokeIndex] || 100;
    const strokeDurationMs = Math.max(850, Math.min(1850, totalLen * 11 + 520)) / speed;
    const liftPauseMs = 260 / speed;
    const initialProgress = Math.min(0.98, Math.max(0, activeProgress));

    let startTime: number | null = null;
    let pauseTimer: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) {
        startTime = now - initialProgress * strokeDurationMs;
      }
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / strokeDurationMs);
      const easedT = easeBrush(rawT);

      setActiveProgress(easedT);

      const pathEl = svgPathRefs.current[activeStrokeIndex];
      if (pathEl) {
        try {
          const pt = pathEl.getPointAtLength(easedT * totalLen);
          setPenTip({ x: pt.x, y: pt.y });
        } catch {
          // ignore
        }
      }

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPenTip(null);
        setCompletedStrokes(activeStrokeIndex + 1);
        if (activeStrokeIndex + 1 >= kanji.st.length) {
          setIsPlaying(false);
          setActiveStrokeIndex(-1);
          setActiveProgress(0);
        } else {
          pauseTimer = window.setTimeout(() => {
            setActiveStrokeIndex((idx) => idx + 1);
            setActiveProgress(0);
          }, liftPauseMs);
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (pauseTimer) window.clearTimeout(pauseTimer);
    };
  }, [isPlaying, activeStrokeIndex, kanji.st.length, pathLengths, speed, stageMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetW = Math.max(1, Math.round((rect.width || 380) * dpr));
    const targetH = Math.max(1, Math.round((rect.height || 380) * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width || 380, rect.height || 380);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = document.documentElement.classList.contains('dark')
      ? '#FBF7F7'
      : '#181A1F';
    ctx.lineWidth = 11;

    for (const path of drawnPaths) {
      if (path.length === 0) continue;
      ctx.beginPath();
      if (path.length === 1) {
        ctx.arc(path[0].x, path[0].y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        continue;
      }
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length - 1; i++) {
        const midX = (path[i].x + path[i + 1].x) / 2;
        const midY = (path[i].y + path[i + 1].y) / 2;
        ctx.quadraticCurveTo(path[i].x, path[i].y, midX, midY);
      }
      const last = path[path.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }, [drawnPaths, stageMode]);

  const handleReplay = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setStageMode('animate');
    setIsPlaying(false);
    setCompletedStrokes(0);
    setActiveStrokeIndex(0);
    setActiveProgress(0);
    setPenTip(null);
    window.setTimeout(() => setIsPlaying(true), 50);
  };

  const handleTogglePlayPause = () => {
    if (isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setIsPlaying(false);
      return;
    }
    setStageMode('animate');
    if (completedStrokes >= kanji.st.length || activeStrokeIndex < 0) {
      const startIdx = completedStrokes >= kanji.st.length ? 0 : completedStrokes;
      if (completedStrokes >= kanji.st.length) {
        setCompletedStrokes(0);
      }
      setActiveStrokeIndex(startIdx);
      setActiveProgress(0);
    }
    setIsPlaying(true);
  };

  const handleStepPrev = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    setActiveStrokeIndex(-1);
    setActiveProgress(0);
    setPenTip(null);
    setCompletedStrokes((c) => Math.max(0, c - 1));
  };

  const handleStepNext = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    setActiveStrokeIndex(-1);
    setActiveProgress(0);
    setPenTip(null);
    setCompletedStrokes((c) => Math.min(kanji.st.length, c + 1));
  };

  const getCanvasPoint = (e: PointerEvent | React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const redrawActiveCanvas = (activePath: Array<{ x: number; y: number }>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = canvas.width / Math.max(1, rect.width || 380);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width || 380, rect.height || 380);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = document.documentElement.classList.contains('dark')
      ? '#FBF7F7'
      : '#181A1F';
    ctx.lineWidth = 11;

    const allPaths = [...drawnPaths, activePath];
    for (const path of allPaths) {
      if (path.length === 0) continue;
      ctx.beginPath();
      if (path.length === 1) {
        ctx.arc(path[0].x, path[0].y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        continue;
      }
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length - 1; i++) {
        const midX = (path[i].x + path[i + 1].x) / 2;
        const midY = (path[i].y + path[i + 1].y) / 2;
        ctx.quadraticCurveTo(path[i].x, path[i].y, midX, midY);
      }
      const last = path[path.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    currentPathRef.current = [getCanvasPoint(e)];
    setIsDrawing(true);
    redrawActiveCanvas(currentPathRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const native = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof native.getCoalescedEvents === 'function'
        ? native.getCoalescedEvents()
        : null;
    const events = coalesced && coalesced.length > 0 ? coalesced : [native];
    for (const ev of events) {
      const pt = getCanvasPoint(ev);
      const prev = currentPathRef.current[currentPathRef.current.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
        currentPathRef.current.push(pt);
      }
    }
    redrawActiveCanvas(currentPathRef.current);
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (currentPathRef.current.length > 1) {
      setDrawnPaths((prev) => [...prev, currentPathRef.current]);
    }
    currentPathRef.current = [];
  };

  const primaryMeaning = kanji.m[0] || '';
  const romanUrduMeanings = useMemo(
    () => formatRomanUrduMeanings(kanji),
    [kanji]
  );
  const summaryReadings = [
    kanji.kun[0] ? toRomaji(kanji.kun[0]).replace(/\./g, '') : null,
    kanji.on[0] ? toRomaji(kanji.on[0]) : null,
  ]
    .filter(Boolean)
    .join(' / ');

  return (
    <div className="flex flex-col gap-10 pb-8">
      {/* Breadcrumb Navigation & Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav
          className="flex flex-wrap items-center gap-2 text-sm text-[#5B6472] dark:text-[#DFC2C5]"
          aria-label="Breadcrumb"
        >
          <button
            type="button"
            onClick={() => onBackHome('ALL')}
            className="inline-flex items-center gap-1.5 font-medium hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </button>
          <span className="text-[#8E96A4] dark:text-[#C7A4A8]">/</span>
          <button
            type="button"
            onClick={() => onBackHome('ALL')}
            className="hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            Kanji Dictionary
          </button>
          <span className="text-[#8E96A4] dark:text-[#C7A4A8]">/</span>
          <button
            type="button"
            onClick={() => onBackHome(kanji.l)}
            className="hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            JLPT {kanji.l} kanji
          </button>
          <span className="text-[#8E96A4] dark:text-[#C7A4A8]">/</span>
          <span className="text-[#181A1F] dark:text-[#FBF7F7] font-medium font-jp">
            {kanji.c} — {primaryMeaning}
          </span>
        </nav>

        <div className="inline-flex items-center p-1 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl">
          <button
            type="button"
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs cursor-default"
          >
            Strokes &amp; Readings
          </button>
          <button
            type="button"
            onClick={onOpenRadicals}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            Radicals
          </button>
          <button
            type="button"
            onClick={onOpenPractice}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            Practice
          </button>
        </div>
      </div>

      {/* Centered Kanji Hero */}
      <section className="flex flex-col items-center text-center gap-3.5 max-w-2xl mx-auto">
        <div className="font-jp text-[92px] sm:text-[108px] font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none select-text">
          {kanji.c}
        </div>
        <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold text-[#181A1F] dark:text-[#FBF7F7] tracking-tight">
          “{primaryMeaning}” Kanji
        </h1>
        {summaryReadings && (
          <p className="text-lg sm:text-xl font-medium text-[#5B6472] dark:text-[#DFC2C5]">
            {summaryReadings}
          </p>
        )}

        {/* Primary Status & Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onBackHome(kanji.l)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>JLPT {kanji.l}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLearned(kanji.c)}
            className={`inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              isLearned
                ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-[0_8px_20px_-4px_rgba(37,99,235,0.45)] dark:bg-gradient-to-r dark:from-[#F43F5E] dark:to-[#B91C1C] dark:hover:from-[#FB7185] dark:hover:to-[#DC2626] dark:shadow-[0_8px_20px_-4px_rgba(244,63,94,0.48)]'
                : 'surface-card text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13]'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>{isLearned ? 'Learned' : 'Mark as Learned'}</span>
          </button>
        </div>

        {/* Combine & Add Word Quick Links */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onStartCombine(kanji.c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Combine with another Kanji</span>
          </button>
          <button
            type="button"
            onClick={() => onAddWordWithKanji(kanji.c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Word with {kanji.c}</span>
          </button>
        </div>
      </section>

      {/* "How to write" Stroke Order Card (Natural 60fps Brush Animation) */}
      <section className="flex flex-col items-center gap-5 max-w-xl mx-auto w-full">
        <div className="flex flex-col items-center gap-2">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            How to write <span className="font-jp">{kanji.c}</span>
          </h2>
          <div className="inline-flex items-center p-1 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl">
            <button
              type="button"
              onClick={() => setStageMode('animate')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                stageMode === 'animate'
                  ? 'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs'
                  : 'text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7]'
              }`}
            >
              Stroke Order ({kanji.sc} strokes)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStageMode('practice');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                stageMode === 'practice'
                  ? 'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs'
                  : 'text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7]'
              }`}
            >
              <PenTool className="w-3 h-3" />
              <span>Practice Drawing</span>
            </button>
          </div>
        </div>

        {/* Onyomi & Kunyomi Audio Bar Above Writing Pad */}
        {(kanji.on.length > 0 || kanji.kun.length > 0) && (
          <div className="w-full max-w-[380px] surface-card rounded-2xl px-3.5 py-2.5 flex flex-col gap-1.5">
            {kanji.on.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FDA4AF] min-w-[3.25rem]">
                  Onyomi
                </span>
                {kanji.on.map((r) => {
                  const hira = katakanaToHiragana(r);
                  const rom = toRomaji(r);
                  return (
                    <button
                      key={`on-${r}`}
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        speakJapanese(hira, true);
                      }}
                      title={`Listen Onyomi: ${hira} (${rom})`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-xs transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#FDA4AF] shrink-0" />
                      <span className="font-jp font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                        {hira}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#5B6472] dark:text-[#DFC2C5]">
                        {rom}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {kanji.kun.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5] min-w-[3.25rem]">
                  Kunyomi
                </span>
                {kanji.kun.map((r) => {
                  const rom = toRomaji(r).replace(/\./g, '');
                  return (
                    <button
                      key={`kun-${r}`}
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        speakJapanese(r, true);
                      }}
                      title={`Listen Kunyomi: ${r} (${rom})`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-xs transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#FDA4AF] shrink-0" />
                      <span className="font-jp font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                        {r}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#5B6472] dark:text-[#DFC2C5]">
                        {rom}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Sculptural Soft Stroke Canvas Card */}
        <div className="w-full max-w-[380px] aspect-square surface-card rounded-2xl p-6 relative overflow-hidden select-none">
          {/* Subtle Crosshair Guide */}
          <svg
            viewBox="0 0 109 109"
            className="absolute inset-6 w-[calc(100%-3rem)] h-[calc(100%-3rem)] pointer-events-none opacity-45 dark:opacity-30"
            aria-hidden="true"
          >
            <line
              x1="54.5"
              y1="0"
              x2="54.5"
              y2="109"
              className="stroke-[#9CA3AF] dark:stroke-[#7A1C26]"
              strokeWidth="0.6"
              strokeDasharray="2.5 2.5"
            />
            <line
              x1="0"
              y1="54.5"
              x2="109"
              y2="54.5"
              className="stroke-[#9CA3AF] dark:stroke-[#7A1C26]"
              strokeWidth="0.6"
              strokeDasharray="2.5 2.5"
            />
          </svg>

          <svg
            viewBox="0 0 109 109"
            className="relative z-10 w-full h-full"
            role="img"
            aria-label={`Stroke order diagram for ${kanji.c}`}
          >
            {/* Ghost Reference Paths */}
            {(stageMode === 'animate' || showGuide) &&
              kanji.st.map((d, i) => (
                <path
                  key={`ghost-${i}`}
                  ref={(el) => {
                    svgPathRefs.current[i] = el;
                  }}
                  d={d}
                  fill="none"
                  className={
                    stageMode === 'practice'
                      ? 'stroke-[#D2C7B5] dark:stroke-[#5C151D]'
                      : 'stroke-[#E5DEC9] dark:stroke-[#4A1016]'
                  }
                  strokeWidth="4.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

            {/* Completed & Currently Drawing Strokes (Frame-by-Frame Sequential SVG Dashoffset) */}
            {stageMode === 'animate' &&
              kanji.st.map((d, i) => {
                const isDone = i < completedStrokes;
                const isCurrent = i === activeStrokeIndex && (isPlaying || activeProgress > 0);
                if (!isDone && !isCurrent) return null;

                const len = pathLengths[i] || 100;
                const dashOffset = isDone ? 0 : len * (1 - activeProgress);

                return (
                  <path
                    key={`drawn-${i}`}
                    d={d}
                    fill="none"
                    className={
                      isCurrent
                        ? 'stroke-[#2563EB] dark:stroke-[#FB7185]'
                        : 'stroke-[#181A1F] dark:stroke-[#FBF7F7]'
                    }
                    strokeWidth="4.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={isDone ? undefined : len}
                    strokeDashoffset={isDone ? undefined : dashOffset}
                  />
                );
              })}

            {/* Moving Brush Nib Indicator along the active stroke */}
            {stageMode === 'animate' && isPlaying && penTip && (
              <g transform={`translate(${penTip.x}, ${penTip.y})`}>
                <circle r="4.2" className="fill-[#2563EB] dark:fill-[#FB7185]" opacity="0.28" />
                <circle r="2.2" className="fill-[#2563EB] dark:fill-[#FB7185]" />
              </g>
            )}

            {/* Clean Stroke Number Labels */}
            {stageMode === 'animate' &&
              strokeStarts.map((pt, i) => {
                const isActiveOrDone =
                  i < completedStrokes || (i === activeStrokeIndex && isPlaying);
                return (
                  <text
                    key={`num-${i}`}
                    x={Math.min(102, Math.max(6, pt.x - 4.5))}
                    y={Math.min(104, Math.max(9, pt.y - 2.5))}
                    className={
                      isActiveOrDone
                        ? 'fill-[#2563EB] dark:fill-[#FDA4AF]'
                        : 'fill-[#8E96A4] dark:fill-[#C7A4A8]/70'
                    }
                    fontSize="5.8"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {i + 1}
                  </text>
                );
              })}
          </svg>

          {stageMode === 'practice' && (
            <canvas
              ref={canvasRef}
              width={380}
              height={380}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="absolute inset-0 z-20 w-full h-full touch-none cursor-crosshair"
            />
          )}
        </div>

        {/* Play/Pause, Replay, Step, Speed & Sequential Progress Indicator */}
        {stageMode === 'animate' ? (
          <div className="flex flex-col items-center gap-2.5 w-full max-w-[380px]">
            {/* Sequential Stroke Counter & Progress Track */}
            <div className="w-full flex items-center gap-3 px-1">
              <span className="text-xs font-mono-num font-semibold text-[#181A1F] dark:text-[#FBF7F7] whitespace-nowrap">
                Stroke{' '}
                {isPlaying && activeStrokeIndex >= 0
                  ? `${activeStrokeIndex + 1} / ${kanji.st.length}`
                  : activeStrokeIndex >= 0 && activeProgress > 0
                  ? `${activeStrokeIndex + 1} / ${kanji.st.length} (Paused)`
                  : `${completedStrokes} / ${kanji.st.length}`}
              </span>
              <div className="flex-1 h-1.5 bg-[#E5DAC8] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-[width] duration-150"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (((isPlaying || activeProgress > 0) && activeStrokeIndex >= 0
                          ? activeStrokeIndex + activeProgress
                          : completedStrokes) /
                          Math.max(1, kanji.st.length)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleStepPrev}
                aria-label="Previous stroke"
                className="p-2.5 text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(37,99,235,0.35)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-[#2C080C] dark:border dark:border-[#7A1C26]/80 dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay</span>
              </button>
              <button
                type="button"
                onClick={handleStepNext}
                aria-label="Next stroke"
                className="p-2.5 text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpeed((s) => (s === 0.6 ? 1 : s === 1 ? 1.4 : 0.6))
                }
                className="px-3 py-2.5 text-xs font-semibold font-mono-num text-[#5B6472] dark:text-[#DFC2C5] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                title="Change stroke speed"
              >
                {speed === 0.6 ? 'Slow 0.6x' : speed === 1 ? 'Natural 1x' : 'Brisk 1.4x'}
              </button>
            </div>
            <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5]">
              Follow the highlighted stroke sequence or step through stroke by stroke
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawnPaths((p) => p.slice(0, -1))}
              disabled={drawnPaths.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-40 rounded-xl transition-all duration-200 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawnPaths([])}
              disabled={drawnPaths.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-40 rounded-xl transition-all duration-200 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGuide((g) => !g)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
            >
              {showGuide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showGuide ? 'Guide On' : 'Guide Off'}</span>
            </button>
          </div>
        )}
      </section>

      {/* "Meaning and readings" — Sculptural Cards + Rectangular Radicals Card */}
      <section className="flex flex-col items-center gap-4 max-w-xl mx-auto w-full">
        <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7] text-center pb-1">
          Meaning and readings
        </h2>

        {/* Card 1: Meaning */}
        <div className="w-full surface-card rounded-2xl p-6 text-center flex flex-col gap-2">
          <span className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
            Meaning
          </span>
          <p className="text-xl sm:text-2xl font-medium text-[#181A1F] dark:text-[#FBF7F7] leading-snug">
            {kanji.m.join(', ')}
          </p>
          {romanUrduMeanings && (
            <div className="pt-2.5 mt-1 border-t border-[#DDD2C0] dark:border-[#6E1821] flex flex-col gap-1">
              <span className="text-xs font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                Roman Urdu
              </span>
              <p className="text-base sm:text-lg font-medium text-[#2563EB] dark:text-[#FDA4AF] leading-snug">
                {romanUrduMeanings}
              </p>
            </div>
          )}
        </div>

        {/* Card 2: Onyomi */}
        <div className="w-full surface-card rounded-2xl p-6 text-center flex flex-col gap-2.5">
          <span className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
            Onyomi (音読み)
          </span>
          {kanji.on.length > 0 ? (
            <div className="flex flex-col items-center gap-1.5">
              {kanji.on.map((reading, idx) => (
                <div key={idx} className="flex items-baseline justify-center gap-2.5">
                  <span className="font-jp text-xl font-medium text-[#181A1F] dark:text-[#FBF7F7]">
                    {katakanaToHiragana(reading)}
                  </span>
                  <span className="text-lg text-[#2563EB] dark:text-[#FDA4AF] font-medium">
                    {toRomaji(reading)}
                  </span>
                  <span className="font-jp text-xs text-[#8E96A4] dark:text-[#C7A4A8]">
                    ({reading})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-base text-[#8E96A4] dark:text-[#C7A4A8]">None</p>
          )}
          <span className="text-xs text-[#5B6472] dark:text-[#DFC2C5] pt-1">
            Chinese reading
          </span>
        </div>

        {/* Card 3: Kunyomi */}
        <div className="w-full surface-card rounded-2xl p-6 text-center flex flex-col gap-2.5">
          <span className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
            Kunyomi (訓読み)
          </span>
          {kanji.kun.length > 0 ? (
            <div className="flex flex-col items-center gap-1.5">
              {kanji.kun.map((reading, idx) => (
                <div key={idx} className="flex items-baseline justify-center gap-2.5">
                  <span className="font-jp text-xl font-medium text-[#181A1F] dark:text-[#FBF7F7]">
                    {reading}
                  </span>
                  <span className="text-lg text-[#2563EB] dark:text-[#FDA4AF] font-medium">
                    {toRomaji(reading)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-base text-[#8E96A4] dark:text-[#C7A4A8]">None</p>
          )}
          <span className="text-xs text-[#5B6472] dark:text-[#DFC2C5] pt-1">
            Japanese reading
          </span>
        </div>

        {/* Card 4: Rectangular "Radicals" Card right below Kunyomi — Opens Radicals Tab */}
        <button
          type="button"
          onClick={onOpenRadicals}
          className="w-full surface-card hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl px-6 py-4 flex items-center justify-between gap-4 transition-all duration-200 cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF] font-jp text-lg font-bold shrink-0">
              {radicalMeta ? radicalMeta.variant || radicalMeta.char : <Compass className="w-4 h-4" />}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-base font-semibold text-[#181A1F] dark:text-[#FBF7F7]">
                Radicals
              </span>
              {radicalMeta && (
                <span className="text-xs text-[#5B6472] dark:text-[#DFC2C5] truncate">
                  {radicalMeta.char}
                  {radicalMeta.variant ? ` (${radicalMeta.variant})` : ''} ·{' '}
                  {radicalMeta.meaning} · Visual concept &amp; memory trick
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5] shrink-0">
            <span className="font-mono-num">
              {sameRadicalKanji.length} N5–N3 Kanji
            </span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>
      </section>

      {/* Direct Home-Style Word Cards Formed With This Kanji */}
      <div className="max-w-5xl mx-auto w-full pt-2">
        <KanjiVocabularySection
          kanji={kanji}
          vocabList={vocabList}
          customWords={customWords}
          onOpenWord={onOpenWord}
        />
      </div>

      {/* Bottom Practice Writing CTA */}
      <section className="max-w-5xl mx-auto w-full">
        <button
          type="button"
          onClick={onOpenPractice}
          className="w-full surface-card hover:bg-white dark:hover:bg-[#3A0D13] rounded-2xl px-6 py-5 flex flex-wrap items-center justify-between gap-4 transition-all duration-200 cursor-pointer text-left"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#EEF4FF] dark:bg-[#2C080C] border border-[#BFDBFE] dark:border-[#6E1821] flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF] shrink-0">
              <PenTool className="w-6 h-6" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-lg font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                Practice Writing「<span className="font-jp">{kanji.c}</span>」
              </span>
              <span className="text-xs sm:text-sm text-[#5B6472] dark:text-[#DFC2C5]">
                Guided stroke-by-stroke tracing, auto-fill snap, and write-from-memory practice ({kanji.sc} strokes)
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 whitespace-nowrap shrink-0">
            <PenTool className="w-4 h-4" />
            <span>Start Practice</span>
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      </section>
    </div>
  );
};
