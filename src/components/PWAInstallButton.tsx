import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'sidebar'
            ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-xl bg-[#EEF4FF] dark:bg-[#3A0D13] border border-[#BFDBFE] dark:border-[#FB7185]/45 text-[#2563EB] dark:text-[#FDA4AF] hover:bg-[#E0ECFF] dark:hover:bg-[#4E1017] transition-colors cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2563EB] dark:text-[#FDA4AF] bg-[#EEF4FF] dark:bg-[#2C080C] border border-[#BFDBFE] dark:border-[#FB7185]/45 hover:bg-[#E0ECFF] dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(37,99,235,0.16)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'sidebar'
              ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-[#F7F1E7] dark:bg-[#2C080C] border border-[#DDD2C0] dark:border-[#6E1821] text-[#181A1F] dark:text-[#FBF7F7] hover:bg-white dark:hover:bg-[#3A0D13] transition-colors cursor-pointer'
              : 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#181A1F] dark:text-[#FBF7F7] bg-[#FFFDF9] dark:bg-[#25080B] border border-[#DDD2C0] dark:border-[#7A1C26]/75 hover:bg-white dark:hover:bg-[#3A0D13] rounded-xl shadow-[0_8px_18px_-6px_rgba(56,40,20,0.12)] dark:shadow-[0_8px_18px_-6px_rgba(10,0,2,0.65)] transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="surface-card w-full max-w-sm rounded-2xl p-5 flex flex-col gap-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif-editorial text-lg font-bold text-[#181A1F] dark:text-[#FBF7F7]">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close iOS install instructions"
                  className="p-1.5 rounded-lg text-[#5B6472] hover:text-[#181A1F] dark:text-[#DFC2C5] dark:hover:text-[#FBF7F7] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#5B6472] dark:text-[#DFC2C5] leading-relaxed">
                1. Tap the <strong className="text-[#181A1F] dark:text-[#FBF7F7]">Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong className="text-[#181A1F] dark:text-[#FBF7F7]">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 text-xs font-semibold rounded-xl bg-[#181A1F] text-white dark:bg-gradient-to-r dark:from-[#E11D48] dark:to-[#B91C1C] cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
