import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock,
  Eye,
  Flame,
  Headphones,
  Heart,
  Layers,
  Lightbulb,
  PenTool,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CompoundWord, KanjiEntry } from '../types/kanji';
import { formatRomanUrduMeanings } from '../utils/i18n';
import { extractKanjiChars, katakanaToHiragana, toRomaji } from '../utils/kana';
import { AnyKanjiMeta, buildConceptualStory } from '../utils/mnemonic';
import { buildKanjiVisualMnemonic } from '../utils/radicals';
import {
  getKanjiSpokenReading,
  playFanfare,
  playRetrySound,
  playSuccessChime,
  playTapSound,
  speakJapanese,
  unlockAudio,
} from '../utils/sound';
import {
  AnkiRating,
  formatNextReviewInterval,
  getDueLearnedKanji,
  pickSimilarDistractors,
  previewAnkiIntervals,
  rateAnkiCard,
  SrsRecord,
} from '../utils/srs';
import { GuidedStrokePad } from './GuidedStrokePad';

interface HomePracticeViewProps {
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

type PracticeMode = 'anki' | 'duolingo' | 'words' | 'quiz' | 'writing';
type DeckSource = 'due_all' | 'random' | 'selected';
type AnkiDirection = 'kanji_front' | 'meaning_front';

type SessionQuestion =
  | {
      id: string;
      kind: 'anki_card';
      kanji: KanjiEntry;
      words: CompoundWord[];
    }
  | {
      id: string;
      kind: 'duo_tile_word';
      word: CompoundWord;
      kanji: KanjiEntry;
      targetChars: string[];
      tileBank: Array<{ id: string; ch: string }>;
    }
  | {
      id: string;
      kind: 'duo_match_pairs';
      kanji: KanjiEntry;
      pairs: Array<{ char: string; label: string; kanji: KanjiEntry }>;
      rightItems: Array<{ char: string; label: string }>;
    }
  | {
      id: string;
      kind: 'choose_kanji' | 'choose_reading' | 'listen_pick';
      kanji: KanjiEntry;
      options: KanjiEntry[];
    }
  | {
      id: string;
      kind: 'word_meaning';
      word: CompoundWord;
      kanji: KanjiEntry;
      optionWords: CompoundWord[];
    }
  | {
      id: string;
      kind: 'word_fill';
      word: CompoundWord;
      kanji: KanjiEntry;
      masked: string;
      options: KanjiEntry[];
    }
  | {
      id: string;
      kind: 'write_kanji';
      kanji: KanjiEntry;
    };

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getReadingLabel(k: KanjiEntry): string {
  const kun = k.kun[0] ? toRomaji(k.kun[0]).replace(/\./g, '') : '';
  const on = k.on[0] ? toRomaji(k.on[0]) : '';
  return [kun, on].filter(Boolean).slice(0, 2).join(' / ');
}

function getKanaLabel(k: KanjiEntry): string {
  if (k.kun[0]) return k.kun[0].replace(/\./g, '');
  if (k.on[0]) return katakanaToHiragana(k.on[0]);
  return '';
}

export const HomePracticeView: React.FC<HomePracticeViewProps> = ({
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
  const [screen, setScreen] = useState<'lobby' | 'session' | 'summary'>('lobby');
  const [mode, setMode] = useState<PracticeMode>('anki');
  const [deckSource, setDeckSource] = useState<DeckSource>('due_all');
  const [randomCount, setRandomCount] = useState<number>(8);
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [ankiDirection, setAnkiDirection] = useState<AnkiDirection>('kanji_front');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [writeGuideMode, setWriteGuideMode] = useState<'faint' | 'blank'>('faint');

  // Active Session state
  const [queue, setQueue] = useState<SessionQuestion[]>([]);
  const [qIndex, setQIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [checkedState, setCheckedState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [writeMistakes, setWriteMistakes] = useState<number>(0);
  const [showWritePeek, setShowWritePeek] = useState<boolean>(false);
  const [showWriteTrick, setShowWriteTrick] = useState<boolean>(false);
  const [writeStatusText, setWriteStatusText] = useState<string>(
    'Trace or write the Kanji strokes in order.'
  );
  const [resetPadCounter, setResetPadCounter] = useState<number>(0);

  // Duolingo-specific interactive state
  const [duoHearts, setDuoHearts] = useState<number>(5);
  const [duoXp, setDuoXp] = useState<number>(0);
  const [duoStreak, setDuoStreak] = useState<number>(0);
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([]);
  const [matchLeftSel, setMatchLeftSel] = useState<string | null>(null);
  const [matchedChars, setMatchedChars] = useState<string[]>([]);
  const [matchWrongFlash, setMatchWrongFlash] = useState<{
    left: string;
    right: string;
  } | null>(null);

  // Summary Stats
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [sessionSummaryItems, setSessionSummaryItems] = useState<
    Array<{ kanji: KanjiEntry; label: string; good: boolean }>
  >([]);

  const learnedSet = useMemo(() => new Set(learnedChars), [learnedChars]);

  const learnedKanji = useMemo(
    () => kanjiList.filter((k) => learnedSet.has(k.c)),
    [kanjiList, learnedSet]
  );

  const dueLearnedKanji = useMemo(
    () => getDueLearnedKanji(kanjiList, learnedChars, srsMap),
    [kanjiList, learnedChars, srsMap]
  );

  const masteredCount = useMemo(
    () =>
      learnedKanji.filter((k) => {
        const rec = srsMap[k.c];
        return rec && rec.intervalDays >= 3;
      }).length,
    [learnedKanji, srsMap]
  );

  const allWords = useMemo(
    () => [...customWords, ...vocabList],
    [customWords, vocabList]
  );

  // Clean up selectedChars if user un-ticks any kanji outside Practice
  useEffect(() => {
    setSelectedChars((prev) => prev.filter((c) => learnedSet.has(c)));
  }, [learnedSet]);

  const activePool = useMemo(() => {
    if (deckSource === 'selected') {
      const selSet = new Set(selectedChars);
      return learnedKanji.filter((k) => selSet.has(k.c));
    }
    if (deckSource === 'random') {
      return shuffle(learnedKanji).slice(0, Math.min(randomCount, learnedKanji.length));
    }
    // due_all: for Anki mode prefer due cards (or all learned if none due); for other modes use due-sorted learned cards
    if (mode === 'anki') {
      return dueLearnedKanji.length > 0 ? dueLearnedKanji : learnedKanji;
    }
    return dueLearnedKanji.length > 0
      ? dueLearnedKanji.slice(0, 10)
      : shuffle(learnedKanji).slice(0, 10);
  }, [deckSource, dueLearnedKanji, learnedKanji, mode, randomCount, selectedChars]);

  // Words formed from activePool
  const matchingWords = useMemo(() => {
    const poolSet = new Set(activePool.map((k) => k.c));
    if (poolSet.size === 0) return [];
    const strictWords: CompoundWord[] = [];
    const partialWords: CompoundWord[] = [];

    for (const w of allWords) {
      if (/[～・]/.test(w.w)) continue;
      const ks = extractKanjiChars(w.w);
      if (ks.length === 0) continue;
      if (!ks.some((c) => poolSet.has(c))) continue;

      if (ks.every((c) => learnedSet.has(c))) {
        strictWords.push(w);
      } else {
        partialWords.push(w);
      }
    }
    const combined = [...strictWords, ...partialWords];
    // Deduplicate by word + reading
    const seen = new Set<string>();
    return combined.filter((w) => {
      const key = `${w.w}-${w.r}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [activePool, allWords, learnedSet]);

  const toggleSelectKanji = (char: string) => {
    playTapSound(soundEnabled);
    setSelectedChars((prev) =>
      prev.includes(char) ? prev.filter((c) => c !== char) : [...prev, char]
    );
  };

  const startSession = useCallback(
    (overridePool?: KanjiEntry[], overrideMode?: PracticeMode) => {
      if (soundEnabled) unlockAudio();
      const targetMode = overrideMode || mode;
      const pool = overridePool || activePool;
      if (pool.length === 0) return;

      const questions: SessionQuestion[] = [];
      let uid = 0;

      if (targetMode === 'anki') {
        for (const k of pool) {
          const wordsForK = allWords
            .filter((w) => w.w.includes(k.c) && !/[～・]/.test(w.w))
            .slice(0, 4);
          questions.push({
            id: `anki-${uid++}`,
            kind: 'anki_card',
            kanji: k,
            words: wordsForK,
          });
        }
      } else if (targetMode === 'duolingo') {
        const poolSlice = shuffle(pool).slice(0, Math.min(8, pool.length));
        const poolSet = new Set(pool.map((k) => k.c));
        const usedWords = new Set<string>();

        const findTileWordFor = (k: KanjiEntry): CompoundWord | null => {
          const candidates = matchingWords.filter(
            (w) =>
              w.w.includes(k.c) &&
              w.w.length >= 2 &&
              w.w.length <= 4 &&
              !usedWords.has(w.w) &&
              !/[～・]/.test(w.w)
          );
          if (candidates.length === 0) return null;
          usedWords.add(candidates[0].w);
          return candidates[0];
        };

        // Step 1: Warm-up Kanji recognition or listening
        if (poolSlice[0]) {
          const k0 = poolSlice[0];
          const opts = shuffle([
            k0,
            ...pickSimilarDistractors(k0, kanjiList, learnedKanji, 3),
          ]);
          questions.push({
            id: `duo-${uid++}`,
            kind: 'choose_kanji',
            kanji: k0,
            options: opts,
          });
        }

        // Step 2: Duolingo Tap-the-Tiles Word Builder
        const wordCandidateK = poolSlice.find((k) => {
          const w = matchingWords.find(
            (mw) =>
              mw.w.includes(k.c) &&
              mw.w.length >= 2 &&
              mw.w.length <= 4 &&
              !usedWords.has(mw.w)
          );
          return Boolean(w);
        });
        if (wordCandidateK) {
          const w = findTileWordFor(wordCandidateK);
          if (w) {
            const targetChars = Array.from(w.w);
            const distractors = pickSimilarDistractors(
              wordCandidateK,
              kanjiList,
              learnedKanji,
              4
            )
              .map((d) => d.c)
              .filter((ch) => !targetChars.includes(ch))
              .slice(0, 3);
            const bankChars = shuffle([...targetChars, ...distractors]);
            questions.push({
              id: `duo-${uid++}`,
              kind: 'duo_tile_word',
              word: w,
              kanji: wordCandidateK,
              targetChars,
              tileBank: bankChars.map((ch, idx) => ({
                id: `tb-${uid}-${idx}`,
                ch,
              })),
            });
          }
        }

        // Step 3: Duolingo Match Pairs (if at least 2 learned Kanji in pool)
        if (poolSlice.length >= 2) {
          const pairKanji = poolSlice.slice(0, Math.min(4, poolSlice.length));
          const pairs = pairKanji.map((pk) => ({
            char: pk.c,
            label: `${pk.m[0]} (${getReadingLabel(pk) || pk.c})`,
            kanji: pk,
          }));
          questions.push({
            id: `duo-${uid++}`,
            kind: 'duo_match_pairs',
            kanji: pairKanji[0],
            pairs,
            rightItems: shuffle(
              pairs.map((p) => ({ char: p.char, label: p.label }))
            ),
          });
        }

        // Step 4..N: Mix of Listening, Tile Word, Reading, and Guided Writing
        poolSlice.forEach((k, idx) => {
          if (questions.length >= 8) return;
          const opts = shuffle([
            k,
            ...pickSimilarDistractors(k, kanjiList, learnedKanji, 3),
          ]);
          if (idx % 3 === 0) {
            questions.push({
              id: `duo-${uid++}`,
              kind: 'listen_pick',
              kanji: k,
              options: opts,
            });
          } else if (idx % 3 === 1) {
            const w = findTileWordFor(k);
            if (w) {
              const targetChars = Array.from(w.w);
              const distractors = pickSimilarDistractors(
                k,
                kanjiList,
                learnedKanji,
                4
              )
                .map((d) => d.c)
                .filter((ch) => !targetChars.includes(ch))
                .slice(0, 3);
              questions.push({
                id: `duo-${uid++}`,
                kind: 'duo_tile_word',
                word: w,
                kanji: k,
                targetChars,
                tileBank: shuffle([...targetChars, ...distractors]).map(
                  (ch, tIdx) => ({ id: `tb-${uid}-${tIdx}`, ch })
                ),
              });
            } else {
              questions.push({
                id: `duo-${uid++}`,
                kind: 'choose_reading',
                kanji: k,
                options: opts,
              });
            }
          } else {
            questions.push({
              id: `duo-${uid++}`,
              kind: 'write_kanji',
              kanji: k,
            });
          }
        });

        // Ensure at least one writing step in Duolingo lessons when pool has kanji
        if (
          questions.length < 8 &&
          !questions.some((q) => q.kind === 'write_kanji') &&
          poolSlice[0] &&
          poolSet.has(poolSlice[0].c)
        ) {
          questions.push({
            id: `duo-${uid++}`,
            kind: 'write_kanji',
            kanji: poolSlice[0],
          });
        }
      } else if (targetMode === 'words') {
        const poolSet = new Set(pool.map((k) => k.c));
        const relevantWords = shuffle(
          matchingWords.filter((w) =>
            extractKanjiChars(w.w).some((c) => poolSet.has(c))
          )
        ).slice(0, 10);

        for (let i = 0; i < relevantWords.length; i++) {
          const w = relevantWords[i];
          const wordKanji = extractKanjiChars(w.w);
          const anchorChar = wordKanji.find((c) => poolSet.has(c)) || wordKanji[0];
          const anchorEntry =
            learnedKanji.find((k) => k.c === anchorChar) ||
            kanjiList.find((k) => k.c === anchorChar) ||
            pool[0];

          if (i % 2 === 1 && w.w.length >= 2 && anchorEntry) {
            const distractors = pickSimilarDistractors(
              anchorEntry,
              kanjiList,
              learnedKanji,
              3
            );
            questions.push({
              id: `wf-${uid++}`,
              kind: 'word_fill',
              word: w,
              kanji: anchorEntry,
              masked: w.w.replace(anchorEntry.c, '＿'),
              options: shuffle([anchorEntry, ...distractors]),
            });
          } else {
            const otherWords = shuffle(
              allWords.filter(
                (ow) =>
                  ow.w !== w.w &&
                  ow.m[0]?.toLowerCase() !== w.m[0]?.toLowerCase() &&
                  !/[～・]/.test(ow.w)
              )
            ).slice(0, 3);
            questions.push({
              id: `wm-${uid++}`,
              kind: 'word_meaning',
              word: w,
              kanji: anchorEntry,
              optionWords: shuffle([w, ...otherWords]),
            });
          }
        }
      } else if (targetMode === 'writing') {
        for (const k of pool.slice(0, 10)) {
          questions.push({
            id: `wr-${uid++}`,
            kind: 'write_kanji',
            kanji: k,
          });
        }
      } else {
        // 'quiz': clean mix of Kanji MCQ, Reading MCQ, Listening
        pool.slice(0, 8).forEach((k, idx) => {
          const opts = shuffle([
            k,
            ...pickSimilarDistractors(k, kanjiList, learnedKanji, 3),
          ]);
          const cycle = idx % 3;
          const kind: 'choose_kanji' | 'choose_reading' | 'listen_pick' =
            cycle === 0
              ? 'choose_kanji'
              : cycle === 1
              ? 'choose_reading'
              : 'listen_pick';
          questions.push({
            id: `qz-${uid++}`,
            kind,
            kanji: k,
            options: opts,
          });
        });
      }

      if (questions.length === 0) return;

      setQueue(questions);
      setQIndex(0);
      setIsFlipped(false);
      setSelectedOption(null);
      setCheckedState('idle');
      setWriteMistakes(0);
      setShowWritePeek(false);
      setShowWriteTrick(false);
      setWriteStatusText('Trace or write the Kanji strokes in order.');
      setDuoHearts(5);
      setDuoXp(0);
      setDuoStreak(0);
      setPlacedTileIds([]);
      setMatchLeftSel(null);
      setMatchedChars([]);
      setMatchWrongFlash(null);
      setCompletedCount(0);
      setCorrectCount(0);
      setSessionSummaryItems([]);
      setResetPadCounter((c) => c + 1);
      setScreen('session');
    },
    [activePool, allWords, kanjiList, learnedKanji, matchingWords, mode, soundEnabled]
  );

  const currentQ = queue[qIndex] || null;

  // Auto-speak audio cleanly when a Listening card appears or Anki meaning-front appears
  useEffect(() => {
    if (screen !== 'session' || !currentQ || !soundEnabled) return;
    if (currentQ.kind === 'listen_pick' && checkedState === 'idle') {
      const t = window.setTimeout(() => {
        speakJapanese(getKanjiSpokenReading(currentQ.kanji), true);
      }, 150);
      return () => window.clearTimeout(t);
    }
    if (
      currentQ.kind === 'anki_card' &&
      !isFlipped &&
      ankiDirection === 'meaning_front'
    ) {
      const t = window.setTimeout(() => {
        speakJapanese(getKanjiSpokenReading(currentQ.kanji), true);
      }, 150);
      return () => window.clearTimeout(t);
    }
  }, [screen, currentQ, checkedState, isFlipped, ankiDirection, soundEnabled]);

  const advanceOrFinish = useCallback(
    (nextQueueLen?: number) => {
      const len = nextQueueLen ?? queue.length;
      if (qIndex + 1 >= len) {
        if (mode === 'duolingo' && duoHearts > 0) {
          setDuoXp((x) => x + 20);
        }
        setScreen('summary');
        playFanfare(soundEnabled);
        return;
      }
      setQIndex((i) => i + 1);
      setIsFlipped(false);
      setSelectedOption(null);
      setCheckedState('idle');
      setWriteMistakes(0);
      setShowWritePeek(false);
      setShowWriteTrick(false);
      setWriteStatusText('Trace or write the Kanji strokes in order.');
      setPlacedTileIds([]);
      setMatchLeftSel(null);
      setMatchedChars([]);
      setMatchWrongFlash(null);
      setResetPadCounter((c) => c + 1);
    },
    [duoHearts, mode, qIndex, queue.length, soundEnabled]
  );

  const handleAnkiRate = useCallback(
    (rating: AnkiRating) => {
      if (!currentQ || currentQ.kind !== 'anki_card') return;
      const k = currentQ.kanji;
      const nextRec = rateAnkiCard(srsMap[k.c], rating);
      const nextLabel = formatNextReviewInterval(nextRec);
      onRateAnkiCard(k.c, rating);

      setCompletedCount((c) => c + 1);
      if (rating !== 'again') {
        setCorrectCount((c) => c + 1);
        playSuccessChime(soundEnabled);
      } else {
        playRetrySound(soundEnabled);
      }

      setSessionSummaryItems((prev) => [
        ...prev.filter((item) => item.kanji.c !== k.c),
        { kanji: k, label: nextLabel, good: rating !== 'again' },
      ]);

      let nextLen = queue.length;
      if (rating === 'again') {
        // Re-queue inside this session just like Anki!
        setQueue((prev) => [
          ...prev,
          { ...currentQ, id: `${currentQ.id}-again-${Date.now()}` },
        ]);
        nextLen = queue.length + 1;
      }

      advanceOrFinish(nextLen);
    },
    [advanceOrFinish, currentQ, onRateAnkiCard, queue.length, soundEnabled, srsMap]
  );

  const handleCheckMcq = useCallback(() => {
    if (!currentQ || checkedState !== 'idle') return;
    if (
      currentQ.kind === 'anki_card' ||
      currentQ.kind === 'write_kanji' ||
      currentQ.kind === 'duo_match_pairs'
    ) {
      return;
    }

    let isCorrect = false;
    if (currentQ.kind === 'duo_tile_word') {
      if (placedTileIds.length !== currentQ.targetChars.length) return;
      const assembled = placedTileIds
        .map((id) => currentQ.tileBank.find((t) => t.id === id)?.ch || '')
        .join('');
      isCorrect = assembled === currentQ.word.w;
    } else {
      if (!selectedOption) return;
      const expected =
        currentQ.kind === 'word_meaning' ? currentQ.word.w : currentQ.kanji.c;
      isCorrect = selectedOption === expected;
    }

    setCompletedCount((n) => n + 1);
    onRateAnkiCard(currentQ.kanji.c, isCorrect ? 'good' : 'again');
    const nextRec = rateAnkiCard(
      srsMap[currentQ.kanji.c],
      isCorrect ? 'good' : 'again'
    );

    setSessionSummaryItems((prev) => [
      ...prev.filter((item) => item.kanji.c !== currentQ.kanji.c),
      {
        kanji: currentQ.kanji,
        label: formatNextReviewInterval(nextRec),
        good: isCorrect,
      },
    ]);

    if (isCorrect) {
      setCorrectCount((n) => n + 1);
      setDuoStreak((s) => s + 1);
      setDuoXp((x) => x + 15);
      setCheckedState('correct');
      playSuccessChime(soundEnabled);
      speakJapanese(
        currentQ.kind === 'word_meaning' ||
          currentQ.kind === 'word_fill' ||
          currentQ.kind === 'duo_tile_word'
          ? currentQ.word.r
          : getKanjiSpokenReading(currentQ.kanji),
        soundEnabled
      );
    } else {
      setDuoStreak(0);
      setDuoHearts((h) => Math.max(0, h - 1));
      setCheckedState('wrong');
      playRetrySound(soundEnabled);
      setQueue((prev) => [
        ...prev,
        { ...currentQ, id: `${currentQ.id}-retry-${Date.now()}` },
      ]);
    }
  }, [
    checkedState,
    currentQ,
    onRateAnkiCard,
    placedTileIds,
    selectedOption,
    soundEnabled,
    srsMap,
  ]);

  const handleMatchLeftClick = useCallback(
    (char: string) => {
      if (
        !currentQ ||
        currentQ.kind !== 'duo_match_pairs' ||
        checkedState !== 'idle' ||
        matchedChars.includes(char)
      ) {
        return;
      }
      const pairObj = currentQ.pairs.find((p) => p.char === char);
      if (pairObj) {
        speakJapanese(getKanjiSpokenReading(pairObj.kanji), soundEnabled);
      }
      setMatchWrongFlash(null);
      setMatchLeftSel((prev) => (prev === char ? null : char));
    },
    [checkedState, currentQ, matchedChars, soundEnabled]
  );

  const handleMatchRightClick = useCallback(
    (rightChar: string) => {
      if (
        !currentQ ||
        currentQ.kind !== 'duo_match_pairs' ||
        checkedState !== 'idle' ||
        !matchLeftSel ||
        matchedChars.includes(rightChar)
      ) {
        return;
      }

      if (matchLeftSel === rightChar) {
        const nextMatched = [...matchedChars, rightChar];
        setMatchedChars(nextMatched);
        setMatchLeftSel(null);
        playTapSound(soundEnabled);

        if (nextMatched.length === currentQ.pairs.length) {
          setCompletedCount((n) => n + 1);
          setCorrectCount((n) => n + 1);
          setDuoStreak((s) => s + 1);
          setDuoXp((x) => x + 20);
          setCheckedState('correct');
          playSuccessChime(soundEnabled);

          currentQ.pairs.forEach((p) => {
            onRateAnkiCard(p.char, 'good');
            const nextRec = rateAnkiCard(srsMap[p.char], 'good');
            setSessionSummaryItems((prev) => [
              ...prev.filter((item) => item.kanji.c !== p.char),
              {
                kanji: p.kanji,
                label: formatNextReviewInterval(nextRec),
                good: true,
              },
            ]);
          });
        }
      } else {
        playRetrySound(soundEnabled);
        setDuoStreak(0);
        setDuoHearts((h) => Math.max(0, h - 1));
        setMatchWrongFlash({ left: matchLeftSel, right: rightChar });
        setMatchLeftSel(null);
        window.setTimeout(() => setMatchWrongFlash(null), 500);
      }
    },
    [
      checkedState,
      currentQ,
      matchLeftSel,
      matchedChars,
      onRateAnkiCard,
      soundEnabled,
      srsMap,
    ]
  );

  const handleWriteComplete = useCallback(() => {
    if (!currentQ || currentQ.kind !== 'write_kanji' || checkedState !== 'idle')
      return;
    const isClean = writeMistakes <= 2;
    setCompletedCount((n) => n + 1);
    if (isClean) {
      setCorrectCount((n) => n + 1);
      setDuoStreak((s) => s + 1);
      setDuoXp((x) => x + 15);
    } else {
      setDuoXp((x) => x + 10);
    }
    onRateAnkiCard(currentQ.kanji.c, isClean ? 'good' : 'hard');
    const nextRec = rateAnkiCard(
      srsMap[currentQ.kanji.c],
      isClean ? 'good' : 'hard'
    );
    setSessionSummaryItems((prev) => [
      ...prev.filter((item) => item.kanji.c !== currentQ.kanji.c),
      {
        kanji: currentQ.kanji,
        label: formatNextReviewInterval(nextRec),
        good: isClean,
      },
    ]);
    setCheckedState('correct');
    playSuccessChime(soundEnabled);
    speakJapanese(getKanjiSpokenReading(currentQ.kanji), soundEnabled);
  }, [checkedState, currentQ, onRateAnkiCard, soundEnabled, srsMap, writeMistakes]);

  // Keyboard shortcuts for Anki flip / rating + Quiz 1-4 & Enter
  useEffect(() => {
    if (screen !== 'session' || !currentQ) return;
    const onKey = (e: KeyboardEvent) => {
      if (currentQ.kind === 'anki_card') {
        if (!isFlipped && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          setIsFlipped(true);
          speakJapanese(getKanjiSpokenReading(currentQ.kanji), soundEnabled);
          return;
        }
        if (isFlipped) {
          const map: Record<string, AnkiRating> = {
            '1': 'again',
            '2': 'hard',
            '3': 'good',
            '4': 'easy',
          };
          if (map[e.key]) {
            e.preventDefault();
            handleAnkiRate(map[e.key]);
          }
        }
        return;
      }

      if (
        currentQ.kind !== 'write_kanji' &&
        currentQ.kind !== 'duo_tile_word' &&
        currentQ.kind !== 'duo_match_pairs' &&
        checkedState === 'idle'
      ) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1) {
          const val =
            currentQ.kind === 'word_meaning'
              ? currentQ.optionWords[idx]?.w
              : currentQ.options[idx]?.c;
          if (val) {
            e.preventDefault();
            setSelectedOption(val);
          }
          return;
        }
      }

      if (e.key === 'Enter') {
        const canCheckTile =
          currentQ.kind === 'duo_tile_word' &&
          placedTileIds.length === currentQ.targetChars.length;
        const canCheckOpt =
          currentQ.kind !== 'write_kanji' &&
          currentQ.kind !== 'duo_match_pairs' &&
          currentQ.kind !== 'duo_tile_word' &&
          Boolean(selectedOption);

        if (checkedState === 'idle' && (canCheckTile || canCheckOpt)) {
          e.preventDefault();
          handleCheckMcq();
        } else if (checkedState !== 'idle') {
          e.preventDefault();
          advanceOrFinish();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    advanceOrFinish,
    checkedState,
    currentQ,
    handleAnkiRate,
    handleCheckMcq,
    isFlipped,
    placedTileIds.length,
    screen,
    selectedOption,
    soundEnabled,
  ]);

  const activeFeedbackTip = useMemo(() => {
    if (!currentQ) return '';
    if (
      currentQ.kind === 'word_meaning' ||
      currentQ.kind === 'word_fill' ||
      currentQ.kind === 'duo_tile_word'
    ) {
      return buildConceptualStory(currentQ.word, kanjiLookup).story;
    }
    const mn = buildKanjiVisualMnemonic(currentQ.kanji, kanjiLookup, toRomaji);
    return mn.memoryTrick || mn.visualConcept;
  }, [currentQ, kanjiLookup]);

  // Empty State if user hasn't ticked any Kanji yet
  if (learnedKanji.length === 0) {
    return (
      <div className="max-w-lg mx-auto w-full py-8 flex flex-col gap-5">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors self-start cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="surface-card rounded-2xl p-8 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF]">
            <Check className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            Your Practice Deck Is Empty
          </h1>
          <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed max-w-md">
            Practice aur Anki Review mein sirf wahi Kanji aati hain jinhein aap
            padh kar list mein tick (✓) karte hain. Pehle Kanji list se jo Kanji
            padh chuke hain unhein tick karein.
          </p>
          <button
            type="button"
            onClick={onJumpToKanjiGrid}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Browse &amp; Tick Kanji</span>
          </button>
        </div>
      </div>
    );
  }

  // SCREEN 1: CLEAN PRACTICE LOBBY
  if (screen === 'lobby') {
    const canStart =
      mode === 'words' ? matchingWords.length > 0 : activePool.length > 0;

    return (
      <div className="max-w-2xl mx-auto w-full flex flex-col gap-6 pb-12">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!soundEnabled) unlockAudio();
              setSoundEnabled((s) => !s);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] transition-all duration-200 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#FDA4AF]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#8E96A4] dark:text-[#C7A4A8]" />
            )}
            <span>{soundEnabled ? 'Audio On' : 'Audio Off'}</span>
          </button>
        </div>

        {/* Clean Title + Learned Deck Stats */}
        <div className="surface-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                Practice Studio
              </h1>
              <p className="text-xs sm:text-sm text-[#5B6472] dark:text-[#DFC2C5] mt-0.5">
                Only your ticked / learned Kanji appear here.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 text-[#2563EB] dark:text-[#FECDD3] text-xs font-mono-num font-bold">
                {dueLearnedKanji.length} Due
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] text-xs font-mono-num font-bold">
                {learnedKanji.length} Learned
              </span>
            </div>
          </div>

          {/* 3 Simple Stats */}
          <div className="grid grid-cols-3 gap-2.5 text-center pt-1">
            <div className="rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] p-3">
              <div className="text-lg font-bold font-mono-num text-[#2563EB] dark:text-[#FDA4AF]">
                {dueLearnedKanji.length}
              </div>
              <div className="text-[11px] font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                Anki Due Now
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] p-3">
              <div className="text-lg font-bold font-mono-num text-[#181A1F] dark:text-[#FBF7F7]">
                {masteredCount}
              </div>
              <div className="text-[11px] font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                Mastered (3d+)
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] p-3">
              <div className="text-lg font-bold font-mono-num text-[#181A1F] dark:text-[#FBF7F7]">
                {matchingWords.length}
              </div>
              <div className="text-[11px] font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                Words Ready
              </div>
            </div>
          </div>
        </div>

        {/* Step 1: Choose Practice Mode */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5] px-1">
            1. Choose Practice Type
          </span>

          {/* Top Row: Anki Deck + Duolingo Lesson */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'anki',
                  title: 'Anki Review (SRS)',
                  desc: 'Flip cards & rate Again / Hard / Good / Easy like Anki',
                  icon: Layers,
                  badge: `${dueLearnedKanji.length} due`,
                  accent: 'text-[#2563EB] dark:text-[#FDA4AF]',
                },
                {
                  id: 'duolingo',
                  title: 'Duolingo Lesson',
                  desc: 'Hearts, XP streaks, Word-Tile Builder, Match Pairs & Audio',
                  icon: Zap,
                  badge: 'Hearts · XP',
                  accent: 'text-[#2563EB] dark:text-[#FDA4AF]',
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isSelected = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setMode(item.id);
                  }}
                  className={`rounded-2xl p-4 text-left transition-all duration-200 cursor-pointer flex items-start gap-3.5 border active:scale-[0.99] ${
                    isSelected
                      ? 'kanji-card-glow'
                      : 'surface-card hover:border-[#60A5FA] dark:hover:border-[#FB7185]/70'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#F43F5E] dark:to-[#B91C1C] text-white'
                        : `bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] ${item.accent}`
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#181A1F] dark:text-[#FBF7F7]">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono-num font-bold px-2 py-0.5 rounded-full bg-[#EEF4FF] dark:bg-[#640D14]/80 text-[#2563EB] dark:text-[#FECDD3] shrink-0">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Focused Drills Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'words',
                  title: 'Words Practice',
                  desc: 'Words formed from your Kanji',
                  icon: BookOpen,
                  badge: `${matchingWords.length} words`,
                },
                {
                  id: 'quiz',
                  title: 'Quiz & Audio',
                  desc: 'Similar Kanji & listening MCQs',
                  icon: Headphones,
                  badge: 'MCQs',
                },
                {
                  id: 'writing',
                  title: 'Writing Drill',
                  desc: 'Guided stroke-order practice',
                  icon: PenTool,
                  badge: 'Strokes',
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isSelected = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setMode(item.id);
                  }}
                  className={`rounded-2xl p-3.5 text-left transition-all duration-200 cursor-pointer flex items-start gap-3 border active:scale-[0.99] ${
                    isSelected
                      ? 'kanji-card-glow'
                      : 'surface-card hover:border-[#60A5FA] dark:hover:border-[#FB7185]/70'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#F43F5E] dark:to-[#B91C1C] text-white'
                        : 'bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-xs sm:text-sm text-[#181A1F] dark:text-[#FBF7F7] truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono-num font-bold px-1.5 py-0.5 rounded-full bg-[#F7F1E7] dark:bg-[#2C080C] text-[#5B6472] dark:text-[#DFC2C5] shrink-0">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Which Learned Kanji to Practice */}
        <div className="surface-card rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
              2. Select Kanji Scope
            </span>

            {mode === 'anki' && (
              <div className="inline-flex items-center p-0.5 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-lg text-[11px]">
                <button
                  type="button"
                  onClick={() => setAnkiDirection('kanji_front')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all duration-200 cursor-pointer ${
                    ankiDirection === 'kanji_front'
                      ? 'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-2xs'
                      : 'text-[#5B6472] dark:text-[#DFC2C5]'
                  }`}
                >
                  Front: Kanji
                </button>
                <button
                  type="button"
                  onClick={() => setAnkiDirection('meaning_front')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all duration-200 cursor-pointer ${
                    ankiDirection === 'meaning_front'
                      ? 'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-2xs'
                      : 'text-[#5B6472] dark:text-[#DFC2C5]'
                  }`}
                >
                  Front: Meaning + Audio
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'due_all',
                  label:
                    mode === 'anki'
                      ? dueLearnedKanji.length > 0
                        ? `Due (${dueLearnedKanji.length})`
                        : `All (${learnedKanji.length})`
                      : 'Due / Smart',
                  icon: Clock,
                },
                {
                  id: 'random',
                  label: 'Random',
                  icon: Shuffle,
                },
                {
                  id: 'selected',
                  label:
                    selectedChars.length > 0
                      ? `Selected (${selectedChars.length})`
                      : 'Selected Kanji',
                  icon: Check,
                },
              ] as const
            ).map((sc) => {
              const Icon = sc.icon;
              const active = deckSource === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setDeckSource(sc.id);
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                    active
                      ? 'bg-[#181A1F] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white border-[#181A1F] dark:border-[#FB7185]/60'
                      : 'bg-[#F7F1E7] dark:bg-[#2C080C] border-[#DDD2C0] dark:border-[#6E1821] text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{sc.label}</span>
                </button>
              );
            })}
          </div>

          {/* Random count chips */}
          {deckSource === 'random' && (
            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[#5B6472] dark:text-[#DFC2C5] font-medium">
                How many random Kanji from your {learnedKanji.length} learned cards?
              </span>
              <div className="flex items-center gap-1.5">
                {[5, 8, 12, learnedKanji.length]
                  .filter((v, i, a) => v > 0 && a.indexOf(v) === i)
                  .map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setRandomCount(cnt)}
                      className={`px-2.5 py-1 rounded-lg font-mono-num font-bold transition-all duration-200 cursor-pointer ${
                        randomCount === cnt
                          ? 'bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white'
                          : 'bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7]'
                      }`}
                    >
                      {cnt === learnedKanji.length ? 'All' : cnt}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Specific Kanji Picker */}
          {deckSource === 'selected' && (
            <div className="flex flex-col gap-3 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5B6472] dark:text-[#DFC2C5] font-medium">
                  Tap Kanji below to include in your session ({selectedChars.length}{' '}
                  selected):
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedChars(learnedKanji.map((k) => k.c))}
                    className="text-[#2563EB] dark:text-[#FDA4AF] font-semibold hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  {selectedChars.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedChars([])}
                      className="text-[#5B6472] dark:text-[#DFC2C5] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 max-h-56 overflow-y-auto p-0.5">
                {learnedKanji.map((k) => {
                  const isPicked = selectedChars.includes(k.c);
                  return (
                    <button
                      key={k.c}
                      type="button"
                      onClick={() => toggleSelectKanji(k.c)}
                      className={`relative rounded-xl border py-2.5 px-1 flex flex-col items-center gap-0.5 cursor-pointer active:scale-[0.985] ${
                        isPicked
                          ? 'kanji-card-glow text-[#181A1F] dark:text-[#FBF7F7]'
                          : 'kanji-card-idle text-[#181A1F] dark:text-[#FBF7F7]'
                      }`}
                    >
                      {isPicked && (
                        <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#F43F5E] dark:to-[#B91C1C] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      <span className="font-jp text-xl font-bold leading-none">
                        {k.c}
                      </span>
                      <span className="text-[10px] text-[#5B6472] dark:text-[#DFC2C5] truncate max-w-full px-1">
                        {k.m[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Big Clean Start Button */}
        <button
          type="button"
          disabled={!canStart}
          onClick={() => startSession()}
          className="w-full py-4 rounded-2xl text-base font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] disabled:bg-[#EDE3D3] dark:disabled:bg-[#2C080C] disabled:text-[#8E96A4] dark:disabled:text-[#9F757A] shadow-[0_12px_24px_-8px_rgba(24,26,31,0.3)] dark:shadow-[0_12px_24px_-8px_rgba(225,29,72,0.48)] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>
            {!canStart
              ? deckSource === 'selected'
                ? 'Select at least 1 Kanji above to start'
                : 'No matching words found for these Kanji'
              : mode === 'anki'
              ? `Start Anki Review (${activePool.length} cards)`
              : mode === 'duolingo'
              ? `Start Duolingo Lesson (${activePool.length} Kanji)`
              : mode === 'words'
              ? `Practice Words (${Math.min(10, matchingWords.length)} words)`
              : mode === 'writing'
              ? `Start Writing (${Math.min(10, activePool.length)} Kanji)`
              : `Start Quiz (${Math.min(8, activePool.length)} Kanji)`}
          </span>
        </button>
      </div>
    );
  }

  // SCREEN 3: CLEAN SESSION SUMMARY
  if (screen === 'summary') {
    const accuracyPct =
      completedCount > 0 ? Math.round((correctCount / completedCount) * 100) : 100;

    return (
      <div className="max-w-lg mx-auto w-full py-4 flex flex-col gap-5">
        <section className="surface-card rounded-2xl p-7 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF]">
            <Award className="w-9 h-9" />
          </div>
          <h1 className="font-serif-editorial text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            {mode === 'duolingo' ? 'Lesson Complete!' : 'Session Complete!'}
          </h1>
          <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">
            {mode === 'duolingo'
              ? `Shabash! Aapne +${duoXp} XP kamaye aur ${duoHearts}/5 hearts bachaye.`
              : 'Shabash! Aapke Anki spaced repetition intervals update ho gaye hain.'}
          </p>

          <div
            className={`grid gap-3 w-full pt-1 ${
              mode === 'duolingo' ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <div className="rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] p-3.5">
              <div className="text-[11px] font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                {mode === 'duolingo' ? 'Exercises' : 'Cards Reviewed'}
              </div>
              <div className="text-2xl font-bold font-mono-num text-[#181A1F] dark:text-[#FBF7F7]">
                {completedCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#EEF4FF] dark:bg-[#640D14]/65 border border-[#BFDBFE] dark:border-[#FB7185]/45 p-3.5">
              <div className="text-[11px] font-semibold text-[#2563EB] dark:text-[#FDA4AF]">
                Accuracy
              </div>
              <div className="text-2xl font-bold font-mono-num text-[#2563EB] dark:text-[#FDA4AF]">
                {accuracyPct}%
              </div>
            </div>
            {mode === 'duolingo' && (
              <div className="rounded-xl bg-amber-50 dark:bg-[#3A0C12] border border-amber-200 dark:border-[#FB7185]/40 p-3.5">
                <div className="text-[11px] font-semibold text-amber-700 dark:text-[#FDA4AF]">
                  XP Earned
                </div>
                <div className="text-2xl font-bold font-mono-num text-amber-600 dark:text-[#FDA4AF]">
                  +{duoXp}
                </div>
              </div>
            )}
          </div>

          {sessionSummaryItems.length > 0 && (
            <div className="w-full text-left pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5] mb-2">
                Next Review Schedule
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {sessionSummaryItems.map((res) => (
                  <button
                    key={res.kanji.c}
                    type="button"
                    onClick={() => onInspectKanji(res.kanji.c)}
                    className={`rounded-xl border p-2.5 flex items-center gap-2 text-left transition-all duration-200 cursor-pointer ${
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
              onClick={() => startSession()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Practice Again</span>
            </button>
            <button
              type="button"
              onClick={() => setScreen('lobby')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
            >
              <span>Practice Menu</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // SCREEN 2: CLEAN, FOCUSED SESSION
  const progressPct =
    queue.length > 0 ? Math.round((qIndex / queue.length) * 100) : 0;

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-5 pb-12">
      {/* Minimal Focused Top Strip */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setScreen('lobby')}
          aria-label="Back to Practice Menu"
          className="p-2 rounded-xl bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] transition-all duration-200 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex-1 h-3.5 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-full overflow-hidden p-0.5">
          <div
            className="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300"
            style={{ width: `${Math.max(5, progressPct)}%` }}
          />
        </div>

        {mode === 'duolingo' ? (
          <div className="flex items-center gap-1.5 shrink-0">
            {duoStreak > 0 && (
              <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-amber-50 dark:bg-[#3A0C12] text-amber-600 dark:text-[#FDA4AF] text-xs font-mono-num font-bold">
                <Flame className="w-3.5 h-3.5 fill-current" />
                {duoStreak}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-[#EEF4FF] dark:bg-[#640D14]/65 text-[#2563EB] dark:text-[#FECDD3] text-xs font-mono-num font-bold">
              <Zap className="w-3.5 h-3.5 fill-current" />
              {duoXp}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-[#3A0C12] text-rose-600 dark:text-[#FDA4AF] text-xs font-mono-num font-bold">
              <Heart className="w-3.5 h-3.5 fill-current" />
              {duoHearts}
            </span>
          </div>
        ) : (
          <span className="text-xs font-mono-num font-bold text-[#5B6472] dark:text-[#DFC2C5] shrink-0">
            {qIndex + 1}/{queue.length}
          </span>
        )}

        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          className="p-2 rounded-xl bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#181A1F] dark:text-[#FBF7F7] shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] transition-all duration-200 cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#FDA4AF]" />
          ) : (
            <VolumeX className="w-4 h-4 text-[#8E96A4] dark:text-[#C7A4A8]" />
          )}
        </button>
      </div>

      {/* ANKI FLASHCARD VIEW */}
      {currentQ?.kind === 'anki_card' && (() => {
        const k = currentQ.kanji;
        const intervals = previewAnkiIntervals(srsMap[k.c]);
        const mn = buildKanjiVisualMnemonic(k, kanjiLookup, toRomaji);

        return (
          <div className="flex flex-col gap-4">
            <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center gap-4">
              <div className="w-full flex items-center justify-between text-xs text-[#5B6472] dark:text-[#DFC2C5]">
                <span className="font-bold uppercase tracking-wider">
                  Anki Card · JLPT {k.l}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakJapanese(getKanjiSpokenReading(k), soundEnabled)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FDA4AF] hover:bg-white dark:hover:bg-[#3A0D13] font-semibold transition-all duration-200 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
              </div>

              {/* Front of Card */}
              {ankiDirection === 'kanji_front' || isFlipped ? (
                <span className="font-jp text-8xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none py-2">
                  {k.c}
                </span>
              ) : (
                <div className="py-4 flex flex-col items-center gap-2">
                  <span className="font-serif-editorial text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                    “{k.m.slice(0, 2).join(', ')}”
                  </span>
                  {k.ur && k.ur.length > 0 && (
                    <span className="text-sm font-medium text-[#2563EB] dark:text-[#FDA4AF]">
                      {formatRomanUrduMeanings(k, 2)}
                    </span>
                  )}
                  <span className="text-base font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                    {getKanaLabel(k)} ({getReadingLabel(k)})
                  </span>
                </div>
              )}

              {/* Back of Card (Revealed) */}
              {isFlipped && (
                <div className="w-full pt-4 border-t border-[#DDD2C0] dark:border-[#6E1821] flex flex-col gap-4 text-left">
                  <div className="text-center flex flex-col gap-1">
                    <div className="text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      {k.m.join(', ')}
                    </div>
                    {k.ur && k.ur.length > 0 && (
                      <div className="text-sm font-medium text-[#2563EB] dark:text-[#FDA4AF]">
                        {formatRomanUrduMeanings(k)}
                      </div>
                    )}
                    <div className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                      {k.kun.length > 0 && (
                        <span>
                          Kun: {k.kun[0]} ({toRomaji(k.kun[0]).replace(/\./g, '')})
                        </span>
                      )}
                      {k.kun.length > 0 && k.on.length > 0 && ' · '}
                      {k.on.length > 0 && (
                        <span>
                          On: {katakanaToHiragana(k.on[0])} ({toRomaji(k.on[0])})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-amber-50/80 dark:bg-[#3A0C12] border border-amber-200/70 dark:border-[#FB7185]/35 p-3.5 text-xs text-amber-900 dark:text-[#FECDD3] flex items-start gap-2 leading-relaxed">
                    <Lightbulb className="w-4 h-4 text-amber-500 dark:text-[#FDA4AF] shrink-0 mt-0.5" />
                    <span>{mn.memoryTrick || mn.visualConcept}</span>
                  </div>

                  {currentQ.words.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                        Words With {k.c}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {currentQ.words.map((w) => (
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
                </div>
              )}
            </div>

            {/* Anki Flip or 4-Button SM-2 Controls */}
            {!isFlipped ? (
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(true);
                  speakJapanese(getKanjiSpokenReading(k), soundEnabled);
                }}
                className="w-full py-4 rounded-2xl text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 cursor-pointer"
              >
                Show Answer (Space)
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
                    onClick={() => handleAnkiRate(btn.id)}
                    className={`rounded-2xl border py-3 px-2 flex flex-col items-center justify-center gap-0.5 transition-all duration-200 cursor-pointer ${btn.cls}`}
                  >
                    <span className="text-xs font-bold">{btn.label}</span>
                    <span className="text-[11px] font-mono-num opacity-80">
                      {intervals[btn.id]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* WRITING DRILL VIEW */}
      {currentQ?.kind === 'write_kanji' && (
        <div className="flex flex-col gap-4">
          <div className="surface-card rounded-2xl p-5 flex flex-col items-center text-center gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FDA4AF]">
                Write Kanji · {currentQ.kanji.sc} strokes
              </span>
              <button
                type="button"
                onClick={() =>
                  setWriteGuideMode((m) => (m === 'faint' ? 'blank' : 'faint'))
                }
                className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] cursor-pointer"
              >
                {writeGuideMode === 'faint' ? 'Faint Guide' : 'Blank Memory'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif-editorial text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                Write “{currentQ.kanji.m[0]}”
              </h2>
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  speakJapanese(getKanjiSpokenReading(currentQ.kanji), soundEnabled);
                }}
                className="p-2 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF] cursor-pointer"
                aria-label="Listen"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
              {getKanaLabel(currentQ.kanji)} ({getReadingLabel(currentQ.kanji)})
            </p>
          </div>

          <div className="flex flex-col items-center gap-3">
            <GuidedStrokePad
              kanji={currentQ.kanji}
              mode={writeGuideMode}
              showPeekHint={showWritePeek}
              soundEnabled={soundEnabled}
              speakOnFirstStroke={false}
              resetSignal={resetPadCounter}
              onStrokeSuccess={(done, total) => {
                setShowWritePeek(false);
                setWriteStatusText(`Great! Stroke ${done}/${total} locked in.`);
              }}
              onMistake={(reason) => {
                setWriteMistakes((m) => m + 1);
                setWriteStatusText(reason);
              }}
              onCompleteKanji={handleWriteComplete}
            />

            {checkedState === 'idle' && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowWritePeek((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showWritePeek ? 'Hide Stroke' : 'Peek Stroke'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowWriteTrick((t) => !t)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-[#FDA4AF] bg-amber-50 dark:bg-[#3A0C12] border border-amber-200 dark:border-[#7A1C26] rounded-xl transition-all duration-200 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showWriteTrick ? 'Hide Trick' : 'Memory Trick'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResetPadCounter((c) => c + 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            )}

            {showWriteTrick && checkedState === 'idle' && (
              <div className="w-full bg-amber-50/90 dark:bg-[#3A0C12] border border-amber-200 dark:border-[#FB7185]/40 rounded-xl px-4 py-3 text-xs text-amber-900 dark:text-[#FECDD3] leading-relaxed flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500 dark:text-[#FDA4AF] shrink-0 mt-0.5" />
                <span>{activeFeedbackTip}</span>
              </div>
            )}

            <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] font-medium">
              {writeStatusText}
            </p>
          </div>

          {checkedState === 'correct' && (
            <div className="rounded-2xl p-4 bg-[#EEF4FF] dark:bg-[#172554]/85 border border-[#BFDBFE] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_22px_-4px_rgba(59,130,246,0.42)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Sparkles className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Shabash! {currentQ.kanji.c} completed!</span>
              </div>
              <button
                type="button"
                onClick={() => advanceOrFinish()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#2563EB] dark:to-[#1D4ED8] dark:hover:from-[#3B82F6] dark:hover:to-[#2563EB] rounded-xl transition-all duration-200 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* DUOLINGO TILE WORD BUILDER */}
      {currentQ?.kind === 'duo_tile_word' && (
        <div className="flex flex-col gap-4">
          <div className="surface-card rounded-2xl p-6 flex flex-col items-center text-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FDA4AF]">
              Build the Japanese Word
            </span>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
              “{currentQ.word.m.slice(0, 2).join(', ')}”
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                {currentQ.word.r} ({toRomaji(currentQ.word.r)})
              </span>
              <button
                type="button"
                onClick={() => speakJapanese(currentQ.word.r, soundEnabled)}
                className="p-2 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF] cursor-pointer"
                aria-label="Listen"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* Answer Slots */}
            <div className="flex items-center justify-center gap-2.5 pt-3 pb-1 min-h-[74px]">
              {currentQ.targetChars.map((_, slotIdx) => {
                const tileId = placedTileIds[slotIdx];
                const tile = tileId
                  ? currentQ.tileBank.find((t) => t.id === tileId)
                  : null;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    disabled={!tile || checkedState !== 'idle'}
                    onClick={() => {
                      if (!tile || checkedState !== 'idle') return;
                      playTapSound(soundEnabled);
                      setPlacedTileIds((prev) =>
                        prev.filter((_, i) => i !== slotIdx)
                      );
                    }}
                    className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center font-jp text-3xl font-bold transition-all duration-200 ${
                      tile
                        ? checkedState === 'correct'
                          ? 'bg-[#EEF4FF] dark:bg-[#172554]/85 border-[#2563EB] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_18px_-4px_rgba(59,130,246,0.45)]'
                          : checkedState === 'wrong'
                          ? 'bg-red-50 dark:bg-[#450A0A]/85 border-red-400 dark:border-[#EF4444] text-red-700 dark:text-[#FECACA]'
                          : 'kanji-card-glow text-[#181A1F] dark:text-[#FBF7F7] cursor-pointer'
                        : 'border-dashed border-[#CBBFA9] dark:border-[#6E1821] bg-[#F7F1E7] dark:bg-[#2C080C] text-transparent'
                    }`}
                  >
                    {tile ? tile.ch : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable Tile Bank */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 py-2">
            {currentQ.tileBank.map((tile) => {
              const isUsed = placedTileIds.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={isUsed || checkedState !== 'idle'}
                  onClick={() => {
                    if (
                      isUsed ||
                      checkedState !== 'idle' ||
                      placedTileIds.length >= currentQ.targetChars.length
                    ) {
                      return;
                    }
                    playTapSound(soundEnabled);
                    const kMeta = kanjiLookup(tile.ch);
                    if (kMeta && 'st' in kMeta) {
                      speakJapanese(getKanjiSpokenReading(kMeta), soundEnabled);
                    }
                    setPlacedTileIds((prev) => [...prev, tile.id]);
                  }}
                  className={`min-w-[60px] h-14 px-4 rounded-2xl border font-jp text-2xl font-bold transition-all duration-200 ${
                    isUsed
                      ? 'bg-[#EDE3D3]/60 dark:bg-[#2C080C]/45 border-transparent text-transparent cursor-default'
                      : 'kanji-card-idle text-[#181A1F] dark:text-[#FBF7F7] active:scale-[0.985] cursor-pointer'
                  }`}
                >
                  {tile.ch}
                </button>
              );
            })}
          </div>

          {checkedState === 'idle' ? (
            <button
              type="button"
              disabled={placedTileIds.length !== currentQ.targetChars.length}
              onClick={handleCheckMcq}
              className="w-full py-3.5 rounded-2xl text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] disabled:bg-[#EDE3D3] dark:disabled:bg-[#2C080C] disabled:text-[#8E96A4] dark:disabled:text-[#9F757A] shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
            >
              Check Answer
            </button>
          ) : (
            <div
              className={`rounded-2xl border p-4 flex flex-col gap-3 ${
                checkedState === 'correct'
                  ? 'bg-[#EEF4FF] dark:bg-[#172554]/85 border-[#BFDBFE] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_22px_-4px_rgba(59,130,246,0.42)]'
                  : 'bg-red-50 dark:bg-[#450A0A]/85 border-red-200 dark:border-[#EF4444] text-red-800 dark:text-[#FECACA]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col text-sm">
                  <span className="font-bold">
                    {checkedState === 'correct'
                      ? 'Nicely done! +15 XP'
                      : `Correct: ${currentQ.word.w} (${currentQ.word.r}) = ${currentQ.word.m[0]}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => advanceOrFinish()}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                    checkedState === 'correct'
                      ? 'text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#2563EB] dark:to-[#1D4ED8] dark:hover:from-[#3B82F6] dark:hover:to-[#2563EB]'
                      : 'text-white bg-red-600 hover:bg-red-700'
                  }`}
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {activeFeedbackTip && (
                <div className="pt-2 border-t border-black/10 dark:border-white/15 text-xs flex items-start gap-2 opacity-90 leading-relaxed">
                  <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-[#FDA4AF]" />
                  <span>{activeFeedbackTip}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* DUOLINGO MATCH PAIRS */}
      {currentQ?.kind === 'duo_match_pairs' && (
        <div className="flex flex-col gap-4">
          <div className="surface-card rounded-2xl p-5 flex flex-col gap-4">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FDA4AF]">
                Tap the Matching Pairs
              </span>
              <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5">
                Pick a Kanji on the left, then match its meaning on the right.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Left Column: Kanji */}
              <div className="flex flex-col gap-2.5">
                {currentQ.pairs.map((p) => {
                  const isMatched = matchedChars.includes(p.char);
                  const isSelected = matchLeftSel === p.char;
                  const isWrong = matchWrongFlash?.left === p.char;
                  return (
                    <button
                      key={`L-${p.char}`}
                      type="button"
                      disabled={isMatched || checkedState !== 'idle'}
                      onClick={() => handleMatchLeftClick(p.char)}
                      className={`h-16 rounded-2xl border font-jp text-3xl font-bold transition-all duration-200 cursor-pointer disabled:cursor-default ${
                        isMatched
                          ? 'bg-[#EEF4FF]/70 dark:bg-[#172554]/75 border-[#BFDBFE] dark:border-[#3B82F6]/80 text-[#2563EB]/65 dark:text-[#93C5FD]'
                          : isWrong
                          ? 'bg-red-50 dark:bg-[#450A0A]/85 border-red-400 dark:border-[#EF4444] text-red-700 dark:text-[#FECACA]'
                          : isSelected
                          ? 'bg-[#EEF4FF] border-[#2563EB] text-[#181A1F] dark:bg-[#172554]/80 dark:border-[#3B82F6] dark:text-[#DBEAFE] dark:shadow-[0_0_18px_-4px_rgba(59,130,246,0.42)]'
                          : 'kanji-card-idle text-[#181A1F] dark:text-[#FBF7F7]'
                      }`}
                    >
                      {p.char}
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Meanings + Readings */}
              <div className="flex flex-col gap-2.5">
                {currentQ.rightItems.map((r) => {
                  const isMatched = matchedChars.includes(r.char);
                  const isWrong = matchWrongFlash?.right === r.char;
                  return (
                    <button
                      key={`R-${r.char}`}
                      type="button"
                      disabled={isMatched || checkedState !== 'idle'}
                      onClick={() => handleMatchRightClick(r.char)}
                      className={`h-16 px-3 rounded-2xl border text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer disabled:cursor-default flex items-center justify-center text-center leading-tight ${
                        isMatched
                          ? 'bg-[#EEF4FF]/70 dark:bg-[#172554]/75 border-[#BFDBFE] dark:border-[#3B82F6]/80 text-[#2563EB]/65 dark:text-[#93C5FD]'
                          : isWrong
                          ? 'bg-red-50 dark:bg-[#450A0A]/85 border-red-400 dark:border-[#EF4444] text-red-700 dark:text-[#FECACA]'
                          : 'kanji-card-idle text-[#181A1F] dark:text-[#FBF7F7]'
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {checkedState === 'correct' && (
            <div className="rounded-2xl p-4 bg-[#EEF4FF] dark:bg-[#172554]/85 border border-[#BFDBFE] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_22px_-4px_rgba(59,130,246,0.42)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Sparkles className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Pairs matched! +20 XP</span>
              </div>
              <button
                type="button"
                onClick={() => advanceOrFinish()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#2563EB] dark:to-[#1D4ED8] dark:hover:from-[#3B82F6] dark:hover:to-[#2563EB] rounded-xl transition-all duration-200 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* QUIZ & WORDS PRACTICE MCQ VIEWS */}
      {currentQ &&
        currentQ.kind !== 'anki_card' &&
        currentQ.kind !== 'write_kanji' &&
        currentQ.kind !== 'duo_tile_word' &&
        currentQ.kind !== 'duo_match_pairs' && (
          <div className="flex flex-col gap-4">
            {/* Prompt Card */}
            <div className="surface-card rounded-2xl p-6 flex flex-col items-center text-center gap-3">
              {currentQ.kind === 'choose_kanji' && (
                <>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Choose the matching Kanji
                  </span>
                  <div className="flex items-center gap-2.5 flex-wrap justify-center">
                    <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      {getKanaLabel(currentQ.kanji)}
                    </h2>
                    <span className="text-base font-mono-num font-semibold text-[#2563EB] dark:text-[#FDA4AF]">
                      ({getReadingLabel(currentQ.kanji)})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(
                          getKanjiSpokenReading(currentQ.kanji),
                          soundEnabled
                        )
                      }
                      className="p-2 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-base font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                    Meaning: “{currentQ.kanji.m.slice(0, 2).join(', ')}”
                    {currentQ.kanji.ur && currentQ.kanji.ur.length > 0
                      ? ` · ${formatRomanUrduMeanings(currentQ.kanji, 2)}`
                      : ''}
                  </p>
                </>
              )}

              {currentQ.kind === 'choose_reading' && (
                <>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Select the reading &amp; meaning
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-jp text-7xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none">
                      {currentQ.kanji.c}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(
                          getKanjiSpokenReading(currentQ.kanji),
                          soundEnabled
                        )
                      }
                      className="p-2.5 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {currentQ.kind === 'listen_pick' && (
                <>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Listen &amp; pick the Kanji
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(
                        getKanjiSpokenReading(currentQ.kanji),
                        soundEnabled
                      )
                    }
                    className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-[#181A1F] dark:text-[#FBF7F7] font-bold transition-all duration-200 cursor-pointer"
                  >
                    <Volume2 className="w-6 h-6 text-[#2563EB] dark:text-[#FDA4AF]" />
                    <span>Tap to Play Audio</span>
                  </button>
                  <p className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                    Meaning clue: “{currentQ.kanji.m[0]}”
                    {currentQ.kanji.ur?.[0] ? ` (${currentQ.kanji.ur[0]})` : ''}
                  </p>
                </>
              )}

              {currentQ.kind === 'word_meaning' && (
                <>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Word Formed From Your Kanji
                  </span>
                  <div className="flex items-center gap-2.5 flex-wrap justify-center">
                    <span className="font-jp text-5xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      {currentQ.word.w}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentQ.word.r, soundEnabled)}
                      className="p-2 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                    {currentQ.word.r} ({toRomaji(currentQ.word.r)})
                  </p>
                </>
              )}

              {currentQ.kind === 'word_fill' && (
                <>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B6472] dark:text-[#DFC2C5]">
                    Complete the word
                  </span>
                  <div className="flex items-center gap-2.5 flex-wrap justify-center">
                    <span className="font-jp text-5xl font-bold text-[#181A1F] dark:text-[#FBF7F7] tracking-wider">
                      {checkedState === 'idle' ? currentQ.masked : currentQ.word.w}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentQ.word.r, soundEnabled)}
                      className="p-2 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#2563EB] dark:text-[#FDA4AF] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                    {currentQ.word.r} ({toRomaji(currentQ.word.r)}) · “
                    {currentQ.word.m[0]}”
                  </p>
                </>
              )}
            </div>

            {/* 4 Options */}
            <div className="grid grid-cols-2 gap-3">
              {currentQ.kind === 'word_meaning'
                ? currentQ.optionWords.map((ow, idx) => {
                    const isSelected = selectedOption === ow.w;
                    const isAnswer = ow.w === currentQ.word.w;
                    let cls = 'kanji-card-idle';
                    if (checkedState === 'idle' && isSelected) {
                      cls =
                        'bg-[#EEF4FF] border-[#2563EB] shadow-[0_14px_28px_-8px_rgba(37,99,235,0.28)] dark:bg-[#172554]/75 dark:border-[#3B82F6] dark:shadow-[0_0_20px_-4px_rgba(59,130,246,0.42)]';
                    } else if (checkedState !== 'idle') {
                      if (isAnswer)
                        cls =
                          'bg-[#EEF4FF] dark:bg-[#172554]/90 border-[#2563EB] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_24px_-4px_rgba(59,130,246,0.52)]';
                      else if (isSelected)
                        cls =
                          'bg-red-50 dark:bg-[#450A0A]/90 border-red-400 dark:border-[#EF4444] text-red-700 dark:text-[#FECACA] dark:shadow-[0_0_20px_-4px_rgba(239,68,68,0.42)]';
                    }
                    return (
                      <button
                        key={`${ow.w}-${idx}`}
                        type="button"
                        disabled={checkedState !== 'idle'}
                        onClick={() => setSelectedOption(ow.w)}
                        className={`relative rounded-2xl border p-5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span className="text-sm font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                          {ow.m[0]}
                        </span>
                        {checkedState !== 'idle' && (
                          <span className="text-xs text-[#5B6472] dark:text-[#DFC2C5]">
                            {ow.w} ({ow.r})
                          </span>
                        )}
                      </button>
                    );
                  })
                : currentQ.options.map((opt) => {
                    const isSelected = selectedOption === opt.c;
                    const isAnswer = opt.c === currentQ.kanji.c;
                    let cls = 'kanji-card-idle';
                    if (checkedState === 'idle' && isSelected) {
                      cls =
                        'bg-[#EEF4FF] border-[#2563EB] shadow-[0_14px_28px_-8px_rgba(37,99,235,0.28)] dark:bg-[#172554]/75 dark:border-[#3B82F6] dark:shadow-[0_0_20px_-4px_rgba(59,130,246,0.42)]';
                    } else if (checkedState !== 'idle') {
                      if (isAnswer)
                        cls =
                          'bg-[#EEF4FF] dark:bg-[#172554]/90 border-[#2563EB] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_24px_-4px_rgba(59,130,246,0.52)]';
                      else if (isSelected)
                        cls =
                          'bg-red-50 dark:bg-[#450A0A]/90 border-red-400 dark:border-[#EF4444] text-red-700 dark:text-[#FECACA] dark:shadow-[0_0_20px_-4px_rgba(239,68,68,0.42)]';
                    }

                    return (
                      <button
                        key={opt.c}
                        type="button"
                        disabled={checkedState !== 'idle'}
                        onClick={() => {
                          setSelectedOption(opt.c);
                          if (currentQ.kind === 'choose_reading') {
                            speakJapanese(
                              getKanjiSpokenReading(opt),
                              soundEnabled
                            );
                          }
                        }}
                        className={`rounded-2xl border p-5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {currentQ.kind === 'choose_reading' ? (
                          <>
                            <span className="text-lg font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                              {getReadingLabel(opt) || opt.c}
                            </span>
                            <span className="text-xs font-jp text-[#2563EB] dark:text-[#FDA4AF]">
                              {getKanaLabel(opt)}
                            </span>
                            <span className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                              {opt.m[0]}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="font-jp text-5xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none">
                              {opt.c}
                            </span>
                            {checkedState !== 'idle' && (
                              <span className="text-xs font-medium text-[#5B6472] dark:text-[#DFC2C5] pt-1">
                                {opt.m[0]} · {getReadingLabel(opt)}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
            </div>

            {/* Check / Feedback Bar */}
            {checkedState === 'idle' ? (
              <button
                type="button"
                disabled={!selectedOption}
                onClick={handleCheckMcq}
                className="w-full py-3.5 rounded-2xl text-sm font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] disabled:bg-[#EDE3D3] dark:disabled:bg-[#2C080C] disabled:text-[#8E96A4] dark:disabled:text-[#9F757A] shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
              >
                Check Answer
              </button>
            ) : (
              <div
                className={`rounded-2xl border p-4 flex flex-col gap-3 ${
                  checkedState === 'correct'
                    ? 'bg-[#EEF4FF] dark:bg-[#172554]/85 border-[#BFDBFE] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#DBEAFE] dark:shadow-[0_0_22px_-4px_rgba(59,130,246,0.42)]'
                    : 'bg-red-50 dark:bg-[#450A0A]/85 border-red-200 dark:border-[#EF4444] text-red-800 dark:text-[#FECACA]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col text-sm">
                    <span className="font-bold">
                      {checkedState === 'correct'
                        ? 'Shabash! Sahi jawab!'
                        : currentQ.kind === 'word_meaning'
                        ? `Correct: ${currentQ.word.w} (${currentQ.word.r}) = ${currentQ.word.m[0]}`
                        : `Correct: ${currentQ.kanji.c} (${getReadingLabel(
                            currentQ.kanji
                          )} · ${currentQ.kanji.m[0]})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectKanji(currentQ.kanji.c)}
                      className="text-xs underline text-left opacity-80 hover:opacity-100 cursor-pointer mt-0.5"
                    >
                      Open {currentQ.kanji.c} card →
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => advanceOrFinish()}
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                      checkedState === 'correct'
                        ? 'text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#2563EB] dark:to-[#1D4ED8] dark:hover:from-[#3B82F6] dark:hover:to-[#2563EB]'
                        : 'text-white bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {activeFeedbackTip && (
                  <div className="pt-2 border-t border-black/10 dark:border-white/15 text-xs flex items-start gap-2 opacity-90 leading-relaxed">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-[#FDA4AF]" />
                    <span>{activeFeedbackTip}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
    </div>
  );
};
