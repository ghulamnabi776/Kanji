import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Clock,
  Download,
  Filter,
  Home,
  Layers,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  PenTool,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { AddWordModal } from './components/AddWordModal';
import { BrandLogo } from './components/BrandLogo';
import { ExportModal } from './components/ExportModal';
import { HomePracticeView } from './components/HomePracticeView';
import { KanjiDetailView } from './components/KanjiDetailView';
import { KanjiPracticeView } from './components/KanjiPracticeView';
import { KanjiRadicalView } from './components/KanjiRadicalView';
import { KanjiWordDetailView } from './components/KanjiWordDetailView';
import { MyWordsPanel } from './components/MyWordsPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReviewModal } from './components/ReviewModal';
import { SrsReviewView } from './components/SrsReviewView';
import { auth, googleProvider } from './firebase';
import {
  CompoundWord,
  JlptLevel,
  KanjiEntry,
  PartnerKanjiInfo,
} from './types/kanji';
import {
  CloudSyncPayload,
  isFirestoreOfflineError,
  pushCloudSyncState,
  startUserCloudSync,
} from './utils/cloudSync';
import {
  extractKanjiChars,
  matchesWordSearch,
  scoreKanjiSearchMatch,
  toRomaji,
} from './utils/kana';
import { AnyKanjiMeta, buildConceptualStory } from './utils/mnemonic';
import {
  AnkiRating,
  getDueLearnedCount,
  loadSrsMap,
  rateAnkiCard,
  saveSrsMap,
  scheduleNewlyTickedCard,
  SrsRecord,
} from './utils/srs';

const STORAGE_KEY_WORDS = 'kanjikaku_custom_words_v1';
const STORAGE_KEY_LEARNED = 'kanjikaku_learned_v1';
const STORAGE_KEY_THEME = 'kanjikaku_theme_v1';
const LEGACY_KEY_WORDS = 'kanjiatlas_custom_words_v1';
const LEGACY_KEY_LEARNED = 'kanjiatlas_learned_v1';
const LEGACY_KEY_THEME = 'kanjiatlas_theme_v1';

type LevelFilter = 'ALL' | JlptLevel;

const QUICK_PAIRS = [
  { k1: '日', k2: '本', label: '日本' },
  { k1: '水', k2: '道', label: '水道' },
  { k1: '水', k2: '泳', label: '水泳' },
  { k1: '学', k2: '校', label: '学校' },
  { k1: '電', k2: '車', label: '電車' },
];

interface KanjiGridTileProps {
  kanji: KanjiEntry;
  isLearned: boolean;
  isSlot: boolean;
  onCardClick: (kanji: KanjiEntry) => void;
  onToggleLearned: (char: string) => void;
}

