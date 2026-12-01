import React, { useState } from 'react';
import { Check, ChevronRight, RotateCcw, X } from 'lucide-react';
import { KanjiEntry } from '../types/kanji';
import { formatRomanUrduMeanings } from '../utils/i18n';
import { toRomaji } from '../utils/kana';

interface ReviewModalProps {
  isOpen: boolean;
  kanjiList: KanjiEntry[];
  learnedSet: Set<string>;
  onToggleLearned: (char: string) => void;
  onInspectKanji: (char: string) => void;
  onClose: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  kanjiList,
  learnedSet,
  onToggleLearned,
  onInspectKanji,
  onClose,
}) => {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  if (!isOpen || kanjiList.length === 0) return null;

  const safeIndex = index % kanjiList.length;
  const current = kanjiList[safeIndex];
  const isLearned = learnedSet.has(current.c);

  const handleNext = () => {
    setRevealed(false);
    setIndex((i) => (i + 1) % kanjiList.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Kanji Flashcard Review"
    >
      <div className="surface-card w-full max-w-md rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-[#DDD2C0] dark:border-[#6E1821] pb-3">
          <div className="flex items-center gap-2 text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">
            <span className="font-semibold text-[#181A1F] dark:text-[#FBF7F7]">
              Review Deck
            </span>
            <span>·</span>
            <span>
              {safeIndex + 1} / {kanjiList.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review"
            className="p-1.5 text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center py-4 gap-3">
          <span className="text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF]">
            JLPT {current.l} · {current.sc} strokes
          </span>
          <div className="font-jp text-7xl font-bold text-[#181A1F] dark:text-[#FBF7F7] leading-none">
            {current.c}
          </div>

          {revealed ? (
            <div className="w-full mt-3 pt-4 border-t border-[#DDD2C0] dark:border-[#6E1821] flex flex-col gap-2">
              <p className="text-lg font-bold text-[#181A1F] dark:text-[#FBF7F7] capitalize">
                {current.m.slice(0, 3).join(', ')}
              </p>
              {current.ur && current.ur.length > 0 && (
                <p className="text-sm font-medium text-[#2563EB] dark:text-[#FDA4AF]">
                  {formatRomanUrduMeanings(current)}
                </p>
              )}
              <div className="text-xs text-[#5B6472] dark:text-[#DFC2C5]">
                On:{' '}
                {current.on.map((r) => `${r} (${toRomaji(r)})`).join(', ') ||
                  'None'}
              </div>
              <div className="text-xs text-[#2563EB] dark:text-[#FDA4AF]">
                Kun:{' '}
                {current.kun.map((r) => `${r} (${toRomaji(r)})`).join(', ') ||
                  'None'}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 cursor-pointer"
            >
              Show Meaning &amp; Readings
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#DDD2C0] dark:border-[#6E1821]">
          <button
            type="button"
            onClick={() => onToggleLearned(current.c)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
              isLearned
                ? 'bg-[#2563EB] text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.45)] dark:bg-gradient-to-r dark:from-[#F43F5E] dark:to-[#B91C1C] dark:text-white dark:shadow-[0_6px_16px_-4px_rgba(244,63,94,0.45)]'
                : 'bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isLearned ? 'Learned' : 'Mark Learned'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onInspectKanji(current.c);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Open Strokes</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl transition-all duration-200 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
