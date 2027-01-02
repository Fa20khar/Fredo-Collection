import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const NotFound: React.FC = () => {
  const { config } = useStore();

  useEffect(() => {
    document.title = `Page Not Found | ${config.brandName}`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const created = !meta;
    const prev = meta?.getAttribute('content') || '';
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => {
      if (created) meta?.remove();
      else if (prev) meta?.setAttribute('content', prev);
      else meta?.remove();
    };
  }, [config.brandName]);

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
