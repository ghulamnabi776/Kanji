import React from 'react';
import { Lightbulb, Plus, Search, Trash2 } from 'lucide-react';
import { CompoundWord, KanjiEntry } from '../types/kanji';
import { UI_COPY } from '../utils/i18n';
import { extractKanjiChars, toRomaji } from '../utils/kana';
import { AnyKanjiMeta, buildConceptualStory } from '../utils/mnemonic';

interface MyWordsPanelProps {
  customWords: CompoundWord[];
  kanjiMap: Map<string, KanjiEntry>;
  kanjiLookup: (ch: string) => AnyKanjiMeta | null;
  onAddWord: () => void;
  onDeleteWord: (id: string) => void;
  onSearchWord: (word: string) => void;
  onInspectKanji: (kanjiChar: string) => void;
}

export const MyWordsPanel: React.FC<MyWordsPanelProps> = ({
  customWords,
  kanjiMap,
  kanjiLookup,
  onAddWord,
  onDeleteWord,
  onSearchWord,
  onInspectKanji,
}) => {
  const t = UI_COPY;

  return (
    <section
      id="my-words"
      className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-4">
        <div className="flex items-center gap-2">
          <h2 className="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            {t.myWordsTitle}
          </h2>
          <span className="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">
            ({customWords.length})
          </span>
        </div>

        <button
          type="button"
          onClick={onAddWord}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.addWordWithKanji}</span>
        </button>
      </div>

      {customWords.length === 0 ? (
        <div className="py-8 text-center flex flex-col items-center gap-3">
          <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5] max-w-md">
            {t.myWordsEmpty}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {customWords.map((item) => {
            const { story } = buildConceptualStory(item, kanjiLookup);

            return (
              <div
                key={item.id || item.w}
                className="p-4 rounded-xl border border-[#DDD2C0] dark:border-[#6E1821] bg-[#F7F1E7]/75 dark:bg-[#2C080C]/85 shadow-[0_6px_14px_-6px_rgba(56,40,20,0.08)] dark:shadow-[0_6px_14px_-6px_rgba(10,0,2,0.5)] flex flex-col justify-between gap-3 transition-all duration-200"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-jp text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      {item.w}
                    </span>
                    <span className="font-jp text-xs text-[#5B6472] dark:text-[#DFC2C5]">
                      {item.r} ({toRomaji(item.r)})
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#181A1F] dark:text-[#FBF7F7]">
                    {item.m.join(', ')}
                  </p>
                  <div className="flex items-start gap-1.5 pt-1">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500 dark:text-[#FDA4AF] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">
                      {item.notes || story}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]">
                  <div className="flex items-center gap-1">
                    {extractKanjiChars(item.w).map((ch, idx) => (
                      <button
                        key={`${ch}-${idx}`}
                        type="button"
                        disabled={!kanjiMap.has(ch)}
                        onClick={() => onInspectKanji(ch)}
                        className="px-2 py-0.5 text-xs font-jp font-semibold bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:border-[#2563EB] dark:hover:border-[#FB7185] text-[#181A1F] dark:text-[#FBF7F7] rounded disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSearchWord(item.w)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-md transition-colors cursor-pointer"
                    >
                      <Search className="w-3 h-3" />
                      <span>{t.inspectInSearch}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => item.id && onDeleteWord(item.id)}
                      aria-label={t.deleteWord}
                      className="p-1.5 text-[#5B6472] dark:text-[#DFC2C5] hover:text-red-500 dark:hover:text-[#FDA4AF] rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
