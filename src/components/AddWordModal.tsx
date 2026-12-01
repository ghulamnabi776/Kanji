import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CompoundWord } from '../types/kanji';
import { UI_COPY } from '../utils/i18n';
import { extractKanjiChars, toRomaji } from '../utils/kana';
import { AnyKanjiMeta } from '../utils/mnemonic';

interface AddWordModalProps {
  isOpen: boolean;
  initialKanjiWord?: string;
  kanjiLookup: (ch: string) => AnyKanjiMeta | null;
  onClose: () => void;
  onSaveWord: (word: CompoundWord) => void;
}

export const AddWordModal: React.FC<AddWordModalProps> = ({
  isOpen,
  initialKanjiWord = '',
  kanjiLookup,
  onClose,
  onSaveWord,
}) => {
  const t = UI_COPY;

  const [word, setWord] = useState(initialKanjiWord);
  const [reading, setReading] = useState('');
  const [meaning, setMeaning] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setWord(initialKanjiWord);
      setReading('');
      setMeaning('');
      setNotes('');
      setError('');
    }
  }, [isOpen, initialKanjiWord]);

  const detectedKanji = useMemo(() => {
    return extractKanjiChars(word).map((ch) => ({
      char: ch,
      entry: kanjiLookup(ch),
    }));
  }, [word, kanjiLookup]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanWord = word.trim();
    const cleanMeaning = meaning.trim();
    const cleanReading = reading.trim();

    if (!cleanWord) {
      setError('Please enter the Kanji word.');
      return;
    }
    if (!cleanMeaning) {
      setError('Please enter the combined meaning.');
      return;
    }

    onSaveWord({
      id: `custom-${Date.now()}`,
      w: cleanWord,
      r: cleanReading || cleanWord,
      m: cleanMeaning
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      notes: notes.trim() || undefined,
      isCustom: true,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-word-title"
    >
      <div className="surface-card w-full max-w-lg rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4 border-b border-[#DDD2C0] dark:border-[#6E1821] pb-4">
          <h2 id="add-word-title" className="text-lg font-bold text-[#181A1F] dark:text-[#FBF7F7]">
            {t.addWordModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancelBtn}
            className="p-1.5 text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="new-word-kanji"
              className="text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7]"
            >
              {t.wordKanjiLabel}
            </label>
            <input
              id="new-word-kanji"
              type="text"
              value={word}
              onChange={(e) => {
                setWord(e.target.value);
                setError('');
              }}
              placeholder="e.g. 水道 / 日本 / 電車"
              className="w-full px-3.5 py-2.5 text-base font-jp bg-[#F7F1E7]/80 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl text-[#181A1F] dark:text-[#FBF7F7] placeholder:text-[#8E96A4] dark:placeholder:text-[#C7A4A8]/75 focus:outline-none focus:bg-white dark:focus:bg-[#3A0C12] focus:border-[#2563EB] dark:focus:border-[#FB7185] transition-colors"
              autoFocus
            />

            {detectedKanji.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {detectedKanji.map((item, idx) => (
                  <div
                    key={`${item.char}-${idx}`}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-xs flex items-center gap-2"
                  >
                    <span className="font-jp font-bold text-sm text-[#181A1F] dark:text-[#FBF7F7]">
                      {item.char}
                    </span>
                    {item.entry ? (
                      <span className="text-[#5B6472] dark:text-[#DFC2C5] truncate max-w-[180px]">
                        {item.entry.on[0] || item.entry.kun[0]} ·{' '}
                        {item.entry.m[0]}
                      </span>
                    ) : (
                      <span className="text-[#8E96A4] dark:text-[#C7A4A8]">Kanji</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="new-word-reading"
              className="text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7]"
            >
              {t.wordReadingLabel}
            </label>
            <input
              id="new-word-reading"
              type="text"
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              placeholder="e.g. すいどう / にほん"
              className="w-full px-3.5 py-2.5 text-sm font-jp bg-[#F7F1E7]/80 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl text-[#181A1F] dark:text-[#FBF7F7] placeholder:text-[#8E96A4] dark:placeholder:text-[#C7A4A8]/75 focus:outline-none focus:bg-white dark:focus:bg-[#3A0C12] focus:border-[#2563EB] dark:focus:border-[#FB7185] transition-colors"
            />
            {reading && (
              <span className="text-xs font-mono-num text-[#5B6472] dark:text-[#DFC2C5]">
                Romaji: {toRomaji(reading)}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="new-word-meaning"
              className="text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7]"
            >
              {t.wordMeaningLabel}
            </label>
            <input
              id="new-word-meaning"
              type="text"
              value={meaning}
              onChange={(e) => {
                setMeaning(e.target.value);
                setError('');
              }}
              placeholder="e.g. Water supply"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F1E7]/80 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl text-[#181A1F] dark:text-[#FBF7F7] placeholder:text-[#8E96A4] dark:placeholder:text-[#C7A4A8]/75 focus:outline-none focus:bg-white dark:focus:bg-[#3A0C12] focus:border-[#2563EB] dark:focus:border-[#FB7185] transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="new-word-notes"
              className="text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7]"
            >
              {t.wordNotesLabel}
            </label>
            <input
              id="new-word-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Water flowing along a dedicated path = water supply"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F1E7]/80 dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-xl text-[#181A1F] dark:text-[#FBF7F7] placeholder:text-[#8E96A4] dark:placeholder:text-[#C7A4A8]/75 focus:outline-none focus:bg-white dark:focus:bg-[#3A0C12] focus:border-[#2563EB] dark:focus:border-[#FB7185] transition-colors"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-500 dark:text-rose-300">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#DDD2C0] dark:border-[#6E1821]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.saveWordBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
