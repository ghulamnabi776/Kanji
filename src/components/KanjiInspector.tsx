import React from 'react';
import { ArrowDown, Layers, Plus } from 'lucide-react';
import { KanjiEntry } from '../types/kanji';
import { formatRomanUrduMeanings, UI_COPY } from '../utils/i18n';
import { toRomaji } from '../utils/kana';

interface KanjiInspectorProps {
  kanji: KanjiEntry;
  vocabCount: number;
  onStartCombine: (kanjiChar: string) => void;
  onAddWordWithKanji: (kanjiChar: string) => void;
  onJumpToVocab: () => void;
}

export const KanjiInspector: React.FC<KanjiInspectorProps> = ({
  kanji,
  vocabCount,
  onStartCombine,
  onAddWordWithKanji,
  onJumpToVocab,
}) => {
  const t = UI_COPY;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      <div className="flex flex-col gap-5">
        {/* Top Identity Row */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
              <span className="font-jp text-5xl font-bold text-slate-900 leading-none">
                {kanji.c}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span className="font-semibold text-[#C83E37]">JLPT {kanji.l}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {kanji.sc} {t.strokesLabel}
                </span>
                {kanji.g && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.gradeLabel} {kanji.g}
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-900 leading-snug capitalize">
                {kanji.m.slice(0, 3).join(', ')}
              </h2>
            </div>
          </div>
        </div>

        {/* Onyomi */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-sky-700">
            {t.onyomiLabel}
          </span>
          {kanji.on.length > 0 ? (
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {kanji.on.map((reading, idx) => (
                <div key={idx} className="inline-flex items-baseline gap-1.5">
                  <span className="font-jp text-lg font-semibold text-slate-900">
                    {reading}
                  </span>
                  <span className="text-xs text-slate-500 font-mono-num">
                    ({toRomaji(reading)})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-sm text-slate-400">{t.noReadings}</span>
          )}
        </div>

        {/* Kunyomi */}
        <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-4">
          <span className="text-xs font-semibold text-emerald-700">
            {t.kunyomiLabel}
          </span>
          {kanji.kun.length > 0 ? (
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {kanji.kun.map((reading, idx) => (
                <div key={idx} className="inline-flex items-baseline gap-1.5">
                  <span className="font-jp text-lg font-semibold text-slate-900">
                    {reading}
                  </span>
                  <span className="text-xs text-slate-500 font-mono-num">
                    ({toRomaji(reading)})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-sm text-slate-400">{t.noReadings}</span>
          )}
        </div>

        {/* Meanings */}
        <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-4">
          <span className="text-xs font-semibold text-slate-500">
            {t.meaningLabel}
          </span>
          <p className="text-sm text-slate-700 leading-relaxed capitalize">
            {kanji.m.join(' · ')}
          </p>
          {kanji.ur && kanji.ur.length > 0 && (
            <p className="text-xs text-[#2A607A] leading-relaxed">
              <span className="font-semibold">Roman Urdu:</span>{' '}
              {formatRomanUrduMeanings(kanji)}
            </p>
          )}
        </div>
      </div>

      {/* Actions & Vocabulary Jump */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onStartCombine(kanji.c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t.combineWithAnother}</span>
          </button>
          <button
            type="button"
            onClick={() => onAddWordWithKanji(kanji.c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.addWordWithKanji}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onJumpToVocab}
          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer"
        >
          <span>
            Explore all {vocabCount} JLPT N5–N3 words &amp; conceptual stories for「{kanji.c}」
          </span>
          <ArrowDown className="w-3.5 h-3.5 text-[#C83E37] shrink-0" />
        </button>
      </div>
    </div>
  );
};
