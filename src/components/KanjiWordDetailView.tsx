import React, { useMemo } from 'react';
import { ArrowLeft, BookOpen, Lightbulb, Search } from 'lucide-react';
import { CompoundWord, JlptLevel, KanjiEntry } from '../types/kanji';
import { toRomaji } from '../utils/kana';
import { AnyKanjiMeta, buildConceptualStory } from '../utils/mnemonic';

interface KanjiWordDetailViewProps {
  kanji: KanjiEntry;
  word: CompoundWord;
  allKanjiWords: CompoundWord[];
  kanjiLookup: (ch: string) => AnyKanjiMeta | null;
  onBackToKanji: () => void;
  onOpenRadicals: () => void;
  onBackHome: (filterLevel?: 'ALL' | JlptLevel) => void;
  onSelectWord: (word: CompoundWord) => void;
  onInspectKanji: (kanjiChar: string) => void;
  onSelectInCombiner: (word: string) => void;
}

export const KanjiWordDetailView: React.FC<KanjiWordDetailViewProps> = ({
  kanji,
  word,
  allKanjiWords,
  kanjiLookup,
  onBackToKanji,
  onOpenRadicals,
  onBackHome,
  onSelectWord,
  onInspectKanji,
  onSelectInCombiner,
}) => {
  const storyData = useMemo(
    () => buildConceptualStory(word, kanjiLookup),
    [word, kanjiLookup]
  );

  return (
    <div className="flex flex-col gap-8 pb-10">
      {/* Breadcrumb & Tab Switcher */}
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
          <span className="text-[#181A1F] dark:text-[#FBF7F7] font-medium font-jp">
            {word.w}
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
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs font-jp cursor-default"
          >
            {word.w}
          </button>
        </div>
      </div>

      {/* Top: Combined Word Hero */}
      <section className="flex flex-col items-center text-center gap-2.5 max-w-xl mx-auto">
        <div className="font-jp text-[72px] sm:text-[88px] font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none select-text">
          {word.w}
        </div>
        <div className="flex items-baseline flex-wrap justify-center gap-2.5 text-lg sm:text-xl font-medium">
          <span className="font-jp text-[#181A1F] dark:text-[#FDA4AF] font-semibold">
            {word.r}
          </span>
          <span className="text-[#5B6472] dark:text-[#DFC2C5] font-mono-num">
            ({toRomaji(word.r)})
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#181A1F] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] rounded-xl">
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              {word.isCustom ? 'Saved Word' : `JLPT ${word.j}`}
              {word.p ? ` · ${word.p}` : ''}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onSelectInCombiner(word.w)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.55)] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Open in Search</span>
          </button>
        </div>
      </section>

      {/* Sculptural Detail Cards */}
      <div className="max-w-2xl mx-auto w-full flex flex-col gap-4">
        {/* Meaning Card */}
        <section className="surface-card rounded-2xl p-6 text-center flex flex-col gap-2">
          <span className="text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
            Meaning
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-[#181A1F] dark:text-[#FBF7F7] leading-snug">
            {word.m.join('; ')}
          </p>
        </section>

        {/* Kanji Breakdown (All Kanji inside this word) */}
        {storyData.components.length > 0 && (
          <section className="surface-card rounded-2xl p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                Kanji Combined in「<span className="font-jp">{word.w}</span>」
              </span>
              <span className="text-[11px] text-[#8E96A4] dark:text-[#C7A4A8]">
                Tap any Kanji to inspect
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {storyData.components.map((comp, idx) => (
                <button
                  key={`${comp.char}-${idx}`}
                  type="button"
                  onClick={() => onInspectKanji(comp.char)}
                  className="rounded-xl border kanji-card-idle p-4 flex flex-col items-center text-center gap-1 cursor-pointer active:scale-[0.985]"
                >
                  <span className="font-jp text-4xl font-medium text-[#181A1F] dark:text-[#FBF7F7] leading-none">
                    {comp.char}
                  </span>
                  <span className="text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] pt-1">
                    {comp.meta
                      ? comp.meta.m.slice(0, 2).join(', ')
                      : comp.primaryMeaning}
                  </span>
                  {comp.meta && (
                    <span className="text-[11px] font-mono-num text-[#5B6472] dark:text-[#DFC2C5] truncate w-full">
                      {comp.meta.kun[0]
                        ? toRomaji(comp.meta.kun[0]).replace(/\./g, '')
                        : comp.meta.on[0]
                        ? toRomaji(comp.meta.on[0])
                        : ''}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Conceptual Story Card */}
        <section className="surface-card rounded-2xl p-6 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-[#FDA4AF]">
            <Lightbulb className="w-4 h-4" />
            <span>Concept &amp; Memory Tip (Roman Urdu &amp; Romaji)</span>
          </div>
          <p className="text-base text-[#181A1F] dark:text-[#FBF7F7] leading-relaxed">
            {word.notes ? `${word.notes} — ${storyData.story}` : storyData.story}
          </p>
        </section>
      </div>

      {/* Sibling Words Formed With This Kanji */}
      {allKanjiWords.length > 1 && (
        <section className="max-w-5xl mx-auto w-full surface-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-3">
            <h2 className="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
              More Words With「<span className="font-jp">{kanji.c}</span>」
            </h2>
            <span className="text-xs font-mono-num font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
              {allKanjiWords.length} Words
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {allKanjiWords.map((item, idx) => {
              const isCurrent = item.w === word.w && item.r === word.r;
              return (
                <button
                  key={`${item.w}-${item.r}-${idx}`}
                  type="button"
                  onClick={() => onSelectWord(item)}
                  className={`rounded-xl border p-3 flex flex-col items-center text-center gap-1 cursor-pointer active:scale-[0.985] ${
                    isCurrent
                      ? 'kanji-card-glow text-[#181A1F] dark:text-[#FBF7F7]'
                      : 'kanji-card-idle text-[#181A1F] dark:text-[#FBF7F7]'
                  }`}
                >
                  <span className="font-jp text-2xl font-medium leading-tight break-all">
                    {item.w}
                  </span>
                  <span className="text-[11px] font-mono-num truncate w-full text-[#5B6472] dark:text-[#DFC2C5]">
                    {item.r}
                  </span>
                  <span className="text-xs line-clamp-1 w-full text-[#181A1F] dark:text-[#FBF7F7] font-medium">
                    {item.m[0]}
                  </span>
                  <span
                    className={`text-[10px] font-bold ${
                      isCurrent
                        ? 'text-[#2563EB] dark:text-[#FDA4AF]'
                        : 'text-[#5B6472] dark:text-[#DFC2C5]'
                    }`}
                  >
                    {item.isCustom ? 'Saved' : item.j}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
