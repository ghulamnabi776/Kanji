import React, { useMemo } from 'react';
import { ArrowRight, Layers, Lightbulb, Plus, Search, X } from 'lucide-react';
import { CompoundWord, KanjiEntry } from '../types/kanji';
import { UI_COPY } from '../utils/i18n';
import { extractKanjiChars, toRomaji } from '../utils/kana';
import { AnyKanjiMeta, buildConceptualStory } from '../utils/mnemonic';

interface CompoundSearchWorkspaceProps {
  query: string;
  onQueryChange: (val: string) => void;
  slot1: string;
  slot2: string;
  onClearSlots: () => void;
  combineMode: boolean;
  onToggleCombineMode: () => void;
  kanjiMap: Map<string, KanjiEntry>;
  kanjiLookup: (ch: string) => AnyKanjiMeta | null;
  vocabList: CompoundWord[];
  customWords: CompoundWord[];
  onInspectKanji: (kanjiChar: string) => void;
  onOpenAddWord: (prefillKanji?: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const QUICK_PAIRS = [
  { k1: '日', k2: '本', label: '日本' },
  { k1: '水', k2: '道', label: '水道' },
  { k1: '水', k2: '泳', label: '水泳' },
  { k1: '学', k2: '校', label: '学校' },
  { k1: '電', k2: '車', label: '電車' },
  { k1: '天', k2: '気', label: '天気' },
];

export const CompoundSearchWorkspace: React.FC<CompoundSearchWorkspaceProps> = ({
  query,
  onQueryChange,
  slot1,
  slot2,
  onClearSlots,
  combineMode,
  onToggleCombineMode,
  kanjiMap,
  kanjiLookup,
  vocabList,
  customWords,
  onInspectKanji,
  onOpenAddWord,
  searchInputRef,
}) => {
  const t = UI_COPY;

  const trimmedQuery = query.trim();
  const queryKanjiChars = useMemo(() => extractKanjiChars(trimmedQuery), [trimmedQuery]);
  const isCompoundSearch = queryKanjiChars.length >= 2;

  const matchedCompounds = useMemo(() => {
    if (!trimmedQuery) return [];

    const qLower = trimmedQuery.toLowerCase();
    // Strictly custom words + N5-N3 vocab
    const allSources: CompoundWord[] = [...customWords, ...vocabList];

    if (isCompoundSearch) {
      const exact: CompoundWord[] = [];
      const startsWith: CompoundWord[] = [];
      const containsAll: CompoundWord[] = [];

      for (const item of allSources) {
        if (item.w === trimmedQuery) {
          exact.push(item);
        } else if (item.w.startsWith(trimmedQuery)) {
          startsWith.push(item);
        } else if (
          item.w.includes(trimmedQuery) ||
          queryKanjiChars.every((k) => item.w.includes(k))
        ) {
          containsAll.push(item);
        }
      }

      const sortResults = (arr: CompoundWord[]) =>
        arr.sort((a, b) => {
          if (a.isCustom && !b.isCustom) return -1;
          if (!a.isCustom && b.isCustom) return 1;
          return a.w.length - b.w.length;
        });

      return [
        ...sortResults(exact),
        ...sortResults(startsWith),
        ...sortResults(containsAll),
      ].slice(0, 12);
    }

    if (trimmedQuery.length >= 2 || queryKanjiChars.length === 1) {
      const results: CompoundWord[] = [];
      for (const item of allSources) {
        const rom = toRomaji(item.r).toLowerCase();
        const matches =
          item.w.includes(trimmedQuery) ||
          item.r.includes(trimmedQuery) ||
          rom.includes(qLower) ||
          item.m.some((mean) => mean.toLowerCase().includes(qLower));

        if (matches) {
          results.push(item);
          if (results.length >= 12) break;
        }
      }
      return results.sort((a, b) => {
        if (a.isCustom && !b.isCustom) return -1;
        if (!a.isCustom && b.isCustom) return 1;
        if (a.w === trimmedQuery && b.w !== trimmedQuery) return -1;
        return a.w.length - b.w.length;
      });
    }

    return [];
  }, [trimmedQuery, isCompoundSearch, queryKanjiChars, customWords, vocabList]);

  const componentKanjiDetails = useMemo(() => {
    const uniqueChars = Array.from(new Set(queryKanjiChars));
    return uniqueChars.map((ch) => ({
      char: ch,
      meta: kanjiLookup(ch),
      inCore650: kanjiMap.has(ch),
    }));
  }, [queryKanjiChars, kanjiLookup, kanjiMap]);

  return (
    <section
      id="combiner"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Search Input Row */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-10 py-3 text-sm sm:text-base bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#C83E37] focus:ring-2 focus:ring-[#C83E37]/15 transition-colors font-jp"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  onClearSlots();
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCombineMode}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              combineMode
                ? 'bg-[#C83E37] text-white border-[#C83E37]'
                : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{t.combineModeLabel}</span>
          </button>
        </div>

        {/* Two-Kanji Slot Combiner & Quick Pairs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <span className="text-slate-500">{t.combineSlot1}:</span>
              <span className="font-jp font-bold text-sm text-slate-900 min-w-[1.25rem] text-center">
                {slot1 || '—'}
              </span>
            </div>
            <span className="text-slate-400 font-semibold">+</span>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <span className="text-slate-500">{t.combineSlot2}:</span>
              <span className="font-jp font-bold text-sm text-slate-900 min-w-[1.25rem] text-center">
                {slot2 || '—'}
              </span>
            </div>
            {(slot1 || slot2) && (
              <>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-jp font-bold text-base text-[#C83E37]">
                  {`${slot1}${slot2}`}
                </span>
                <button
                  type="button"
                  onClick={onClearSlots}
                  className="text-xs text-slate-500 hover:text-slate-800 underline ml-1 cursor-pointer"
                >
                  {t.clearCombine}
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500 mr-1">{t.quickExamplesLabel}</span>
            {QUICK_PAIRS.map((pair) => (
              <button
                key={pair.label}
                type="button"
                onClick={() => onQueryChange(pair.label)}
                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 font-jp font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {pair.k1}+{pair.k2}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compound Search Results Panel */}
      {(isCompoundSearch || matchedCompounds.length > 0) && (
        <div className="border-t border-slate-100 pt-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {t.combinedResultsTitle}
              </h3>
              <span className="text-xs font-mono-num text-slate-500">
                ({matchedCompounds.length})
              </span>
            </div>

            {isCompoundSearch && (
              <button
                type="button"
                onClick={() => onOpenAddWord(trimmedQuery)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#C83E37] bg-[#C83E37]/8 hover:bg-[#C83E37]/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {t.addThisWordBtn}: 「{trimmedQuery}」
                </span>
              </button>
            )}
          </div>

          {matchedCompounds.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {matchedCompounds.map((comp, idx) => {
                const { components, story } = buildConceptualStory(comp, kanjiLookup);

                return (
                  <div
                    key={`${comp.w}-${comp.r}-${idx}`}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span
                          className={
                            comp.isCustom
                              ? 'font-semibold text-[#C83E37]'
                              : 'text-slate-500'
                          }
                        >
                          {comp.isCustom ? t.customWordBadge : t.dictionaryMatchBadge}
                        </span>
                        {comp.j && (
                          <span className="font-mono-num font-semibold text-slate-700">
                            JLPT {comp.j}
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-2.5 flex-wrap mt-0.5">
                        <span className="font-jp text-2xl font-bold text-slate-900">
                          {comp.w}
                        </span>
                        <span className="font-jp text-sm font-semibold text-slate-700">
                          {comp.r}
                        </span>
                        <span className="text-xs font-mono-num text-slate-500">
                          ({toRomaji(comp.r)})
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 leading-snug mt-0.5">
                        {comp.m.join('; ')}
                      </p>
                    </div>

                    {/* Individual Kanji Meanings inside this Compound */}
                    {components.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                        {components.map((item, kIdx) => (
                          <button
                            key={`${item.char}-${kIdx}`}
                            type="button"
                            onClick={() => onInspectKanji(item.char)}
                            disabled={!kanjiMap.has(item.char)}
                            className="inline-flex items-baseline gap-1.5 px-2.5 py-1 text-xs bg-white border border-slate-200 hover:border-[#C83E37] disabled:opacity-65 rounded-md transition-colors cursor-pointer"
                          >
                            <span className="font-jp font-bold text-sm text-slate-900">
                              {item.char}
                            </span>
                            <span className="text-slate-600">
                              {item.meta ? item.meta.m.slice(0, 2).join(', ') : item.primaryMeaning}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Conceptual Memory Story */}
                    <div className="flex items-start gap-2 pt-2 border-t border-slate-200/70">
                      <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {comp.notes ? `${comp.notes} — ${story}` : story}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-slate-900">
                  {t.noCompoundTitle}
                </p>
                <p className="text-xs text-slate-600">{t.noCompoundDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAddWord(trimmedQuery)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C83E37] hover:bg-[#B0322C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.addThisWordBtn}</span>
              </button>
            </div>
          )}

          {/* Side-by-side Breakdown of Combined Kanji */}
          {componentKanjiDetails.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h4 className="text-xs font-semibold text-slate-500">
                {t.componentBreakdown}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {componentKanjiDetails.map(({ char, meta, inCore650 }) => (
                  <button
                    key={char}
                    type="button"
                    disabled={!inCore650}
                    onClick={() => inCore650 && onInspectKanji(char)}
                    className="text-left p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex items-start gap-3 disabled:opacity-65 cursor-pointer"
                  >
                    <span className="font-jp text-3xl font-bold text-slate-900 shrink-0 leading-none">
                      {char}
                    </span>
                    {meta ? (
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="text-xs text-slate-500 font-mono-num">
                          {meta.l} · {meta.sc} {t.strokesLabel}
                        </div>
                        <div className="text-xs font-semibold text-slate-900 truncate capitalize">
                          {meta.m.slice(0, 3).join(', ')}
                        </div>
                        <div className="text-[11px] text-slate-600 font-jp truncate">
                          On: {meta.on.join('・') || '—'} / Kun:{' '}
                          {meta.kun.join('・') || '—'}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        Kanji metadata unavailable
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
