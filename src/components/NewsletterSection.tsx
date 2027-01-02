import React, { useState, useEffect } from 'react';
import { Send, Check, Copy } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { AnimatedTabPill } from './motion/MotionPrimitives';
import { MagneticElement } from './motion/MagneticButton';

const STORAGE_KEY = 'velmora_newsletter_email';
const LEGACY_KEY = 'fredos_newsletter_email';

export const NewsletterSection: React.FC = () => {
  const { config } = useStore();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [preference, setPreference] = useState<'all' | 'ladies' | 'gents'>('all');
  const [status, setStatus] = useState<'idle' | 'success' | 'error' | 'already'>('idle');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const savedEmail =
        localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (savedEmail) {
        setEmail(savedEmail);
        setStatus('already');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus('error');
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, cleanEmail);
      localStorage.setItem('velmora_newsletter_pref', preference);
      localStorage.setItem('velmora_newsletter_date', new Date().toISOString());
    } catch {
      // ignore
    }

    setStatus('success');
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText('FAVRIXA10');
      setCopied(true);
      showToast('Code FAVRIXA10 copied.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Code: FAVRIXA10', 'error');
    }
  };

  return (
    <section className="py-20 sm:py-24 bg-[#064E3B] text-white border-t border-[#D4AF37]/25">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
          Welcome Offer
        </p>

        <h2 className="font-serif text-3xl sm:text-4xl font-normal mt-3 text-white text-balance">
          Save 10% on Your {config.brandName} Order
        </h2>

        <p className="text-sm sm:text-base text-white/80 mt-3 max-w-xl mx-auto leading-relaxed">
          Enter your email to unlock the{' '}
          <strong className="text-[#D4AF37] font-semibold">FAVRIXA10</strong> welcome code
          for use in your shopping bag.
        </p>

        {status !== 'success' && status !== 'already' && (
          <div className="mt-7 flex justify-center">
            <AnimatedTabPill
              layoutId="newsletter-pref-tabs"
              ariaLabel="Newsletter collection preference"
              tone="dark"
              activeTab={preference}
              onChange={(tab) => setPreference(tab)}
              className="justify-center"
              tabs={[
                { id: 'all', label: 'All Collections' },
                { id: 'gents', label: 'Men' },
                { id: 'ladies', label: 'Women' },
              ]}
            />
          </div>
        )}

        {status === 'success' || status === 'already' ? (
          <div className="mt-8 p-6 bg-[#022C22]/70 border border-[#D4AF37]/40 max-w-md mx-auto text-center">
            <p className="font-serif text-lg text-white">
              {status === 'already'
                ? `Welcome code saved for ${config.brandName}.`
                : 'Your welcome code is ready.'}
            </p>
            <p className="text-xs text-white/75 mt-1">
              Saved email (this browser): <span className="text-[#D4AF37]">{email}</span>
            </p>

            <div className="mt-5 p-3 bg-black/25 border border-white/15 flex items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-[10px] uppercase tracking-[0.16em] text-white/60 block">
                  Welcome Code
                </span>
                <span className="text-base font-semibold tracking-[0.2em] text-[#D4AF37] tabular-nums">
                  FAVRIXA10
                </span>
              </div>
              <button
                type="button"
                onClick={copyCode}
                className="fx-btn-gold fx-shimmer-sweep inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D4AF37] hover:bg-[#C5A45A] text-[#022C22] text-[10px] font-semibold tracking-[0.14em] uppercase cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(STORAGE_KEY);
                  localStorage.removeItem(LEGACY_KEY);
                } catch {
                  // ignore
                }
                setStatus('idle');
                setEmail('');
              }}
              className="mt-4 text-[11px] text-white/65 underline hover:text-white cursor-pointer"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="Enter your email address"
                className="flex-1 px-4 py-3 bg-white/10 text-white placeholder:text-white/55 border border-white/25 text-sm focus:outline-none focus:border-[#D4AF37]"
                required
              />
              <MagneticElement maxOffset={5} strength={0.25} className="shrink-0">
                <button
                  type="submit"
                  className="fx-btn-gold fx-shimmer-sweep fx-arrow-slide w-full sm:w-auto px-6 py-3 bg-[#D4AF37] hover:bg-[#C5A45A] text-[#022C22] font-semibold text-xs tracking-[0.16em] uppercase flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  <span>Get Code</span>
                  <Send className="w-3.5 h-3.5 fx-arrow-icon fx-arrow-diag" />
                </button>
              </MagneticElement>
            </div>
            <p className="text-[11px] text-white/60 mt-3">
              Preference saved in this browser only — no automated email list is connected yet.
            </p>
          </form>
        )}

        {status === 'error' && (
          <p className="text-xs text-amber-200 mt-2">
            Please enter a valid email address.
          </p>
        )}
      </div>
    </section>
  );
};
