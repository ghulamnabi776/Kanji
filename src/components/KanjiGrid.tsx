import React, { useMemo, useState } from 'react';
import { JlptLevel, KanjiEntry } from '../types/kanji';
import { UI_COPY } from '../utils/i18n';
import { scoreKanjiSearchMatch } from '../utils/kana';

interface KanjiGridProps {
  kanjiList: KanjiEntry[];
  selectedChar: string;
  searchQuery: string;
  combineMode: boolean;
  slot1: string;
  slot2: string;
  onSelectKanji: (kanji: KanjiEntry) => void;
}

type LevelFilter = 'ALL' | JlptLevel;
type StrokeBucket = 'ALL' | '1-4' | '5-8' | '9-12' | '13+';

export const KanjiGrid: React.FC<KanjiGridProps> = ({
  kanjiList,
  selectedChar,
  searchQuery,
  combineMode,
  slot1,
  slot2,
  onSelectKanji,
}) => {
  const t = UI_COPY;

  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [strokeFilter, setStrokeFilter] = useState<StrokeBucket>('ALL');

  const counts = useMemo(() => {
    const n5 = kanjiList.filter((k) => k.l === 'N5').length;
    const n4 = kanjiList.filter((k) => k.l === 'N4').length;
    const n3 = kanjiList.filter((k) => k.l === 'N3').length;
    return { all: kanjiList.length, n5, n4, n3 };
  }, [kanjiList]);

  const filteredKanji = useMemo(() => {
    const q = searchQuery.trim();

    const filtered = kanjiList.filter((k) => {
      if (levelFilter !== 'ALL' && k.l !== levelFilter) return false;

      if (strokeFilter === '1-4' && (k.sc < 1 || k.sc > 4)) return false;
      if (strokeFilter === '5-8' && (k.sc < 5 || k.sc > 8)) return false;
      if (strokeFilter === '9-12' && (k.sc < 9 || k.sc > 12)) return false;
      if (strokeFilter === '13+' && k.sc < 13) return false;

      if (!q) return true;
      return scoreKanjiSearchMatch(k, q) > 0;
    });

    if (!q) return filtered;
    return [...filtered].sort(
      (a, b) => scoreKanjiSearchMatch(b, q) - scoreKanjiSearchMatch(a, q)
    );
  }, [kanjiList, levelFilter, strokeFilter, searchQuery]);

  return (
    <section
      id="atlas"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              { id: 'ALL', label: `${t.allLevels} (${counts.all})` },
              { id: 'N5', label: `N5 (${counts.n5})` },
              { id: 'N4', label: `N4 (${counts.n4})` },
              { id: 'N3', label: `N3 (${counts.n3})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLevelFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 font-mono-num cursor-pointer ${
                levelFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">
            {t.strokesLabel}:
          </span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: t.allLevels },
                { id: '1-4', label: '1–4' },
                { id: '5-8', label: '5–8' },
                { id: '9-12', label: '9–12' },
                { id: '13+', label: '13+' },
              ] as const
            ).map((bucket) => (
              <button
                key={bucket.id}
                type="button"
                onClick={() => setStrokeFilter(bucket.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 font-mono-num cursor-pointer ${
                  strokeFilter === bucket.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {bucket.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className={combineMode ? 'font-semibold text-[#C83E37]' : ''}>
          {combineMode ? t.clickToCombineHint : t.clickToInspectHint}
        </span>
        <span className="font-mono-num">
          {t.kanjiCountSummary} {filteredKanji.length} / {kanjiList.length}
        </span>
      </div>

      {filteredKanji.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 xl:grid-cols-10 gap-2.5">
          {filteredKanji.map((kanji) => {
            const isInSlot = kanji.c === slot1 || kanji.c === slot2;
            const primaryReading = kanji.on[0] || kanji.kun[0] || '';
            const primaryMeaning = kanji.m[0] || '';

            return (
              <button
                key={kanji.c}
                type="button"
                onClick={() => onSelectKanji(kanji)}
                className={`group p-2.5 rounded-lg border-2 text-left transition-all flex flex-col items-center justify-between gap-1 cursor-pointer active:border-[#2563EB] active:ring-2 active:ring-[#2563EB]/30 ${
                  isInSlot
                    ? 'border-[#C83E37] bg-[#C83E37]/8 ring-2 ring-[#C83E37]/20'
                    : 'border-slate-200 bg-white hover:border-[#3B82F6]/60 hover:bg-slate-50'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                  <span
                    className={
                      kanji.l === 'N5'
                        ? 'text-emerald-700 font-semibold'
                        : kanji.l === 'N4'
                        ? 'text-sky-700 font-semibold'
                        : 'text-slate-600 font-semibold'
                    }
                  >
                    {kanji.l}
                  </span>
                  <span>{kanji.sc}画</span>
                </div>

                <span className="font-jp text-3xl font-bold text-slate-900 leading-tight my-0.5">
                  {kanji.c}
                </span>

                <div className="w-full text-center flex flex-col">
                  <span className="font-jp text-[11px] font-medium text-slate-600 truncate">
                    {primaryReading}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate capitalize">
                    {primaryMeaning}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-sm text-slate-500">
          No Kanji matched the current filter or search query.
        </div>
      )}
    </section>
  );
};