const KanjiGridTile: React.FC<KanjiGridTileProps> = React.memo(
  ({ kanji, isLearned, isSlot, onCardClick, onToggleLearned }) => (
    <div
      onClick={() => onCardClick(kanji)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCardClick(kanji);
        }
      }}
      className={`relative rounded-2xl border pt-6 pb-3 px-2 flex flex-col items-center justify-between gap-1.5 cursor-pointer select-none active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] dark:focus-visible:ring-[#FB7185] ${
        isSlot || isLearned ? 'kanji-card-glow' : 'kanji-card-idle'
      }`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleLearned(kanji.c);
        }}
        aria-label={
          isLearned ? `Unmark ${kanji.c} as learned` : `Mark ${kanji.c} as learned`
        }
        className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
          isLearned
            ? 'bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white shadow-[0_4px_12px_rgba(37,99,235,0.45)] dark:from-[#F43F5E] dark:to-[#B91C1C] dark:text-white dark:shadow-[0_0_14px_rgba(244,63,94,0.6)]'
            : 'bg-[#F8F3EA] dark:bg-[#2C080C] border border-[#D4C7B2] dark:border-[#7A1C26] text-transparent hover:border-[#3B82F6] dark:hover:border-[#FB7185] hover:text-[#3B82F6] dark:hover:text-[#FB7185]'
        }`}
      >
        <Check className="w-3.5 h-3.5 stroke-[2.75]" />
      </button>

      <span className="font-jp text-3xl sm:text-4xl font-medium text-[#181A1F] dark:text-[#FBF7F7] leading-none">
        {kanji.c}
      </span>

      <span className="text-xs text-[#5B6472] dark:text-[#DFC2C5] truncate w-full text-center">
        {kanji.m[0]}
      </span>

      <span className="text-[11px] font-bold text-[#181A1F] dark:text-[#FBF7F7]">
        {kanji.l}
      </span>
    </div>
  )
);

export default function App() {
  const [kanjiList, setKanjiList] = useState<KanjiEntry[]>([]);
  const [vocabList, setVocabList] = useState<CompoundWord[]>([]);
  const [partnerMap, setPartnerMap] = useState<Record<string, PartnerKanjiInfo>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const val =
        localStorage.getItem(STORAGE_KEY_THEME) ??
        localStorage.getItem(LEGACY_KEY_THEME);
      return val === 'dark';
    } catch {
      return false;
    }
  });

  const [customWords, setCustomWords] = useState<CompoundWord[]>(() => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY_WORDS) ||
        localStorage.getItem(LEGACY_KEY_WORDS);
      return raw ? (JSON.parse(raw) as CompoundWord[]) : [];
    } catch {
      return [];
    }
  });

  const [learnedChars, setLearnedChars] = useState<string[]>(() => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY_LEARNED) ||
        localStorage.getItem(LEGACY_KEY_LEARNED);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [activeView, setActiveView] = useState<'home' | 'detail' | 'radical' | 'word' | 'practice' | 'hub_practice' | 'review_srs'>('home');
  const [selectedChar, setSelectedChar] = useState<string>('日');
  const [selectedWord, setSelectedWord] = useState<CompoundWord | null>(null);
  const [selectedWordList, setSelectedWordList] = useState<CompoundWord[]>([]);
  const [srsMap, setSrsMap] = useState<Record<string, SrsRecord>>(() => loadSrsMap());

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [showUnlearnedOnly, setShowUnlearnedOnly] = useState<boolean>(false);

  const [combineMode, setCombineMode] = useState<boolean>(false);
  const [slot1, setSlot1] = useState<string>('');
  const [slot2, setSlot2] = useState<string>('');

  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [modalInitialWord, setModalInitialWord] = useState<string>('');
  const [isReviewOpen, setIsReviewOpen] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudReadyUid, setCloudReadyUid] = useState<string | null>(null);
  const [fatalSyncError, setFatalSyncError] = useState<Error | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastSyncedJsonRef = useRef<string>('');
  const latestPayloadRef = useRef<CloudSyncPayload>({
    learnedChars,
    srsMap,
    customWords,
    theme: isDark ? 'dark' : 'light',
  });
  latestPayloadRef.current = {
    learnedChars,
    srsMap,
    customWords,
    theme: isDark ? 'dark' : 'light',
  };

  if (fatalSyncError) {
    throw fatalSyncError;
  }

  // Sync .dark class on <html> and browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#22070A' : '#F5EDE0');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const handleToggleTheme = useCallback(() => {
    const nextDark = !isDark;
    const root = document.documentElement;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    type DocWithVT = Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    const doc = document as DocWithVT;

    if (typeof doc.startViewTransition === 'function' && !prefersReduced) {
      doc.startViewTransition(() => {
        root.classList.toggle('dark', nextDark);
        flushSync(() => {
          setIsDark(nextDark);
        });
      });
      return;
    }

    root.classList.add('theme-switching');
    root.classList.toggle('dark', nextDark);
    setIsDark(nextDark);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, [isDark]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [kRes, vRes, pRes] = await Promise.all([
          fetch('/data/kanji650.json'),
          fetch('/data/vocab_n5_n3.json'),
          fetch('/data/partner_kanji.json'),
        ]);
        if (!kRes.ok || !vRes.ok || !pRes.ok) {
          throw new Error('Failed to load Kanji datasets.');
        }
        const [kData, vData, pData] = (await Promise.all([
          kRes.json(),
          vRes.json(),
          pRes.json(),
        ])) as [KanjiEntry[], CompoundWord[], Record<string, PartnerKanjiInfo>];
        if (!active) return;
        setKanjiList(kData);
        setVocabList(vData);
        setPartnerMap(pData);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load Kanji data.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORDS, JSON.stringify(customWords));
    } catch {
      // ignore
    }
  }, [customWords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LEARNED, JSON.stringify(learnedChars));
    } catch {
      // ignore
    }
  }, [learnedChars]);

  // Google Auth + Cross-Device Cloud Sync lifecycle
  useEffect(() => {
    let active = true;
    let unsubCloud: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }
      setAuthUser(user);
      setCloudReadyUid(null);
      lastSyncedJsonRef.current = '';

      if (!user) return;

      void startUserCloudSync(
        user,
        () => latestPayloadRef.current,
        (remote) => {
          if (!active) return;
          lastSyncedJsonRef.current = JSON.stringify(remote);
          setLearnedChars(remote.learnedChars);
          setSrsMap(() => {
            saveSrsMap(remote.srsMap);
            return remote.srsMap;
          });
          setCustomWords(remote.customWords);
          setIsDark(remote.theme === 'dark');
        },
        (err) => {
          if (!active) return;
          setFatalSyncError(err);
        }
      )
        .then((unsub) => {
          if (!active) {
            unsub();
            return;
          }
          unsubCloud = unsub;
          lastSyncedJsonRef.current = JSON.stringify(latestPayloadRef.current);
          setCloudReadyUid(user.uid);
        })
        .catch((err) => {
          if (!active) return;
          if (isFirestoreOfflineError(err)) {
            setCloudReadyUid(user.uid);
            return;
          }
          setFatalSyncError(
            err instanceof Error ? err : new Error(String(err))
          );
        });
    });

    return () => {
      active = false;
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, []);

  // Re-sync local progress automatically when returning online while signed in
  useEffect(() => {
    const handleOnlineReconnect = () => {
      if (!authUser?.uid) return;
      void pushCloudSyncState(authUser.uid, latestPayloadRef.current).catch(
        () => undefined
      );
    };
    window.addEventListener('online', handleOnlineReconnect);
    return () => window.removeEventListener('online', handleOnlineReconnect);
  }, [authUser?.uid]);

  // Push local changes to Firestore whenever signed-in user modifies progress or theme
  useEffect(() => {
    if (!cloudReadyUid || authUser?.uid !== cloudReadyUid) return;
    const payload: CloudSyncPayload = {
      learnedChars,
      srsMap,
      customWords,
      theme: isDark ? 'dark' : 'light',
    };
    const json = JSON.stringify(payload);
    if (json === lastSyncedJsonRef.current) return;

    const timer = window.setTimeout(() => {
      lastSyncedJsonRef.current = json;
      void pushCloudSyncState(cloudReadyUid, payload).catch((err) => {
        if (isFirestoreOfflineError(err)) return;
        setFatalSyncError(
          err instanceof Error ? err : new Error(String(err))
        );
      });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [learnedChars, srsMap, customWords, isDark, cloudReadyUid, authUser?.uid]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setAuthError(
        'You are offline. Your Kanji progress is saved locally — connect to internet once to sign in and sync with Google.'
      );
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to sign in with Google.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign out right now.'
      );
    }
  }, []);

  const learnedSet = useMemo(() => new Set(learnedChars), [learnedChars]);

  const kanjiMap = useMemo(() => {
    const map = new Map<string, KanjiEntry>();
    for (const k of kanjiList) {
      map.set(k.c, k);
    }
    return map;
  }, [kanjiList]);

  const kanjiLookup = useCallback(
    (ch: string): AnyKanjiMeta | null => {
      return kanjiMap.get(ch) || partnerMap[ch] || null;
    },
    [kanjiMap, partnerMap]
  );

  const activeKanji = useMemo(() => {
    return kanjiMap.get(selectedChar) || kanjiList[0] || null;
  }, [kanjiMap, selectedChar, kanjiList]);

  const toggleLearned = useCallback(
    (char: string) => {
      const wasLearned = learnedSet.has(char);
      setLearnedChars((prev) =>
        prev.includes(char) ? prev.filter((c) => c !== char) : [...prev, char]
      );
      if (!wasLearned) {
        setSrsMap((prevSrs) => {
          if (prevSrs[char]) return prevSrs;
          const nextSrs = {
            ...prevSrs,
            [char]: scheduleNewlyTickedCard(undefined),
          };
          saveSrsMap(nextSrs);
          return nextSrs;
        });
      }
    },
    [learnedSet]
  );

  const scrollTopInstant = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  // Ensure every opened card or tab starts directly at the top after React renders
  useEffect(() => {
    scrollTopInstant();
    const raf = window.requestAnimationFrame(() => scrollTopInstant());
    return () => window.cancelAnimationFrame(raf);
  }, [activeView, selectedChar, selectedWord, scrollTopInstant]);

  // Close left sidebar drawer on Escape key
  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSidebarOpen]);

  const handleRateAnkiCard = useCallback(
    (kanjiChar: string, rating: AnkiRating) => {
      setSrsMap((prev) => {
        const next = {
          ...prev,
          [kanjiChar]: rateAnkiCard(prev[kanjiChar], rating),
        };
        saveSrsMap(next);
        return next;
      });
    },
    []
  );

  const dueLearnedCount = useMemo(
    () => getDueLearnedCount(learnedChars, srsMap),
    [learnedChars, srsMap]
  );

  const openKanjiDetail = useCallback(
    (char: string) => {
      if (kanjiMap.has(char)) {
        setSelectedChar(char);
        setActiveView('detail');
        scrollTopInstant();
      } else if (partnerMap[char]) {
        setActiveView('home');
        setSearchQuery(char);
        scrollTopInstant();
      }
    },
    [kanjiMap, partnerMap, scrollTopInstant]
  );

  const handleCardClick = useCallback(
    (kanji: KanjiEntry) => {
      if (combineMode) {
        if (!slot1) {
          setSlot1(kanji.c);
          setSearchQuery(kanji.c);
        } else if (!slot2) {
          const combined = `${slot1}${kanji.c}`;
          setSlot2(kanji.c);
          setSearchQuery(combined);
          window.scrollTo({ top: 180, behavior: 'smooth' });
        } else {
          setSlot1(kanji.c);
          setSlot2('');
          setSearchQuery(kanji.c);
        }
        return;
      }
      openKanjiDetail(kanji.c);
    },
    [combineMode, slot1, slot2, openKanjiDetail]
  );

  const handleBackHome = (filter?: LevelFilter) => {
    if (filter) setLevelFilter(filter);
    setActiveView('home');
    scrollTopInstant();
  };

  const handleJumpToKanjiGrid = () => {
    setActiveView('home');
    window.setTimeout(() => {
      document
        .getElementById('all-kanji')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleStartCombine = (kanjiChar: string) => {
    setActiveView('home');
    setCombineMode(true);
    setSlot1(kanjiChar);
    setSlot2('');
    setSearchQuery(kanjiChar);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectInCombiner = (word: string) => {
    setActiveView('home');
    setSearchQuery(word);
    window.scrollTo({ top: 160, behavior: 'smooth' });
  };

  const handleOpenAddWord = (prefill?: string) => {
    setModalInitialWord(prefill || '');
    setIsAddModalOpen(true);
  };

  const handleSaveWord = (newWord: CompoundWord) => {
    setCustomWords((prev) => [newWord, ...prev]);
    setActiveView('home');
    setSearchQuery(newWord.w);
    window.scrollTo({ top: 160, behavior: 'smooth' });
  };

  const handleDeleteWord = (id: string) => {
    setCustomWords((prev) => prev.filter((w) => w.id !== id));
  };

  const handleDownloadOffline = () => {
    if (kanjiList.length === 0) return;
    setIsExportOpen(true);
  };

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const trimmedQuery = searchQuery.trim();
  const deferredTrimmedQuery = deferredSearchQuery.trim();
  const queryKanjiChars = useMemo(
    () => extractKanjiChars(deferredTrimmedQuery),
    [deferredTrimmedQuery]
  );
  const isCompoundSearch = queryKanjiChars.length >= 2;

  const matchedCompounds = useMemo(() => {
    if (!deferredTrimmedQuery) return [];
    const allSources: CompoundWord[] = [...customWords, ...vocabList];

    if (isCompoundSearch) {
      const exact: CompoundWord[] = [];
      const startsWith: CompoundWord[] = [];
      const containsAll: CompoundWord[] = [];

      for (const item of allSources) {
        if (item.w === deferredTrimmedQuery) exact.push(item);
        else if (item.w.startsWith(deferredTrimmedQuery)) startsWith.push(item);
        else if (
          item.w.includes(deferredTrimmedQuery) ||
          queryKanjiChars.every((k) => item.w.includes(k))
        ) {
          containsAll.push(item);
        }
      }

      const sortRes = (arr: CompoundWord[]) =>
        arr.sort((a, b) => {
          if (a.isCustom && !b.isCustom) return -1;
          if (!a.isCustom && b.isCustom) return 1;
          return a.w.length - b.w.length;
        });

      return [
        ...sortRes(exact),
        ...sortRes(startsWith),
        ...sortRes(containsAll),
      ].slice(0, 10);
    }

    if (deferredTrimmedQuery.length >= 2 || queryKanjiChars.length === 1) {
      const results: CompoundWord[] = [];
      for (const item of allSources) {
        if (matchesWordSearch(item, deferredTrimmedQuery)) {
          results.push(item);
          if (results.length >= 10) break;
        }
      }
      return results;
    }
    return [];
  }, [deferredTrimmedQuery, isCompoundSearch, queryKanjiChars, customWords, vocabList]);

  const filteredKanji = useMemo(() => {
    const matched = kanjiList.filter((k) => {
      if (levelFilter !== 'ALL' && k.l !== levelFilter) return false;
      if (showUnlearnedOnly && learnedSet.has(k.c)) return false;
      if (!deferredTrimmedQuery) return true;
      return scoreKanjiSearchMatch(k, deferredTrimmedQuery) > 0;
    });

    if (!deferredTrimmedQuery) return matched;
    return [...matched].sort(
      (a, b) =>
        scoreKanjiSearchMatch(b, deferredTrimmedQuery) -
        scoreKanjiSearchMatch(a, deferredTrimmedQuery)
    );
  }, [kanjiList, levelFilter, showUnlearnedOnly, learnedSet, deferredTrimmedQuery]);

  const learnedTotal = useMemo(
    () => kanjiList.filter((k) => learnedSet.has(k.c)).length,
    [kanjiList, learnedSet]
  );

  const handleSearchSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      searchInputRef.current?.blur();
      const targetId =
        filteredKanji.length === 0 &&
        (isCompoundSearch || matchedCompounds.length > 0)
          ? 'compound-results'
          : 'all-kanji';
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [filteredKanji.length, isCompoundSearch, matchedCompounds.length]
  );
  const learnedPct =
    kanjiList.length > 0
      ? Math.round((learnedTotal / kanjiList.length) * 100)
      : 0;

  const reviewList = useMemo(() => {
    const base =
      levelFilter === 'ALL'
        ? kanjiList
        : kanjiList.filter((k) => k.l === levelFilter);
    const unlearned = base.filter((k) => !learnedSet.has(k.c));
    return unlearned.length > 0 ? unlearned : base;
  }, [kanjiList, levelFilter, learnedSet]);

  return (
    <div className="min-h-screen flex flex-col text-[#181A1F] dark:text-[#FBF7F7]">
      {/* Top Bar: Left Three-Lines Menu + Brand + Right Offline Download */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9]/92 dark:bg-[#22070A]/92 backdrop-blur-md border-b border-[#DDD2C0] dark:border-[#640D14]/75 shadow-[0_6px_22px_-8px_rgba(56,40,20,0.1)] dark:shadow-[0_6px_22px_-8px_rgba(10,0,2,0.65)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#2C090D] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] shadow-[0_6px_14px_-4px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-4px_rgba(10,0,2,0.65)] transition-transform duration-150 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
              {dueLearnedCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2563EB] dark:bg-[#F43F5E] ring-2 ring-[#FFFDF9] dark:ring-[#22070A]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleBackHome('ALL')}
              className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#181A1F] dark:text-[#FBF7F7] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BrandLogo className="w-8 h-8 shadow-xs shrink-0" />
              <span>
                Kanji<span className="text-[#2563EB] dark:text-[#FDA4AF]">Kaku</span>
              </span>
            </button>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadOffline}
              disabled={isLoading || kanjiList.length === 0}
              aria-label="Download Offline HTML"
              title="Download Offline HTML"
              className="inline-flex items-center justify-center w-9 h-9 text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] disabled:opacity-50 rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.28)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.45)] transition-transform duration-150 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Left Navigation Sidebar Drawer */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Sidebar Navigation"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[#F5EDE0] dark:bg-gradient-to-b dark:from-[#2C080C] dark:to-[#180507] border-r border-[#DDD2C0] dark:border-[#640D14] shadow-2xl flex flex-col justify-between p-5">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDD2C0] dark:border-[#640D14]">
                <div className="flex items-center gap-2.5 font-display text-lg font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  <BrandLogo className="w-7 h-7 shrink-0" />
                  <span>
                    Kanji<span className="text-[#2563EB] dark:text-[#FDA4AF]">Kaku</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex flex-col gap-2" aria-label="Sidebar menu">
                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    handleBackHome('ALL');
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    activeView === 'home'
                      ? 'bg-[#FFFDF9] dark:bg-[#3D0D13] text-[#181A1F] dark:text-[#FBF7F7] border border-[#DDD2C0] dark:border-[#FB7185]/40 shadow-xs'
                      : 'text-[#5B6472] dark:text-[#DFC2C5] hover:bg-[#FFFDF9]/80 dark:hover:bg-[#3A0D13]/70 hover:text-[#181A1F] dark:hover:text-[#FBF7F7]'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span>Home</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    handleJumpToKanjiGrid();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    activeView === 'detail' ||
                    activeView === 'radical' ||
                    activeView === 'word' ||
                    activeView === 'practice'
                      ? 'bg-[#FFFDF9] dark:bg-[#3D0D13] text-[#181A1F] dark:text-[#FBF7F7] border border-[#DDD2C0] dark:border-[#FB7185]/40 shadow-xs'
                      : 'text-[#5B6472] dark:text-[#DFC2C5] hover:bg-[#FFFDF9]/80 dark:hover:bg-[#3A0D13]/70 hover:text-[#181A1F] dark:hover:text-[#FBF7F7]'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Kanji</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    setActiveView('hub_practice');
                    scrollTopInstant();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    activeView === 'hub_practice'
                      ? 'bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white shadow-xs'
                      : 'bg-[#EEF4FF] dark:bg-[#640D14]/65 text-[#2563EB] dark:text-[#FDA4AF] border border-[#BFDBFE] dark:border-[#FB7185]/35 hover:bg-[#E0ECFF] dark:hover:bg-[#7A1019]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <PenTool className="w-4 h-4" />
                    <span>Practice</span>
                  </span>
                  {dueLearnedCount > 0 && (
                    <span
                      className={`px-2 py-0.5 text-[11px] font-mono-num font-bold rounded-full leading-none ${
                        activeView === 'hub_practice'
                          ? 'bg-white/25 text-white'
                          : 'bg-[#2563EB] dark:bg-[#E11D48] text-white'
                      }`}
                    >
                      {dueLearnedCount} due
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    setActiveView('review_srs');
                    scrollTopInstant();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    activeView === 'review_srs'
                      ? 'bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white shadow-xs'
                      : 'bg-[#FFFDF9] dark:bg-[#2C080C] text-[#181A1F] dark:text-[#FBF7F7] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Clock className="w-4 h-4" />
                    <span>Review SRS</span>
                  </span>
                  {learnedTotal > 0 && (
                    <span
                      className={`px-2 py-0.5 text-[11px] font-mono-num font-bold rounded-full leading-none ${
                        activeView === 'review_srs'
                          ? 'bg-white/25 text-white'
                          : dueLearnedCount > 0
                          ? 'bg-[#2563EB] dark:bg-[#E11D48] text-white'
                          : 'bg-[#EDE3D3] dark:bg-[#3A0D13] text-[#5B6472] dark:text-[#DFC2C5]'
                      }`}
                    >
                      {dueLearnedCount > 0 ? `${dueLearnedCount} due` : '0 due'}
                    </span>
                  )}
                </button>
              </nav>
            </div>

            <div className="flex flex-col gap-3">
              {/* Google Account Cross-Device Sync Card */}
              <div className="surface-card rounded-2xl p-3.5 flex flex-col gap-2.5">
                {authUser ? (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      {authUser.photoURL ? (
                        <img
                          src={authUser.photoURL}
                          alt={authUser.displayName || 'User'}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full border border-[#DDD2C0] dark:border-[#FB7185]/45 shrink-0 object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#2563EB] dark:bg-[#E11D48] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {(authUser.displayName || authUser.email || 'U')[0].toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#181A1F] dark:text-[#FBF7F7] truncate">
                          {authUser.displayName || 'Google Account'}
                        </div>
                        <div className="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] truncate">
                          {authUser.email}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleGoogleSignOut}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] leading-snug">
                      Sign in with Google to sync ticked Kanji &amp; SRS across devices.
                    </div>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={authBusy}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-xl bg-[#FFFDF9] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#7A1C26]/75 text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                      </svg>
                      <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
                    </button>
                  </>
                )}
              </div>

              <PWAInstallButton variant="sidebar" />
              <div className="surface-card rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7]">
                  <span>JLPT N5–N3 Progress</span>
                  <span className="font-mono-num text-[#2563EB] dark:text-[#FDA4AF]">
                    {learnedPct}%
                  </span>
                </div>
                <div className="w-full h-2 bg-[#E5DAC8] dark:bg-[#2E090D] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300"
                    style={{ width: `${learnedPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#5B6472] dark:text-[#DFC2C5] font-mono-num">
                  {learnedTotal} / {kanjiList.length} Kanji learned
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Workspace Utility Strip: Google Account Sync, Theme Switcher & Add Word */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <PWAInstallButton />
          {authUser ? (
            <div className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] whitespace-nowrap shrink-0">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-lg object-cover shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-lg bg-[#2563EB] dark:bg-[#E11D48] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {(authUser.displayName || authUser.email || 'U')[0].toUpperCase()}
                </span>
              )}
              <span className="max-w-[130px] truncate">
                {authUser.displayName?.split(' ')[0] || authUser.email}
              </span>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                title="Sign out of Google sync"
                aria-label="Sign out of Google sync"
                className="p-1 rounded-lg text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] hover:bg-[#F5EDE0] dark:hover:bg-[#3A0D13] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-60 rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>{authBusy ? 'Signing in...' : 'Google Sign In'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#FDA4AF]" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddWord(trimmedQuery)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_8px_18px_-6px_rgba(24,26,31,0.28)] dark:shadow-[0_8px_18px_-6px_rgba(225,29,72,0.45)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Word</span>
          </button>
        </div>

        {authError && (
          <div className="rounded-xl border border-red-300 dark:border-[#FB7185]/45 bg-red-50 dark:bg-[#3A0C12] px-4 py-2.5 text-xs text-red-700 dark:text-rose-200 flex items-center justify-between gap-3">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              aria-label="Dismiss sign-in error"
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-[#4A1016] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="surface-card rounded-2xl p-12 text-center text-sm text-[#5B6472] dark:text-[#DFC2C5]">
            Loading 650 JLPT N5–N3 Kanji &amp; N5–N3 vocabulary...
          </div>
        ) : loadError ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-red-600 dark:text-rose-300">
            {loadError}
          </div>
        ) : activeView === 'detail' && activeKanji ? (
          <KanjiDetailView
            kanji={activeKanji}
            kanjiList={kanjiList}
            isLearned={learnedSet.has(activeKanji.c)}
            vocabList={vocabList}
            customWords={customWords}
            onBackHome={handleBackHome}
            onToggleLearned={toggleLearned}
            onOpenRadicals={() => {
              setActiveView('radical');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPractice={() => {
              setActiveView('practice');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenWord={(word, allWords) => {
              setSelectedWord(word);
              setSelectedWordList(allWords);
              setActiveView('word');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartCombine={handleStartCombine}
            onAddWordWithKanji={(ch) => handleOpenAddWord(ch)}
          />
        ) : activeView === 'radical' && activeKanji ? (
          <KanjiRadicalView
            kanji={activeKanji}
            kanjiList={kanjiList}
            kanjiLookup={kanjiLookup}
            onBackToKanji={() => {
              setActiveView('detail');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackHome={handleBackHome}
            onSelectRadicalKanji={(ch) => {
              if (kanjiMap.has(ch)) {
                setSelectedChar(ch);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        ) : activeView === 'word' && activeKanji && selectedWord ? (
          <KanjiWordDetailView
            kanji={activeKanji}
            word={selectedWord}
            allKanjiWords={selectedWordList}
            kanjiLookup={kanjiLookup}
            onBackToKanji={() => {
              setActiveView('detail');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenRadicals={() => {
              setActiveView('radical');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackHome={handleBackHome}
            onSelectWord={(w) => {
              setSelectedWord(w);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onInspectKanji={openKanjiDetail}
            onSelectInCombiner={handleSelectInCombiner}
          />
        ) : activeView === 'practice' && activeKanji ? (
          <KanjiPracticeView
            kanji={activeKanji}
            kanjiList={kanjiList}
            isLearned={learnedSet.has(activeKanji.c)}
            onToggleLearned={toggleLearned}
            onBackToKanji={() => {
              setActiveView('detail');
            }}
            onOpenRadicals={() => {
              setActiveView('radical');
            }}
            onBackHome={handleBackHome}
            onSelectKanjiPractice={(ch) => {
              if (kanjiMap.has(ch)) {
                setSelectedChar(ch);
                setActiveView('practice');
              }
            }}
          />
        ) : activeView === 'hub_practice' ? (
          <HomePracticeView
            kanjiList={kanjiList}
            vocabList={vocabList}
            customWords={customWords}
            learnedChars={learnedChars}
            srsMap={srsMap}
            kanjiLookup={kanjiLookup}
            onRateAnkiCard={handleRateAnkiCard}
            onBackHome={() => handleBackHome('ALL')}
            onJumpToKanjiGrid={handleJumpToKanjiGrid}
            onInspectKanji={openKanjiDetail}
          />
        ) : activeView === 'review_srs' ? (
          <SrsReviewView
            kanjiList={kanjiList}
            vocabList={vocabList}
            customWords={customWords}
            learnedChars={learnedChars}
            srsMap={srsMap}
            kanjiLookup={kanjiLookup}
            onRateAnkiCard={handleRateAnkiCard}
            onBackHome={() => handleBackHome('ALL')}
            onJumpToKanjiGrid={handleJumpToKanjiGrid}
            onInspectKanji={openKanjiDetail}
          />
        ) : (
          <div className="flex flex-col gap-10">
            {/* Centered Editorial Hero */}
            <section className="flex flex-col items-center text-center gap-3.5 max-w-2xl mx-auto w-full pt-1">
              <span className="font-jp text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#2563EB] dark:text-[#FDA4AF]">
                漢字筆順辞典 · JLPT N5–N3
              </span>
              <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-[-0.025em] text-[#181A1F] dark:text-[#FBF7F7] leading-[1.1] text-balance">
                Japanese Kanji{' '}
                <span className="relative inline-block">
                  <span className="hero-stroke-accent italic font-semibold pr-0.5">
                    Stroke Order
                  </span>
                  <svg
                    viewBox="0 0 220 12"
                    fill="none"
                    className="w-full h-2.5 -mt-1 pointer-events-none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 8.5C58 2.5 148 2 217 7.5"
                      className="stroke-[#2563EB]/45 dark:stroke-[#FB7185]/65"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                Dictionary
              </h1>
              <p className="text-base sm:text-lg text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed max-w-xl">
                Learn Japanese kanji with interactive stroke order diagrams.
                Master the correct way to write each character.
              </p>

              {/* Standalone Rounded Search Bar Card */}
              <form
                onSubmit={handleSearchSubmit}
                className="w-full mt-2 surface-card rounded-full p-1.5 sm:p-2 text-left"
              >
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-[#5B6472] dark:text-[#DFC2C5] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    enterKeyHint="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Kanji, Romaji (mizu), Hiragana (みず), Katakana (ミズ), English, or combine 日本"
                    className={`w-full pl-11 ${
                      searchQuery ? 'pr-20' : 'pr-11'
                    } py-3 text-sm sm:text-base bg-[#F7F1E7]/75 dark:bg-[#2C080C]/85 border border-[#DDD2C0] dark:border-[#7A1C26]/80 rounded-full text-[#181A1F] dark:text-[#FBF7F7] placeholder:text-[#8E96A4] dark:placeholder:text-[#C7A4A8]/80 focus:outline-none focus:bg-white dark:focus:bg-[#3A0C12] focus:border-[#2563EB] dark:focus:border-[#FB7185] focus:ring-2 focus:ring-[#2563EB]/20 dark:focus:ring-[#FB7185]/25 font-jp transition-all duration-200`}
                  />
                  {searchQuery && (
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSlot1('');
                          setSlot2('');
                        }}
                        aria-label="Clear search"
                        className="p-1.5 text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] rounded-full cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        type="submit"
                        aria-label="Jump to matching Kanji cards"
                        title="Go to cards"
                        className="p-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-white shadow-xs cursor-pointer transition-all"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </form>

              {/* Separate Level Filter & Combiner Controls Card */}
              <div className="w-full surface-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 text-left">
                {/* Level Segmented Tabs */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl">
                  {(
                    [
                      { id: 'ALL', label: 'All' },
                      { id: 'N5', label: 'N5' },
                      { id: 'N4', label: 'N4' },
                      { id: 'N3', label: 'N3' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLevelFilter(tab.id)}
                      className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                        levelFilter === tab.id
                          ? 'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs'
                          : 'text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Filter, Learned Count, Review & Combine Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowUnlearnedOnly((u) => !u)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                        showUnlearnedOnly
                          ? 'bg-[#181A1F] text-white border-[#181A1F] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:border-[#FB7185]/40'
                          : 'bg-[#FFFDF9] dark:bg-[#2C080C] text-[#181A1F] dark:text-[#FBF7F7] border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13]'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>
                        {showUnlearnedOnly ? 'Showing unlearned' : 'Show unlearned'}
                      </span>
                    </button>

                    <div className="px-3 py-2 text-xs font-medium rounded-xl bg-[#EDE3D3]/80 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] font-mono-num whitespace-nowrap shrink-0">
                      <span className="font-bold">{learnedTotal}</span> learned
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCombineMode((m) => !m)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                        combineMode
                          ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:border-[#FB7185]/50'
                          : 'bg-[#FFFDF9] dark:bg-[#2C080C] text-[#5B6472] dark:text-[#DFC2C5] border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] hover:text-[#181A1F] dark:hover:text-[#FBF7F7]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Combine</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsReviewOpen(true)}
                      className="relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#FFFDF9] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] text-[#181A1F] dark:text-[#FBF7F7] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Brain className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#FDA4AF]" />
                      <span>Review</span>
                      <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-mono-num font-bold bg-[#181A1F] dark:bg-[#E11D48] text-white rounded-full leading-none">
                        {reviewList.length}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Two-Kanji Combiner Strip & Quick Pairs */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821] text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#5B6472] dark:text-[#DFC2C5]">Combine:</span>
                    <span className="font-jp font-bold px-2 py-0.5 bg-[#F5EDE0] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded text-[#181A1F] dark:text-[#FBF7F7] min-w-[1.75rem] text-center">
                      {slot1 || '—'}
                    </span>
                    <span className="text-[#8E96A4] dark:text-[#DFC2C5]">+</span>
                    <span className="font-jp font-bold px-2 py-0.5 bg-[#F5EDE0] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded text-[#181A1F] dark:text-[#FBF7F7] min-w-[1.75rem] text-center">
                      {slot2 || '—'}
                    </span>
                    {(slot1 || slot2) && (
                      <>
                        <ArrowRight className="w-3 h-3 text-[#8E96A4]" />
                        <span className="font-jp font-bold text-sm text-[#2563EB] dark:text-[#FDA4AF]">
                          {slot1}
                          {slot2}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {QUICK_PAIRS.map((pair) => (
                      <button
                        key={pair.label}
                        type="button"
                        onClick={() => setSearchQuery(pair.label)}
                        className="px-2 py-0.5 rounded bg-[#F5EDE0] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:border-[#3B82F6] dark:hover:border-[#FB7185] text-[#181A1F] dark:text-[#FBF7F7] font-jp font-medium transition-colors cursor-pointer"
                      >
                        {pair.k1}+{pair.k2}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* "All JLPT Kanji" Section Header & Progress Bar (Always Above Combined Words) */}
            <section id="all-kanji" className="flex flex-col gap-5 scroll-mt-20">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="flex flex-wrap items-center justify-center gap-5 w-full max-w-2xl">
                  <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                    {levelFilter === 'ALL'
                      ? 'All JLPT Kanji'
                      : `JLPT ${levelFilter} Kanji`}
                  </h2>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5] font-mono-num">
                      {learnedTotal}/{kanjiList.length} learned ({learnedPct}%)
                    </span>
                    <div className="w-24 h-2.5 bg-[#E5DAC8] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] dark:bg-gradient-to-r dark:from-[#FB7185] dark:to-[#E11D48] rounded-full transition-all duration-300"
                        style={{ width: `${learnedPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#5B6472] dark:text-[#DFC2C5] max-w-xl">
                  Browse all available kanji from N5, N4, and N3 levels.
                  Click any kanji to see its stroke order, readings, radicals, and vocabulary.
                </p>
                {combineMode && (
                  <p className="text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF]">
                    Combine Mode is active — click any two Kanji tiles below to combine them in the search bar.
                  </p>
                )}
              </div>

              {/* Sculptural Floating Kanji Grid Cards with Blue (Light) / Crimson (Dark) Glow on Learned */}
              {filteredKanji.length > 0 ? (
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3.5">
                  {filteredKanji.map((kanji) => (
                    <KanjiGridTile
                      key={kanji.c}
                      kanji={kanji}
                      isLearned={learnedSet.has(kanji.c)}
                      isSlot={kanji.c === slot1 || kanji.c === slot2}
                      onCardClick={handleCardClick}
                      onToggleLearned={toggleLearned}
                    />
                  ))}
                </div>
              ) : (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#5B6472] dark:text-[#DFC2C5]">
                  No Kanji matched your filter or search query.
                </div>
              )}
            </section>

            {/* Compound Search Results (Displayed Below Kanji Cards) */}
            {(isCompoundSearch || matchedCompounds.length > 0) && (
              <section
                id="compound-results"
                className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 scroll-mt-20"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      Combined Word Meanings (N5–N3)
                    </h2>
                    <span className="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">
                      ({matchedCompounds.length})
                    </span>
                  </div>
                  {isCompoundSearch && (
                    <button
                      type="button"
                      onClick={() => handleOpenAddWord(trimmedQuery)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save「{trimmedQuery}」</span>
                    </button>
                  )}
                </div>

                {matchedCompounds.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {matchedCompounds.map((comp, idx) => {
                      const { components, story } = buildConceptualStory(
                        comp,
                        kanjiLookup
                      );
                      return (
                        <div
                          key={`${comp.w}-${comp.r}-${idx}`}
                          className="p-4 rounded-xl bg-[#F7F1E7]/75 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex flex-col justify-between gap-3"
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between text-xs text-[#5B6472] dark:text-[#DFC2C5]">
                              <span className="font-semibold">
                                {comp.isCustom
                                  ? 'Your Saved Word'
                                  : `JLPT ${comp.j}`}
                              </span>
                              {comp.p && <span>{comp.p}</span>}
                            </div>
                            <div className="flex items-baseline flex-wrap gap-2.5">
                              <span className="font-jp text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                                {comp.w}
                              </span>
                              <span className="font-jp text-sm font-semibold text-[#181A1F] dark:text-[#FDA4AF]">
                                {comp.r}
                              </span>
                              <span className="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">
                                ({toRomaji(comp.r)})
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7]">
                              {comp.m.join('; ')}
                            </p>
                          </div>

                          {components.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]">
                              {components.map((item, kIdx) => (
                                <button
                                  key={`${item.char}-${kIdx}`}
                                  type="button"
                                  onClick={() => openKanjiDetail(item.char)}
                                  className="inline-flex items-baseline gap-1.5 px-2.5 py-1 text-xs bg-[#FFFDF9] dark:bg-[#1D0609] border border-[#DDD2C0] dark:border-[#7A1C26]/75 rounded-md shadow-2xs hover:border-[#3B82F6] dark:hover:border-[#FB7185] transition-all cursor-pointer"
                                >
                                  <span className="font-jp font-bold text-sm text-[#181A1F] dark:text-[#FBF7F7]">
                                    {item.char}
                                  </span>
                                  <span className="text-[#5B6472] dark:text-[#DFC2C5]">
                                    {item.meta
                                      ? item.meta.m.slice(0, 2).join(', ')
                                      : item.primaryMeaning}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="flex items-start gap-2 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]">
                            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">
                              {comp.notes ? `${comp.notes} — ${story}` : story}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#F7F1E7]/75 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7]">
                        No N5–N3 word matched「{trimmedQuery}」yet
                      </p>
                      <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5]">
                        Click “Save” to add this two-Kanji combination with its meaning and memory story.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenAddWord(trimmedQuery)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save as New Word</span>
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* Saved Custom Words */}
            <MyWordsPanel
              customWords={customWords}
              kanjiMap={kanjiMap}
              kanjiLookup={kanjiLookup}
              onAddWord={() => handleOpenAddWord()}
              onDeleteWord={handleDeleteWord}
              onSearchWord={handleSelectInCombiner}
              onInspectKanji={openKanjiDetail}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-[#DDD2C0] dark:border-[#640D14]/75 bg-[#FFFDF9]/85 dark:bg-[#22070A]/90 mt-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B6472] dark:text-[#DFC2C5]">
          <span>KanjiKaku · 650 JLPT N5–N3 Kanji Dictionary</span>
          <span>Stroke diagrams from KanjiVG · Vocabulary strictly N5–N3</span>
        </div>
      </footer>

      <AddWordModal
        isOpen={isAddModalOpen}
        initialKanjiWord={modalInitialWord}
        kanjiLookup={kanjiLookup}
        onClose={() => setIsAddModalOpen(false)}
        onSaveWord={handleSaveWord}
      />

      <ReviewModal
        isOpen={isReviewOpen}
        kanjiList={reviewList}
        learnedSet={learnedSet}
        onToggleLearned={toggleLearned}
        onInspectKanji={openKanjiDetail}
        onClose={() => setIsReviewOpen(false)}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        kanjiList={kanjiList}
        vocabList={vocabList}
        partnerMap={partnerMap}
        customWords={customWords}
        learnedChars={learnedChars}
        srsMap={srsMap}
        isDark={isDark}
      />

      <OfflineIndicator />
    </div>
  );
}
