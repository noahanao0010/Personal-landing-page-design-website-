import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 text-[#E9E9ED]"
      >
        <path
          d="M5 27V7.5C5 6.11929 6.11929 5 7.5 5H24.5C25.8807 5 27 6.11929 27 7.5V24.5C27 25.8807 25.8807 27 24.5 27H14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
        <path
          d="M11 21V11L21 21V11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="20" y="9.5" width="3" height="3" fill="#9D8BFF" />
      </svg>
      <span className="font-display text-lg font-bold tracking-[-0.03em] text-[#E9E9ED]">
        Ryt_Nao<sup className="ml-0.5 text-[10px] font-medium text-[#777B89]">®</sup>
      </span>
    </span>
  );
}
