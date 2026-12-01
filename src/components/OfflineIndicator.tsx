import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#DDD2C0] dark:border-[#FB7185]/45 bg-[#181A1F] dark:bg-[#2C080C] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#FBF7F7] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#60A5FA] dark:text-[#FDA4AF] shrink-0" />
      <span>Offline Mode — Cached Kanji &amp; SRS ready</span>
    </div>
  );
};
