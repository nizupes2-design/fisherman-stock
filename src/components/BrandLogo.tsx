import { useState } from 'react';
import { BRAND_LOGO_URL } from '../types';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
  className?: string;
}

export function BrandLogo({ size = 'sm', className = '' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const boxSize = size === 'lg' ? 'w-20 h-20 rounded-2xl p-2' : 'w-11 h-11 rounded-xl p-1';

  return (
    <div
      className={`${boxSize} bg-white border border-amber-500/25 shadow-[0_4px_14px_rgba(245,158,11,0.14)] flex items-center justify-center overflow-hidden shrink-0 ${className}`}
      aria-label="Fisherman Sea Foods logo"
    >
      {!imgFailed ? (
        <img
          src={BRAND_LOGO_URL}
          alt="Fisherman Sea Foods"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <svg viewBox="0 0 120 110" className="w-full h-full" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Fisherman Sea Foods sunset boat mark">
          <path d="M60 12 A31 31 0 1 1 59.9 12 Z" fill="#FF9800" />
          <path d="M29 30 L52 31 L29 33 Z M70 25 L91 24 L74 27 Z M28 42 L48 43 L28 45 Z M72 39 L92 38 L76 41 Z M32 54 L54 55 L32 56 Z M71 53 L90 52 L73 55 Z" fill="#FFFFFF" />
          <path d="M63 39 C64 36 67 36 68 39 C69 41 71 42 71 45 C71 48 69 51 68 55 L67 63 L62 63 L63 54 C61 52 59 50 57 48 L59 45 C61 45 62 43 63 39 Z" fill="#111827" />
          <path d="M59 46 Q45 36 33 32 Q31 32 32 35" stroke="#111827" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M12 52 C22 61 40 65 62 65 C84 65 98 61 107 52 C108 55 103 63 94 69 L24 69 C24 65 18 61 12 52 Z" fill="#111827" />
          <path d="M18 72 L102 72 L60 73.5 Z M28 76 L92 76 L60 77.5 Z" fill="#111827" opacity="0.75" />
          <text x="60" y="95" textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="800" fontSize="16" letterSpacing="0.4" fill="#111827">
            FISHERMAN
          </text>
        </svg>
      )}
    </div>
  );
}
