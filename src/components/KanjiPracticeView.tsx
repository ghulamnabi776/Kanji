import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Eye,
  Heart,
  Lightbulb,
  PenTool,
  Repeat,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JlptLevel, KanjiEntry } from '../types/kanji';
import { formatRomanUrduMeanings } from '../utils/i18n';
import { katakanaToHiragana, toRomaji } from '../utils/kana';
import {
  getKanjiSpokenReading,
  playFanfare,
  playSuccessChime,
  speakJapanese,
  unlockAudio,
} from '../utils/sound';
import { GuidedStrokePad } from './GuidedStrokePad';

interface KanjiPracticeViewProps {
  kanji: KanjiEntry;
  kanjiList: KanjiEntry[];
  isLearned: boolean;
  onToggleLearned: (kanjiChar: string) => void;
  onBackToKanji: () => void;
  onOpenRadicals: () => void;
  onBackHome: (filterLevel?: 'ALL' | JlptLevel) => void;
  onSelectKanjiPractice: (kanjiChar: string) => void;
}

type PracticeStage = 1 | 2 | 3;

const STAGE_META: Record<
  PracticeStage,
  {
    title: string;
    subtitle: string;
    romanTip: string;
    mode: 'trace' | 'faint' | 'blank';
  }
> = {
  1: {
    title: 'Step 1 · Guided Trace',
    subtitle: 'Start at the pulsing dot and follow the arrow to fill each stroke',
    romanTip:
      'Pehla step: Har stroke ko glowing dot se shuru karke teer ke saath trace karein.',
    mode: 'trace',
  },
  2: {
    title: 'Step 2 · Faded Memory',
    subtitle: 'Faint outline only — recall the stroke order yourself',
    romanTip:
      'Doosra step: Halka saaya reh gaya hai, ab khud sahi tarteeb se strokes likhein.',
    mode: 'faint',
  },
  3: {
    title: 'Step 3 · Write From Memory',
    subtitle: 'Blank canvas! Write the Kanji completely from memory',
    romanTip:
      'Teesra step: Ab bina dekhe zehan se poori Kanji likh kar yaad pakki karein!',
    mode: 'blank',
  },
};

