import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock,
  Eye,
  Lightbulb,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CompoundWord, KanjiEntry } from '../types/kanji';
import { formatRomanUrduMeanings } from '../utils/i18n';
import { katakanaToHiragana, toRomaji } from '../utils/kana';
import { AnyKanjiMeta } from '../utils/mnemonic';
import { buildKanjiVisualMnemonic } from '../utils/radicals';
import {
  getKanjiSpokenReading,
  playFanfare,
  playRetrySound,
  playSuccessChime,
  speakJapanese,
  unlockAudio,
} from '../utils/sound';
import {
  AnkiRating,
  formatNextReviewInterval,
  getDueLearnedKanji,
  getUpcomingLearnedKanji,
  previewAnkiIntervals,
  rateAnkiCard,
  SrsRecord,
} from '../utils/srs';

interface SrsReviewViewProps {
  kanjiList: KanjiEntry[];
  vocabList: CompoundWord[];
  customWords: CompoundWord[];
  learnedChars: string[];
  srsMap: Record<string, SrsRecord>;
  kanjiLookup: (ch: string) => AnyKanjiMeta | null;
  onRateAnkiCard: (kanjiChar: string, rating: AnkiRating) => void;
  onBackHome: () => void;
  onJumpToKanjiGrid: () => void;
  onInspectKanji: (kanjiChar: string) => void;
}

