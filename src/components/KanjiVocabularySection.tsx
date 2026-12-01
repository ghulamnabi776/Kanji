import React, { useMemo, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { CompoundWord, KanjiEntry } from '../types/kanji';
import { extractKanjiChars, toRomaji } from '../utils/kana';

interface KanjiVocabularySectionProps {
  kanji: KanjiEntry;
  vocabList: CompoundWord[];
  customWords: CompoundWord[];
  onOpenWord: (word: CompoundWord, allWords: CompoundWord[]) => void;
}

type LevelScope = 'ALL' | 'N5' | 'N4' | 'N3';

export const KanjiVocabularySection: React.FC<KanjiVocabularySectionProps> = ({
  kanji,
  vocabList,
  customWords,
  onOpenWord,
}) => {
  const [levelScope, setLevelScope] = useState<LevelScope>('ALL');

  const allMatchingWords = useMemo(() => {
    const custom = customWords.filter((w) => w.w.includes(kanji.c));
    const jlpt = vocabList.filter(
      (w) =>
        (w.j === 'N5' || w.j === 'N4' || w.j === 'N3') &&
        w.w.includes(kanji.c)
    );

    const levelRank = (j?: string) =>
      j === 'N5' ? 1 : j === 'N4' ? 2 : j === 'N3' ? 3 : 0;

    const sortedJlpt = [...jlpt].sort((a, b) => {
      const lr = levelRank(a.j) - levelRank(b.j);
      if (lr !== 0) return lr;
      const aCount = extractKanjiChars(a.w).length;
      const bCount = extractKanjiChars(b.w).length;
      if (aCount !== bCount)
        return bCount >= 2 && aCount < 2 ? 1 : aCount >= 2 && bCount < 2 ? -1 : 0;
      return a.w.length - b.w.length;
    });

    return [...custom, ...sortedJlpt];
  }, [kanji.c, vocabList, customWords]);

  const counts = useMemo(() => {
    return {
      all: allMatchingWords.length,
      n5: allMatchingWords.filter((w) => w.j === 'N5').length,
      n4: allMatchingWords.filter((w) => w.j === 'N4').length,
      n3: allMatchingWords.filter((w) => w.j === 'N3').length,
    };
  }, [allMatchingWords]);

  const filteredWords = useMemo(() => {
    return allMatchingWords.filter((w) => {
      if (levelScope !== 'ALL' && w.j !== levelScope) return false;
      return true;
    });
  }, [allMatchingWords, levelScope]);

  return (
    <section id="kanji-vocab" className="w-full flex flex-col gap-5 pt-2">
      {/* Section Heading & Level Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
            <BookOpen className="w-3.5 h-3.5" />
            <span>JLPT N5–N3 Combined &amp; Related Words</span>
          </div>
          <h3 className="font-serif-editorial text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            Words Formed With 「<span className="font-jp">{kanji.c}</span>」{' '}
            <span className="font-mono-num text-base font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
              ({filteredWords.length})
            </span>
          </h3>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EDE3D3] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl self-start sm:self-auto">
          {(
            [
              { id: 'ALL', label: `All (${counts.all})` },
              { id: 'N5', label: `N5 (${counts.n5})` },
              { id: 'N4', label: `N4 (${counts.n4})` },
              { id: 'N3', label: `N3 (${counts.n3})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLevelScope(tab.id)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 font-mono-num cursor-pointer ${
                levelScope === tab.id
                  ? 'bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs'
                  : 'text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sculptural Grid of Word Cards */}
      {filteredWords.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filteredWords.map((word, idx) => (
            <button
              key={`${word.w}-${word.r}-${idx}`}
              type="button"
              onClick={() => onOpenWord(word, allMatchingWords)}
              className="rounded-xl border kanji-card-idle p-3.5 flex flex-col items-center justify-between text-center gap-1.5 cursor-pointer select-none active:scale-[0.985]"
            >
              <span className="font-jp text-2xl sm:text-3xl font-medium text-[#181A1F] dark:text-[#FBF7F7] leading-tight break-all">
                {word.w}
              </span>

              <span className="text-[11px] font-mono-num text-[#5B6472] dark:text-[#DFC2C5] truncate w-full">
                {word.r} · {toRomaji(word.r)}
              </span>

              <span className="text-xs font-medium text-[#181A1F] dark:text-[#FBF7F7] line-clamp-2 leading-snug">
                {word.m[0]}
              </span>

              <span className="text-[11px] font-bold text-[#2563EB] dark:text-[#FDA4AF] pt-0.5">
                {word.isCustom ? 'Saved' : word.j}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#5B6472] dark:text-[#DFC2C5]">
          No N5–N3 words match the selected filter for「{kanji.c}」.
        </div>
      )}
    </section>
  );
};
