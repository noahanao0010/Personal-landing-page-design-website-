import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-5 py-20 text-center">
      <p className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#9D8BFF]">
        404 · Route Not Found
      </p>
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[#E9E9ED] sm:text-6xl">
        Coordinates outside exhibition bounds
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[#777B89] sm:text-base">
        The requested page could not be located inside Ryt_Nao. Return to the main exhibition or
        browse the Works archive.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <Link
          to="/works"
          className="inline-flex min-h-11 items-center rounded-[10px] border border-white/15 bg-[#11131B] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#E9E9ED]"
        >
          Explore Works
        </Link>
      </div>
    </div>
  );
}
