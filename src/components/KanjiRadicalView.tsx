import React, { useMemo } from 'react';
import { ArrowLeft, Compass, Lightbulb, Sparkles } from 'lucide-react';
import { JlptLevel, KanjiEntry } from '../types/kanji';
import { toRomaji } from '../utils/kana';
import { AnyKanjiMeta } from '../utils/mnemonic';
import { buildKanjiVisualMnemonic, getRadicalMeta } from '../utils/radicals';

interface KanjiRadicalViewProps {
  kanji: KanjiEntry;
  kanjiList: KanjiEntry[];
  kanjiLookup: (ch: string) => AnyKanjiMeta | null;
  onBackToKanji: () => void;
  onBackHome: (filterLevel?: 'ALL' | JlptLevel) => void;
  onSelectRadicalKanji: (kanjiChar: string) => void;
}

export const KanjiRadicalView: React.FC<KanjiRadicalViewProps> = ({
  kanji,
  kanjiList,
  kanjiLookup,
  onBackToKanji,
  onBackHome,
  onSelectRadicalKanji,
}) => {
  const radicalMeta = useMemo(() => getRadicalMeta(kanji.rn), [kanji.rn]);

  const sameRadicalKanji = useMemo(() => {
    if (!kanji.rn) return [];
    return kanjiList.filter((k) => k.rn === kanji.rn);
  }, [kanji.rn, kanjiList]);

  const mnemonic = useMemo(
    () => buildKanjiVisualMnemonic(kanji, kanjiLookup, toRomaji),
    [kanji, kanjiLookup]
  );

  const primaryMeaning = kanji.m[0] || '';
  const romajiSummary = [
    kanji.kun[0] ? toRomaji(kanji.kun[0]).replace(/\./g, '') : null,
    kanji.on[0] ? toRomaji(kanji.on[0]) : null,
  ]
    .filter(Boolean)
    .join(' / ');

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
          <span className="text-[#181A1F] dark:text-[#FBF7F7] font-medium">
            Radicals &amp; Memory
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
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] text-[#181A1F] dark:text-white shadow-xs cursor-default"
          >
            Radicals
          </button>
        </div>
      </div>

      {/* 1. Top: Kanji Shown Prominently */}
      <section className="flex flex-col items-center text-center gap-2.5 max-w-xl mx-auto">
        <div className="font-jp text-[88px] sm:text-[100px] font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none">
          {kanji.c}
        </div>
        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
          “{primaryMeaning}” — Radicals &amp; Visual Memory
        </h1>
        <div className="flex items-center gap-2 text-sm font-medium text-[#5B6472] dark:text-[#DFC2C5]">
          <span>JLPT {kanji.l}</span>
          {romajiSummary && (
            <>
              <span>·</span>
              <span>{romajiSummary}</span>
            </>
          )}
          <span>·</span>
          <span className="font-mono-num">{kanji.sc} strokes</span>
        </div>
      </section>

      <div className="max-w-2xl mx-auto w-full flex flex-col gap-5">
        {/* 2. Radical Shown Separately */}
        <section className="surface-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
            <Compass className="w-4 h-4 text-[#2563EB] dark:text-[#FDA4AF]" />
            <span>Radical</span>
          </div>

          {radicalMeta ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex items-center justify-center font-jp text-4xl font-bold text-[#181A1F] dark:text-[#FBF7F7] shrink-0">
                {radicalMeta.variant || radicalMeta.char}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-baseline flex-wrap gap-2">
                  <span className="text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7] capitalize">
                    {radicalMeta.meaning}
                  </span>
                  <span className="text-sm font-medium text-[#2563EB] dark:text-[#FDA4AF]">
                    ({radicalMeta.name})
                  </span>
                </div>
                <div className="text-xs text-[#5B6472] dark:text-[#DFC2C5] font-mono-num">
                  Classical Radical #{radicalMeta.num} · Base form:{' '}
                  <span className="font-jp font-semibold text-sm text-[#181A1F] dark:text-[#FBF7F7]">
                    {radicalMeta.char}
                  </span>
                  {radicalMeta.variant ? (
                    <span>
                      {' '}
                      · Side/top form:{' '}
                      <span className="font-jp font-semibold text-sm text-[#181A1F] dark:text-[#FBF7F7]">
                        {radicalMeta.variant}
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#5B6472] dark:text-[#DFC2C5]">Radical metadata unavailable.</p>
          )}

          {/* Visual Component Parts Breakdown */}
          {mnemonic.partsWithGloss.length > 0 && (
            <div className="border-t border-[#DDD2C0] dark:border-[#6E1821] pt-4 flex flex-col gap-2">
              <span className="text-xs font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
                Visual Parts Inside「<span className="font-jp">{kanji.c}</span>」
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {mnemonic.partsWithGloss.map((part, idx) => (
                  <React.Fragment key={`${part.symbol}-${idx}`}>
                    {idx > 0 && (
                      <span className="text-[#8E96A4] dark:text-[#C7A4A8] font-bold text-sm">+</span>
                    )}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821]">
                      <span className="font-jp text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                        {part.symbol}
                      </span>
                      <span className="text-xs font-medium text-[#5B6472] dark:text-[#DFC2C5]">
                        {part.gloss}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 3. Visual Concept & Memory Trick (Roman Urdu + Romaji) */}
        <section className="surface-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF]">
              <Sparkles className="w-4 h-4" />
              <span>Visual Concept (Roman Urdu)</span>
            </div>
            <p className="text-base text-[#181A1F] dark:text-[#FBF7F7] leading-relaxed">
              {mnemonic.visualConcept}
            </p>
          </div>

          <div className="border-t border-[#DDD2C0] dark:border-[#6E1821] pt-4 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-[#FDA4AF]">
              <Lightbulb className="w-4 h-4" />
              <span>Memory Trick (Roman Urdu &amp; Romaji)</span>
            </div>
            <p className="text-base font-medium text-[#181A1F] dark:text-[#FBF7F7] leading-relaxed">
              {mnemonic.memoryTrick}
            </p>
          </div>
        </section>
      </div>

      {/* 4. Related Kanji (All N5-N3 Kanji sharing this Radical) */}
      <section className="max-w-4xl mx-auto w-full surface-card rounded-2xl p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-3.5">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#181A1F] dark:text-[#FBF7F7]">
              Related Kanji in JLPT N5–N3
            </h2>
            <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5">
              All Kanji up to N3 sharing the{' '}
              {radicalMeta
                ? `${radicalMeta.char} (${radicalMeta.meaning})`
                : 'same'}{' '}
              radical
            </p>
          </div>
          <span className="text-xs font-mono-num font-semibold text-[#5B6472] dark:text-[#DFC2C5]">
            {sameRadicalKanji.length} Kanji
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {sameRadicalKanji.map((rk) => {
            const isCurrent = rk.c === kanji.c;
            const rkRomaji = rk.kun[0]
              ? toRomaji(rk.kun[0]).replace(/\./g, '')
              : rk.on[0]
              ? toRomaji(rk.on[0])
              : '';

            return (
              <button
                key={rk.c}
                type="button"
                onClick={() => onSelectRadicalKanji(rk.c)}
                className={`p-3.5 rounded-xl border flex flex-col items-center text-center gap-1 cursor-pointer active:scale-[0.985] ${
                  isCurrent
                    ? 'kanji-card-glow text-[#181A1F] dark:text-[#FBF7F7]'
                    : 'kanji-card-idle text-[#181A1F] dark:text-[#FBF7F7]'
                }`}
              >
                <span className="font-jp text-3xl font-medium leading-tight">
                  {rk.c}
                </span>
                <span className="text-xs font-semibold truncate w-full text-[#181A1F] dark:text-[#FBF7F7]">
                  {rk.m[0]}
                </span>
                <span
                  className={`text-[11px] font-mono-num truncate w-full ${
                    isCurrent
                      ? 'text-[#2563EB] dark:text-[#FDA4AF] font-semibold'
                      : 'text-[#5B6472] dark:text-[#DFC2C5]'
                  }`}
                >
                  {rkRomaji ? `${rkRomaji} · ` : ''}
                  {rk.l}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
