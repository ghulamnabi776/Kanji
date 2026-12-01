import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kk-seal-dark" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="55%" stopColor="#9F1239" />
          <stop offset="100%" stopColor="#640D14" />
        </linearGradient>
        <linearGradient id="kk-seal-light" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1F242D" />
          <stop offset="100%" stopColor="#111318" />
        </linearGradient>
      </defs>

      {/* Outer Hanko Seal Tile */}
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        className="fill-[url(#kk-seal-light)] dark:fill-[url(#kk-seal-dark)]"
      />
      <rect
        x="4.5"
        y="4.5"
        width="31"
        height="31"
        rx="7.5"
        className="stroke-white/15 dark:stroke-[#FDA4AF]/30"
        strokeWidth="1"
      />

      {/* Stylized Calligraphic Brush Strokes ("画 / 字" Stroke Order Motif) */}
      <path
        d="M11.5 13.5H28.5"
        stroke="#FFFDF9"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M20 9.5V29.5"
        stroke="#FFFDF9"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M13 20.5H27"
        stroke="#FFFDF9"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M11.5 29.5C14.8 27.6 17.6 25 20 21.8C22.4 25 25.2 27.6 28.5 29.5"
        stroke="#FFFDF9"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Stroke-Start Origin Seal Dot */}
      <circle
        cx="29.5"
        cy="10.5"
        r="2.6"
        className="fill-[#60A5FA] dark:fill-[#FDA4AF]"
      />
    </svg>
  );
};