export const KanjiPracticeView: React.FC<KanjiPracticeViewProps> = ({
  kanji,
  kanjiList,
  isLearned,
  onToggleLearned,
  onBackToKanji,
  onOpenRadicals,
  onBackHome,
  onSelectKanjiPractice,
}) => {
  const [stage, setStage] = useState<PracticeStage>(1);
  const [currentStroke, setCurrentStroke] = useState<number>(0);
  const [roundsCompleted, setRoundsCompleted] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [mistakes, setMistakes] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showPeekHint, setShowPeekHint] = useState<boolean>(false);
  const [resetCounter, setResetCounter] = useState<number>(0);
  const loopTimerRef = useRef<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'idle' | 'good' | 'retry';
    text: string;
  }>({
    type: 'idle',
    text: 'Start at the glowing dot and trace along the highlighted stroke.',
  });

  const clearPendingLoop = () => {
    if (loopTimerRef.current) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  };

  useEffect(() => {
    clearPendingLoop();
    setStage(1);
    setCurrentStroke(0);
    setRoundsCompleted(0);
    setIsCompleted(false);
    setMistakes(0);
    setShowPeekHint(false);
    setResetCounter((c) => c + 1);
    setFeedback({
      type: 'idle',
      text: 'Start at the glowing dot and trace along the highlighted stroke.',
    });
    return () => clearPendingLoop();
  }, [kanji.c]);

  const handleStageComplete = () => {
    clearPendingLoop();
    if (stage < 3) {
      const nextStage = (stage + 1) as PracticeStage;
      playSuccessChime(soundEnabled);
      speakJapanese(getKanjiSpokenReading(kanji), soundEnabled);
      setFeedback({
        type: 'good',
        text: `Great! Moving to ${STAGE_META[nextStage].title}!`,
      });
      loopTimerRef.current = window.setTimeout(() => {
        setStage(nextStage);
        setCurrentStroke(0);
        setShowPeekHint(false);
        setResetCounter((c) => c + 1);
        loopTimerRef.current = null;
      }, 650);
    } else {
      const nextRound = roundsCompleted + 1;
      setRoundsCompleted(nextRound);
      playFanfare(soundEnabled);
      speakJapanese(getKanjiSpokenReading(kanji), soundEnabled);
      setFeedback({
        type: 'good',
        text: `Shabash! Round ${nextRound} mukammal! Repeating from Step 1 — click "End Practice" when you want to stop.`,
      });
      loopTimerRef.current = window.setTimeout(() => {
        setStage(1);
        setCurrentStroke(0);
        setShowPeekHint(false);
        setResetCounter((c) => c + 1);
        loopTimerRef.current = null;
      }, 850);
    }
  };

  const handleEndPractice = () => {
    clearPendingLoop();
    playFanfare(soundEnabled);
    setIsCompleted(true);
    setFeedback({
      type: 'good',
      text:
        roundsCompleted > 0
          ? `Shabash! You completed ${roundsCompleted} full ${
              roundsCompleted === 1 ? 'round' : 'rounds'
            } for 「${kanji.c}」!`
          : `Practice finished for 「${kanji.c}」.`,
    });
  };

  const handleRestartAll = () => {
    clearPendingLoop();
    setStage(1);
    setCurrentStroke(0);
    setRoundsCompleted(0);
    setIsCompleted(false);
    setMistakes(0);
    setShowPeekHint(false);
    setResetCounter((c) => c + 1);
    setFeedback({
      type: 'idle',
      text: 'Start at the glowing dot and trace along the highlighted stroke.',
    });
  };

  const handleSelectStage = (s: PracticeStage) => {
    clearPendingLoop();
    setStage(s);
    setCurrentStroke(0);
    setIsCompleted(false);
    setShowPeekHint(false);
    setResetCounter((c) => c + 1);
    setFeedback({
      type: 'idle',
      text: STAGE_META[s].subtitle,
    });
  };

  const totalSteps = Math.max(1, kanji.st.length * 3);
  const completedSteps = isCompleted
    ? totalSteps
    : (stage - 1) * kanji.st.length + currentStroke;
  const progressPct = Math.round((completedSteps / totalSteps) * 100);
  const romanUrduSummary = formatRomanUrduMeanings(kanji, 2);

  const currentIdx = kanjiList.findIndex((k) => k.c === kanji.c);
  const nextKanji =
    currentIdx >= 0 && currentIdx + 1 < kanjiList.length
      ? kanjiList[currentIdx + 1]
      : kanjiList[0];

  return (
    <div className="flex flex-col gap-7 pb-10">
      {/* Breadcrumb & Top Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav
          className="flex flex-wrap items-center gap-2 text-sm text-[#5B6472] dark:text-[#DFC2C5]"
          aria-label="Breadcrumb"
        >
          <button
            type="button"
            onClick={onBackToKanji}
            className="inline-flex items-center gap-1.5 font-medium hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {kanji.c}</span>
          </button>
          <span className="text-[#8E96A4] dark:text-[#C7A4A8]">/</span>
          <button
            type="button"
            onClick={() => onBackHome('ALL')}
            className="hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            Home
          </button>
          <span className="text-[#8E96A4] dark:text-[#C7A4A8]">/</span>
          <span className="text-[#181A1F] dark:text-[#FBF7F7] font-medium">
            Writing Practice
          </span>
        </nav>

        <div className="inline-flex items-center p-1 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl">
          <button
            type="button"
            onClick={onBackToKanji}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs cursor-default"
          >
            <PenTool className="w-3.5 h-3.5 text-[#2563EB] dark:text-white" />
            <span>Practice</span>
          </button>
        </div>
      </div>

      {/* Top Progress & Sound Toggle */}
      <div className="max-w-xl mx-auto w-full flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex-1 h-4 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300 ease-out relative"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            >
              <div className="absolute inset-x-2 top-0.5 h-1 bg-white/30 rounded-full" />
            </div>
          </div>
          <span className="text-xs font-mono-num font-bold text-[#5B6472] dark:text-[#DFC2C5] shrink-0">
            {progressPct}%
          </span>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FDA4AF] text-xs font-mono-num font-bold shrink-0"
            title="Completed 3-step practice cycles"
          >
            <Repeat className="w-3 h-3" />
            <span>Round {roundsCompleted + (isCompleted ? 0 : 1)}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              if (!soundEnabled) unlockAudio();
              setSoundEnabled((s) => !s);
            }}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Sound & Voice On' : 'Sound & Voice Muted'}
            className="p-2 rounded-xl bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#181A1F] dark:text-[#FBF7F7] shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] transition-all duration-200 cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#FDA4AF]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#8E96A4] dark:text-[#C7A4A8]" />
            )}
          </button>
        </div>

        {/* 3 Stage Selector Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as PracticeStage[]).map((s) => {
            const active = stage === s && !isCompleted;
            const done = isCompleted || stage > s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => handleSelectStage(s)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[#181A1F] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white border-[#181A1F] dark:border-[#FB7185]/60 shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.45)]'
                    : done
                    ? 'bg-[#EEF4FF] dark:bg-[#640D14]/65 border-[#BFDBFE] dark:border-[#FB7185]/45 text-[#2563EB] dark:text-[#FECDD3]'
                    : 'bg-[#FFFDF9] dark:bg-[#25080B] border-[#DDD2C0] dark:border-[#6E1821] text-[#5B6472] dark:text-[#DFC2C5] hover:bg-white dark:hover:bg-[#3A0D13]'
                }`}
              >
                {done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>
                  {s === 1 ? '1. Trace' : s === 2 ? '2. Faint' : '3. Memory'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt Banner with Onyomi / Kunyomi Voice Pronunciation */}
      <section className="max-w-xl mx-auto w-full surface-card rounded-2xl px-5 py-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex items-center justify-center font-jp text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7] shrink-0">
              {stage === 3 && !isCompleted && !showPeekHint ? '?' : kanji.c}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                {STAGE_META[stage].title} · JLPT {kanji.l}
              </span>
              <h1 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                Write “{kanji.m[0]}”
              </h1>
              {romanUrduSummary && (
                <span className="text-xs font-medium text-[#2563EB] dark:text-[#FDA4AF]">
                  {romanUrduSummary}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                speakJapanese(getKanjiSpokenReading(kanji), true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181A1F] dark:text-[#FDA4AF] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
              title="Listen to pronunciation"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Speak</span>
            </button>
            <span className="text-xs font-mono-num font-bold text-[#5B6472] dark:text-[#DFC2C5]">
              Stroke {Math.min(currentStroke + 1, kanji.st.length)}/{kanji.st.length}
            </span>
          </div>
        </div>

        {(kanji.on.length > 0 || kanji.kun.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#DDD2C0]/80 dark:border-[#6E1821]/80">
            {kanji.on.map((r) => {
              const hira = katakanaToHiragana(r);
              const rom = toRomaji(r);
              return (
                <button
                  key={`prac-on-${r}`}
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    speakJapanese(hira, true);
                  }}
                  title={`Listen Onyomi: ${hira} (${rom})`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-xs transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#FDA4AF] shrink-0" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FDA4AF]">
                    On
                  </span>
                  <span className="font-jp font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                    {hira}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#5B6472] dark:text-[#DFC2C5]">
                    {rom}
                  </span>
                </button>
              );
            })}
            {kanji.kun.map((r) => {
              const rom = toRomaji(r).replace(/\./g, '');
              return (
                <button
                  key={`prac-kun-${r}`}
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    speakJapanese(r, true);
                  }}
                  title={`Listen Kunyomi: ${r} (${rom})`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-xs transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#FDA4AF] shrink-0" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Kun
                  </span>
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
      </section>

      {/* Main Writing Pad or Completion Card */}
      {isCompleted ? (
        <section className="max-w-md mx-auto w-full surface-card rounded-2xl p-8 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF]">
            <Award className="w-9 h-9" />
          </div>
          <div className="font-jp text-7xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none">
            {kanji.c}
          </div>
          <h2 className="font-serif-editorial text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            Practice Session Ended
          </h2>
          <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">
            Shabash! Aapne “{kanji.m[0]}” ({kanji.c}) ke{' '}
            <strong className="text-[#181A1F] dark:text-[#FBF7F7]">{roundsCompleted}</strong>{' '}
            {roundsCompleted === 1 ? 'round' : 'rounds'} ({kanji.st.length}{' '}
            strokes per stage) practice kiye
            {mistakes === 0 ? ' — 100% clean!' : ` (${mistakes} retries).`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => onToggleLearned(kanji.c)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
                isLearned
                  ? 'bg-[#2563EB] text-white dark:bg-gradient-to-r dark:from-[#F43F5E] dark:to-[#B91C1C]'
                  : 'bg-[#181A1F] text-white hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626]'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isLearned ? 'Marked as Learned' : 'Mark as Learned'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestartAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Practice Again</span>
            </button>
          </div>

          {nextKanji && nextKanji.c !== kanji.c && (
            <button
              type="button"
              onClick={() => onSelectKanjiPractice(nextKanji.c)}
              className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl transition-all duration-200 cursor-pointer"
            >
              <span>
                Next Kanji: <strong className="font-jp">{nextKanji.c}</strong> (
                {nextKanji.m[0]})
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </section>
      ) : (
        <section className="flex flex-col items-center gap-4 max-w-md mx-auto w-full">
          <GuidedStrokePad
            kanji={kanji}
            mode={STAGE_META[stage].mode}
            showPeekHint={showPeekHint}
            soundEnabled={soundEnabled}
            speakOnFirstStroke={false}
            resetSignal={resetCounter}
            onStrokeProgress={(done) => setCurrentStroke(done)}
            onStrokeSuccess={(done, total) => {
              setShowPeekHint(false);
              if (done < total) {
                setFeedback({
                  type: 'good',
                  text: `Nice! Stroke ${done}/${total} locked in.`,
                });
              }
            }}
            onMistake={(reason) => {
              setMistakes((m) => m + 1);
              setFeedback({
                type: 'retry',
                text: reason,
              });
            }}
            onCompleteKanji={handleStageComplete}
          />

          {/* Live Feedback Banner */}
          <div
            className={`w-full rounded-xl px-4 py-3 text-sm font-medium border flex items-center gap-2.5 transition-all duration-200 ${
              feedback.type === 'good'
                ? 'bg-[#EEF4FF] dark:bg-[#640D14]/65 border-[#BFDBFE] dark:border-[#FB7185]/45 text-[#1D4ED8] dark:text-[#FECDD3]'
                : feedback.type === 'retry'
                ? 'bg-amber-50 dark:bg-[#3A0C12] border-amber-200 dark:border-[#FB7185]/45 text-amber-800 dark:text-[#FDA4AF]'
                : 'surface-card text-[#5B6472] dark:text-[#DFC2C5]'
            }`}
          >
            {feedback.type === 'good' ? (
              <Sparkles className="w-4 h-4 shrink-0 text-[#2563EB] dark:text-[#FDA4AF]" />
            ) : feedback.type === 'retry' ? (
              <Heart className="w-4 h-4 shrink-0 text-amber-600 dark:text-[#FB7185]" />
            ) : (
              <PenTool className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {stage > 1 && (
              <button
                type="button"
                onClick={() => setShowPeekHint((h) => !h)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showPeekHint ? 'Hide Guide' : 'Peek Next Stroke'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestartAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={handleEndPractice}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>End Practice</span>
            </button>
          </div>
        </section>
      )}

      {/* Roman Urdu Memorization Helper */}
      <section className="max-w-xl mx-auto w-full surface-card rounded-2xl p-5 flex items-start gap-3">
        <Lightbulb className="w-5 h-5 text-amber-500 dark:text-[#FDA4AF] shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-amber-600 dark:text-[#FDA4AF]">
            Practice Tip (Roman Urdu)
          </span>
          <p className="text-sm text-[#181A1F] dark:text-[#FBF7F7] leading-relaxed">
            {STAGE_META[stage].romanTip} Har stroke green snap ke saath lock
            hoti jayegi, aur poori Kanji likhne par ek baar clear sound aur
            reading aayegi!
          </p>
        </div>
      </section>
    </div>
  );
};