export const SrsReviewView: React.FC<SrsReviewViewProps> = ({
  kanjiList,
  vocabList,
  customWords,
  learnedChars,
  srsMap,
  kanjiLookup,
  onRateAnkiCard,
  onBackHome,
  onJumpToKanjiGrid,
  onInspectKanji,
}) => {
  const [screen, setScreen] = useState<'overview' | 'session' | 'summary'>('overview');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [queue, setQueue] = useState<KanjiEntry[]>([]);
  const [qIndex, setQIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [reviewedCount, setReviewedCount] = useState<number>(0);
  const [goodCount, setGoodCount] = useState<number>(0);
  const [sessionResults, setSessionResults] = useState<
    Array<{ kanji: KanjiEntry; label: string; good: boolean }>
  >([]);

  const learnedSet = useMemo(() => new Set(learnedChars), [learnedChars]);

  const learnedKanji = useMemo(
    () => kanjiList.filter((k) => learnedSet.has(k.c)),
    [kanjiList, learnedSet]
  );

  const dueKanji = useMemo(
    () => getDueLearnedKanji(kanjiList, learnedChars, srsMap),
    [kanjiList, learnedChars, srsMap]
  );

  const nextUpcoming = useMemo(
    () => getUpcomingLearnedKanji(kanjiList, learnedChars, srsMap)[0] || null,
    [kanjiList, learnedChars, srsMap]
  );

  const allWords = useMemo(
    () => [...customWords, ...vocabList],
    [customWords, vocabList]
  );

  const startSrsSession = (cards: KanjiEntry[]) => {
    if (cards.length === 0) return;
    unlockAudio();
    setQueue([...cards]);
    setQIndex(0);
    setIsFlipped(false);
    setReviewedCount(0);
    setGoodCount(0);
    setSessionResults([]);
    setScreen('session');
  };

  // Empty state: user hasn't ticked any Kanji yet
  if (learnedKanji.length === 0) {
    return (
      <div className="max-w-xl mx-auto w-full py-4 flex flex-col gap-5">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 self-start px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <section className="surface-card rounded-2xl p-8 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF]">
            <Check className="w-7 h-7" />
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            No Ticked Kanji for SRS Yet
          </h1>
          <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] max-w-md leading-relaxed">
            Your ticked (✓) Kanji appear here automatically using Spaced
            Repetition (SRS) when they are due for review. Tick any Kanji on
            the dictionary grid to start!
          </p>
          <button
            type="button"
            onClick={onJumpToKanjiGrid}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Browse &amp; Tick Kanji</span>
          </button>
        </section>
      </div>
    );
  }

  // Interactive SRS Session Screen (Due cards only)
  if (screen === 'session' && queue[qIndex]) {
    const current = queue[qIndex];
    const intervals = previewAnkiIntervals(srsMap[current.c]);
    const mn = buildKanjiVisualMnemonic(current, kanjiLookup, toRomaji);
    const cardWords = allWords
      .filter((w) => !/[～・]/.test(w.w) && w.w.includes(current.c))
      .slice(0, 4);
    const pct = Math.round((qIndex / Math.max(1, queue.length)) * 100);

    const handleRate = (rating: AnkiRating) => {
      const nextRec = rateAnkiCard(srsMap[current.c], rating);
      onRateAnkiCard(current.c, rating);
      const nextLabel = formatNextReviewInterval(nextRec);

      setReviewedCount((c) => c + 1);
      if (rating !== 'again') {
        setGoodCount((c) => c + 1);
        playSuccessChime(soundEnabled);
      } else {
        playRetrySound(soundEnabled);
      }

      setSessionResults((prev) => [
        ...prev.filter((item) => item.kanji.c !== current.c),
        { kanji: current, label: nextLabel, good: rating !== 'again' },
      ]);

      const nextQueue = rating === 'again' ? [...queue, current] : queue;
      if (rating === 'again') {
        setQueue(nextQueue);
      }

      if (qIndex + 1 >= nextQueue.length) {
        playFanfare(soundEnabled);
        setScreen('summary');
      } else {
        setQIndex((i) => i + 1);
        setIsFlipped(false);
      }
    };

    return (
      <div className="max-w-xl mx-auto w-full flex flex-col gap-5 pb-12">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScreen('overview')}
            aria-label="Back to Due Cards"
            className="p-2 rounded-xl bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex-1 h-3.5 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300"
              style={{ width: `${Math.max(6, pct)}%` }}
            />
          </div>

          <span className="text-xs font-mono-num font-bold text-[#5B6472] dark:text-[#DFC2C5] shrink-0">
            {qIndex + 1}/{queue.length}
          </span>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="p-2 rounded-xl bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#181A1F] dark:text-[#FBF7F7] shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] transition-all cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#FDA4AF]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#8E96A4] dark:text-[#C7A4A8]" />
            )}
          </button>
        </div>

        <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center gap-4">
          <div className="w-full flex items-center justify-between text-xs text-[#5B6472] dark:text-[#DFC2C5]">
            <span className="font-bold uppercase tracking-wider">
              SRS Review · JLPT {current.l}
              {srsMap[current.c]?.reps ? ` · Rep ${srsMap[current.c].reps}` : ' · New'}
            </span>
            <button
              type="button"
              onClick={() =>
                speakJapanese(getKanjiSpokenReading(current), soundEnabled)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FDA4AF] hover:bg-white dark:hover:bg-[#3A0D13] font-semibold transition-all cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen</span>
            </button>
          </div>

          <span className="font-jp text-8xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none py-2">
            {current.c}
          </span>

          {isFlipped && (
            <div className="w-full pt-4 border-t border-[#DDD2C0] dark:border-[#6E1821] flex flex-col gap-4 text-left">
              <div className="text-center flex flex-col gap-1">
                <div className="text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  {current.m.join(', ')}
                </div>
                {current.ur && current.ur.length > 0 && (
                  <div className="text-sm font-medium text-[#2563EB] dark:text-[#FDA4AF]">
                    {formatRomanUrduMeanings(current)}
                  </div>
                )}
                <div className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                  {current.kun.length > 0 && (
                    <span>
                      Kun: {current.kun[0]} ({toRomaji(current.kun[0]).replace(/\./g, '')})
                    </span>
                  )}
                  {current.kun.length > 0 && current.on.length > 0 && ' · '}
                  {current.on.length > 0 && (
                    <span>
                      On: {katakanaToHiragana(current.on[0])} ({toRomaji(current.on[0])})
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-amber-50/80 dark:bg-[#3A0C12] border border-amber-200/70 dark:border-[#FB7185]/35 p-3.5 text-xs text-amber-900 dark:text-[#FECDD3] flex items-start gap-2 leading-relaxed">
                <Lightbulb className="w-4 h-4 text-amber-500 dark:text-[#FDA4AF] shrink-0 mt-0.5" />
                <span>{mn.memoryTrick || mn.visualConcept}</span>
              </div>

              {cardWords.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Words With {current.c}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {cardWords.map((w) => (
                      <button
                        key={`${w.w}-${w.r}`}
                        type="button"
                        onClick={() => speakJapanese(w.r, soundEnabled)}
                        className="rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] p-2.5 text-left hover:border-[#3B82F6] dark:hover:border-[#FB7185] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-jp font-bold text-base text-[#181A1F] dark:text-[#FBF7F7]">
                            {w.w}
                          </span>
                          <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#FDA4AF] shrink-0" />
                        </div>
                        <div className="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] truncate">
                          {w.r} · {w.m[0]}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => onInspectKanji(current.c)}
                className="self-center inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF] hover:underline cursor-pointer"
              >
                <span>Open Stroke Order &amp; Full Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {!isFlipped ? (
          <button
            type="button"
            onClick={() => {
              setIsFlipped(true);
              speakJapanese(getKanjiSpokenReading(current), soundEnabled);
            }}
            className="w-full py-4 rounded-2xl text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all cursor-pointer"
          >
            Show Answer
          </button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                {
                  id: 'again',
                  label: 'Again',
                  cls: 'bg-red-50 hover:bg-red-100 dark:bg-[#4C0A12] dark:hover:bg-[#640D14] text-red-700 dark:text-rose-200 border-red-300 dark:border-[#FB7185]/45',
                },
                {
                  id: 'hard',
                  label: 'Hard',
                  cls: 'bg-amber-50 hover:bg-amber-100 dark:bg-[#3A0C12] dark:hover:bg-[#4A1016] text-amber-800 dark:text-[#FDA4AF] border-amber-300 dark:border-[#7A1C26]',
                },
                {
                  id: 'good',
                  label: 'Good',
                  cls: 'bg-[#EEF4FF] hover:bg-[#E0ECFF] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] text-[#1D4ED8] dark:text-white border-[#93C5FD] dark:border-[#FB7185]',
                },
                {
                  id: 'easy',
                  label: 'Easy',
                  cls: 'bg-[#F7F1E7] hover:bg-white dark:bg-[#25080B] dark:hover:bg-[#3A0D13] text-[#181A1F] dark:text-[#FBF7F7] border-[#DDD2C0] dark:border-[#6E1821]',
                },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleRate(btn.id)}
                className={`rounded-xl border py-3 px-2 flex flex-col items-center gap-0.5 transition-all cursor-pointer active:scale-[0.98] ${btn.cls}`}
              >
                <span className="text-xs sm:text-sm font-bold">{btn.label}</span>
                <span className="text-[11px] font-mono-num opacity-80">
                  {intervals[btn.id]}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // SRS Session Complete Summary
  if (screen === 'summary') {
    const accuracyPct =
      reviewedCount > 0 ? Math.round((goodCount / reviewedCount) * 100) : 100;

    return (
      <div className="max-w-lg mx-auto w-full py-4 flex flex-col gap-5">
        <section className="surface-card rounded-2xl p-7 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF]">
            <Award className="w-9 h-9" />
          </div>
          <h1 className="font-serif-editorial text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            SRS Review Complete!
          </h1>
          <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">
            Shabash! Aapke reviewed Kanji agle spaced repetition din par
            automatically wapas aayenge.
          </p>

          <div className="grid grid-cols-2 gap-3 w-full pt-1">
            <div className="rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] p-3.5">
              <div className="text-[11px] font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                Cards Reviewed
              </div>
              <div className="text-2xl font-bold font-mono-num text-[#181A1F] dark:text-[#FBF7F7]">
                {reviewedCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 p-3.5">
              <div className="text-[11px] font-semibold text-[#2563EB] dark:text-[#FDA4AF]">
                Recall Accuracy
              </div>
              <div className="text-2xl font-bold font-mono-num text-[#2563EB] dark:text-[#FDA4AF]">
                {accuracyPct}%
              </div>
            </div>
          </div>

          {sessionResults.length > 0 && (
            <div className="w-full text-left pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5] mb-2">
                Next Scheduled Review
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {sessionResults.map((res) => (
                  <button
                    key={res.kanji.c}
                    type="button"
                    onClick={() => onInspectKanji(res.kanji.c)}
                    className={`rounded-xl border p-2.5 flex items-center gap-2 text-left transition-all cursor-pointer ${
                      res.good
                        ? 'bg-[#EEF4FF] dark:bg-[#640D14]/55 border-[#BFDBFE] dark:border-[#FB7185]/40 hover:bg-[#E2ECFF] dark:hover:bg-[#7A121C]'
                        : 'bg-amber-50 dark:bg-[#3A0C12] border-amber-200 dark:border-[#FB7185]/40 hover:bg-amber-100 dark:hover:bg-[#4A1016]'
                    }`}
                  >
                    <span className="font-jp text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      {res.kanji.c}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-semibold text-[#181A1F] dark:text-[#FBF7F7] truncate">
                        {res.kanji.m[0]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#5B6472] dark:text-[#DFC2C5]">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{res.label}</span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => setScreen('overview')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all cursor-pointer"
            >
              <span>Done</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all cursor-pointer"
            >
              <span>Back Home</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // OVERVIEW: Show ONLY cards that are currently due for review!
  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6 pb-12">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-all cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#FDA4AF]" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-[#8E96A4]" />
          )}
          <span>{soundEnabled ? 'Audio On' : 'Audio Off'}</span>
        </button>
      </div>

      <section className="surface-card rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#FDA4AF]">
              Spaced Repetition · Due Today
            </span>
            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7] mt-0.5">
              Review SRS ({dueKanji.length})
            </h1>
            <p className="text-xs sm:text-sm text-[#5B6472] dark:text-[#DFC2C5] mt-1">
              {dueKanji.length > 0
                ? 'Only the ticked Kanji due for review right now appear here.'
                : 'No cards due right now — newly ticked cards appear tomorrow morning (Anki 4 AM cycle) and reviewed cards return on schedule.'}
            </p>
          </div>

          {dueKanji.length > 0 && (
            <button
              type="button"
              onClick={() => startSrsSession(dueKanji)}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Review ({dueKanji.length})</span>
            </button>
          )}
        </div>

        {dueKanji.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dueKanji.map((k) => {
              const rec = srsMap[k.c];
              return (
                <div
                  key={k.c}
                  className="kanji-card-glow rounded-2xl border p-4 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      startSrsSession([k, ...dueKanji.filter((x) => x.c !== k.c)])
                    }
                    className="flex items-center gap-3.5 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span className="font-jp text-4xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none shrink-0">
                      {k.c}
                    </span>
                    <div className="flex flex-col min-w-0 gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#181A1F] dark:text-[#FBF7F7] truncate capitalize">
                          {k.m.slice(0, 2).join(', ')}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#2563EB]/15 dark:bg-[#FB7185]/20 text-[#1D4ED8] dark:text-[#FECDD3] shrink-0">
                          {k.l}
                        </span>
                      </div>
                      {k.ur && k.ur.length > 0 && (
                        <span className="text-xs text-[#2563EB] dark:text-[#FDA4AF] truncate">
                          {formatRomanUrduMeanings(k, 2)}
                        </span>
                      )}
                      <span className="text-[11px] font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">
                        {rec && rec.reps > 0
                          ? `Rep ${rec.reps} · Due Today`
                          : 'New · Due Today'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onInspectKanji(k.c)}
                    title={`Inspect ${k.c} strokes`}
                    aria-label={`Inspect ${k.c}`}
                    className="p-2 rounded-xl bg-[#FFFDF9]/90 dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] hover:border-[#3B82F6] dark:hover:border-[#FB7185] transition-colors cursor-pointer shrink-0"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF]">
              <Check className="w-7 h-7" />
            </div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
              All Caught Up for Today!
            </h2>
            <p className="text-xs sm:text-sm text-[#5B6472] dark:text-[#DFC2C5] max-w-md">
              {nextUpcoming
                ? `Aapne aaj ke sab cards review kar liye hain. Agla review ${formatNextReviewInterval(
                    srsMap[nextUpcoming.c]
                  )} aayega.`
                : 'Aaj koi Kanji review ke liye due nahi hai.'}
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="mt-1 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all cursor-pointer"
            >
              <span>Back to Dictionary</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
