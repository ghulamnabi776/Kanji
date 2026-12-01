import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileJson,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { CompoundWord, KanjiEntry, PartnerKanjiInfo } from '../types/kanji';
import {
  downloadLearnedSheet,
  downloadOfflineHtml,
  downloadPrintableKanjiBook,
  downloadProgressJson,
} from '../utils/exportOfflineHtml';
import { SrsRecord } from '../utils/srs';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  kanjiList: KanjiEntry[];
  vocabList: CompoundWord[];
  partnerMap: Record<string, PartnerKanjiInfo>;
  customWords: CompoundWord[];
  learnedChars: string[];
  srsMap: Record<string, SrsRecord>;
  isDark: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  kanjiList,
  vocabList,
  partnerMap,
  customWords,
  learnedChars,
  srsMap,
  isDark,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showPwaGuide, setShowPwaGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;
  const appOriginUrl =
    typeof window !== 'undefined' ? window.location.origin : '/';

  useEffect(() => {
    if (!isOpen) {
      setShowPwaGuide(false);
      setCopiedLink(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleInstallPwa = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowPwaGuide((prev) => !prev);
  };

  const handleCopyAppUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(appOriginUrl).then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2000);
      });
    }
  };

  const handleDownloadOfflineApp = () => {
    if (kanjiList.length === 0) return;
    downloadOfflineHtml({
      kanjiList,
      vocabList,
      partnerMap,
      customWords,
      learnedChars,
      srsMap,
      isDark,
    });
  };

  const handleSaveBook = () => {
    if (kanjiList.length === 0) return;
    downloadPrintableKanjiBook(kanjiList);
  };

  const handleSaveLearned = () => {
    if (learnedChars.length === 0) return;
    downloadLearnedSheet(kanjiList, learnedChars);
  };

  const handleExportJson = () => {
    downloadProgressJson({
      kanjiList,
      customWords,
      learnedChars,
      srsMap,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-xl rounded-2xl p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-1">
          <div>
            <p className="text-xs font-medium text-[#5B6472] dark:text-[#DFC2C5]">
              Install App (PWA) &amp; Offline Export
            </p>
            <h2
              id="export-modal-title"
              className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#181A1F] dark:text-[#FBF7F7] mt-0.5"
            >
              Download Program &amp; Offline HTML
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="w-9 h-9 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#5B6472] dark:text-[#DFC2C5] hover:text-[#181A1F] dark:hover:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Option Cards */}
        <div className="flex flex-col gap-3">
          {/* 1. Install App (PWA — Offline + Google Sync) */}
          <div className="surface-card rounded-2xl p-4 flex flex-col gap-3 border border-[#BFDBFE] dark:border-[#FB7185]/45 bg-[#EEF4FF]/60 dark:bg-[#2C080C]/90">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#2563EB] dark:bg-gradient-to-br dark:from-[#E11D48] dark:to-[#B91C1C] flex items-center justify-center text-white shrink-0 shadow-xs">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                      Install KanjiKaku App (PWA)
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-md bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#FB7185]/20 dark:text-[#FDA4AF]">
                      Offline + Sync
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5 leading-relaxed">
                    {isInstalled
                      ? 'KanjiKaku is installed as an app — all 650 Kanji work offline with full Google Sign-In & SRS sync.'
                      : 'Install directly on Phone or PC like a native app. Works offline AND keeps Google Login & cloud SRS sync active.'}
                  </p>
                </div>
              </div>

              {isInstalled ? (
                <span className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#2563EB] dark:text-[#FDA4AF] bg-[#FFFDF9] dark:bg-[#1D0609] border border-[#BFDBFE] dark:border-[#FB7185]/40 rounded-xl whitespace-nowrap shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Installed</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleInstallPwa()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] rounded-xl shadow-[0_6px_14px_-4px_rgba(37,99,235,0.35)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.45)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isInstallable
                      ? 'Install App'
                      : isIOS
                      ? 'Install on iOS'
                      : 'Install PWA'}
                  </span>
                </button>
              )}
            </div>

            {showPwaGuide && !isInstalled && (
              <div className="rounded-xl bg-[#FFFDF9] dark:bg-[#1D0609] border border-[#DDD2C0] dark:border-[#6E1821] p-3 text-xs text-[#5B6472] dark:text-[#DFC2C5] flex flex-col gap-2.5">
                {isIOS ? (
                  <p className="leading-relaxed">
                    In Safari: tap the{' '}
                    <strong className="text-[#181A1F] dark:text-[#FBF7F7]">
                      Share
                    </strong>{' '}
                    button in the toolbar, then tap{' '}
                    <strong className="text-[#181A1F] dark:text-[#FBF7F7]">
                      Add to Home Screen
                    </strong>
                    .
                  </p>
                ) : isInIframe ? (
                  <>
                    <p className="leading-relaxed">
                      Browser install prompts require a standalone browser tab
                      (outside embedded preview). Open KanjiKaku in a full tab
                      and tap{' '}
                      <strong className="text-[#181A1F] dark:text-[#FBF7F7]">
                        Install App
                      </strong>{' '}
                      or browser menu →{' '}
                      <strong className="text-[#181A1F] dark:text-[#FBF7F7]">
                        Install page as app
                      </strong>
                      .
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={appOriginUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#E11D48] dark:hover:bg-[#F43F5E] rounded-lg transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Full Tab to Install</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyAppUrl}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] rounded-lg hover:bg-white dark:hover:bg-[#3A0D13] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="leading-relaxed">
                    In Chrome, Edge, or Android browser: open the browser{' '}
                    <strong className="text-[#181A1F] dark:text-[#FBF7F7]">
                      ⋮ menu
                    </strong>{' '}
                    or address-bar install icon and choose{' '}
                    <strong className="text-[#181A1F] dark:text-[#FBF7F7]">
                      Install KanjiKaku
                    </strong>{' '}
                    / <strong className="text-[#181A1F] dark:text-[#FBF7F7]">Add to Home screen</strong>.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 2. Full Offline Interactive App (.html) */}
          <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF] shrink-0">
                <FileCode2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  Full Offline Interactive App (.html)
                </h3>
                <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5 leading-relaxed">
                  Single self-contained HTML file — transfer to any PC or phone
                  and open directly with zero internet (all {kanjiList.length}{' '}
                  Kanji, stroke order, Practice Studio &amp; My Words).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadOfflineApp}
              disabled={kanjiList.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#181A1F] hover:bg-[#272A32] dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] dark:hover:from-[#F43F5E] dark:hover:to-[#DC2626] disabled:opacity-50 rounded-xl shadow-[0_6px_14px_-4px_rgba(24,26,31,0.22)] dark:shadow-[0_6px_14px_-4px_rgba(225,29,72,0.4)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download HTML</span>
            </button>
          </div>

          {/* 3. Printable Kanji Book (.html) */}
          <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] dark:bg-[#2C080C] border border-[#BFDBFE] dark:border-[#6E1821] flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF] shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  Printable Kanji Book (.html)
                </h3>
                <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5 leading-relaxed">
                  Clean readable &amp; printable dictionary of all{' '}
                  {kanjiList.length} N5–N3 Kanji with English &amp; Roman Urdu
                  meanings, Onyomi/Kunyomi readings, and radicals.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveBook}
              disabled={kanjiList.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-50 rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Book</span>
            </button>
          </div>

          {/* 4. Learned Kanji Study Sheet (.html) */}
          <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] dark:bg-[#2C080C] border border-[#BFDBFE] dark:border-[#6E1821] flex items-center justify-center text-[#2563EB] dark:text-[#FDA4AF] shrink-0">
                <BookMarked className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  Learned Kanji Study Sheet ({learnedChars.length})
                </h3>
                <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5 leading-relaxed">
                  {learnedChars.length > 0
                    ? 'Export your ticked/learned Kanji into a focused study sheet with Roman Urdu meanings & readings.'
                    : 'Tick Kanji on the home cards first to export a custom study sheet.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveLearned}
              disabled={learnedChars.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Sheet</span>
            </button>
          </div>

          {/* 5. Kanji Data & Progress Backup (.json) */}
          <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#FFFBEB] dark:bg-[#2C080C] border border-[#FDE68A] dark:border-[#6E1821] flex items-center justify-center text-[#B45309] dark:text-[#FDA4AF] shrink-0">
                <FileJson className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  Kanji Data &amp; Progress Backup (.json)
                </h3>
                <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] mt-0.5 leading-relaxed">
                  Structured JSON export of your ticked learned Kanji, saved
                  custom words, SRS progress, and Kanji dictionary.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportJson}
              disabled={kanjiList.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] hover:bg-white dark:hover:bg-[#3A0D13] disabled:opacity-50 rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
