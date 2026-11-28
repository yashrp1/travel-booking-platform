'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled app error caught by boundary:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200 shadow-xl text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-[#C25E34] border border-amber-200 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>

        <h2 className="text-2xl font-black text-stone-900">
          Something went wrong
        </h2>

        <p className="text-xs text-stone-500">
          We encountered a temporary issue while loading this page. Please try refreshing or return to the WanderStay home page.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
          <button
            onClick={() => reset()}
            className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C25E34] text-white text-xs font-bold shadow-md hover:bg-[#A84A24] transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 text-xs font-bold hover:bg-stone-50 transition-all cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
