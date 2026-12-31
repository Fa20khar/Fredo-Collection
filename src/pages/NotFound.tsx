import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-[#F8F7F2]">
      <div className="font-serif text-7xl sm:text-8xl font-normal text-[#064E3B]/20 tabular-nums">
        404
      </div>
      <h1 className="font-serif text-3xl text-[#0B0B0B] mt-2">
        Page Not Found
      </h1>
      <p className="text-sm text-[#777777] mt-2 max-w-sm">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 px-7 py-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Return Home</span>
      </Link>
    </div>
  );
};
