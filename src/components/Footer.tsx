import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  X,
  Ruler,
  Send,
  Check,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SizeGuideModal } from './SizeGuideModal';
import { BrandLogo } from './BrandLogo';
import { formatPKR } from '../utils/currency';
import { isValidEmail } from '../utils/pakistan';

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const Footer: React.FC = () => {
  const { config } = useStore();
  const [activeModal, setActiveModal] = useState<'shipping' | 'returns' | null>(null);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [footerEmail, setFooterEmail] = useState('');
  const [footerSubscribed, setFooterSubscribed] = useState(false);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  const handleFooterSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = footerEmail.trim().toLowerCase();
    if (!isValidEmail(clean)) return;
    try {
      localStorage.setItem('velmora_newsletter_email', clean);
      localStorage.setItem('velmora_newsletter_date', new Date().toISOString());
    } catch {
      // ignore
    }
    setFooterSubscribed(true);
  };

  const safeInstagram = isSafeHttpUrl(config.socialLinks.instagram)
    ? config.socialLinks.instagram
    : '';
  const safeFacebook = isSafeHttpUrl(config.socialLinks.facebook)
    ? config.socialLinks.facebook
    : '';
  const safeTiktok = isSafeHttpUrl(config.socialLinks.tiktok)
    ? config.socialLinks.tiktok
    : '';
  const hasSocials = Boolean(safeInstagram || safeFacebook || safeTiktok);

  return (
    <footer className="bg-[#022C22] text-[#F8F7F2] pt-16 pb-10 border-t border-[#D4AF37]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row: Quick Subscribe */}
        <div className="mb-12 pb-10 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold text-[#D4AF37] uppercase tracking-[0.2em] mb-1">
              {config.brandName} Welcome Offer
            </p>
            <h4 className="font-serif text-xl sm:text-2xl font-normal text-white">
              10% Off With Code FAVRIXA10
            </h4>
            <p className="text-xs sm:text-sm text-white/65 mt-1">
              Apply code FAVRIXA10 on your next men&apos;s or women&apos;s order in Pakistan.
            </p>
          </div>

          <div className="w-full lg:w-auto shrink-0">
            {footerSubscribed ? (
              <div className="inline-flex items-center gap-2 px-5 py-3 border border-[#D4AF37]/40 bg-black/20 text-[#D4AF37] text-xs">
                <Check className="w-4 h-4" />
                <span>Saved in this browser — apply code FAVRIXA10 at checkout.</span>
              </div>
            ) : (
              <form onSubmit={handleFooterSubscribe} className="flex flex-col sm:flex-row gap-2 max-w-md">
                <input
                  type="email"
                  value={footerEmail}
                  onChange={(e) => setFooterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="px-4 py-2.5 bg-white/8 text-white placeholder:text-white/45 border border-white/20 text-xs focus:outline-none focus:border-[#D4AF37] w-full sm:w-64"
                  required
                />
                <button
                  type="submit"
                  className="fx-btn-gold fx-shimmer-sweep fx-arrow-slide px-5 py-2.5 bg-[#D4AF37] hover:bg-[#C5A45A] text-[#022C22] font-semibold text-xs tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span>Join</span>
                  <Send className="w-3.5 h-3.5 fx-arrow-icon fx-arrow-diag" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo variant="footer" size="md" showTagline />
            <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
              Men&apos;s and women&apos;s stitched and unstitched clothing in PKR across Pakistan.
            </p>
            <div className="pt-1 flex items-center gap-3">
              <a
                href={`https://wa.me/${config.whatsappNumber.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="fx-btn-hero-secondary w-9 h-9 border border-white/20 hover:border-[#D4AF37] hover:text-[#D4AF37] text-white flex items-center justify-center"
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${config.email}`}
                className="fx-btn-hero-secondary w-9 h-9 border border-white/20 hover:border-[#D4AF37] hover:text-[#D4AF37] text-white flex items-center justify-center"
                aria-label="Email"
                title="Email"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
            {hasSocials && (
              <div className="flex flex-wrap gap-3 text-xs text-white/65">
                {safeInstagram && (
                  <a
                    href={safeInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#D4AF37]"
                  >
                    Instagram
                  </a>
                )}
                {safeFacebook && (
                  <a
                    href={safeFacebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#D4AF37]"
                  >
                    Facebook
                  </a>
                )}
                {safeTiktok && (
                  <a
                    href={safeTiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#D4AF37]"
                  >
                    TikTok
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Collections */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D4AF37]">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-white/70">
              <li>
                <Link to="/shop?gender=gents" className="hover:text-white transition-colors">
                  Men&apos;s Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?gender=ladies" className="hover:text-white transition-colors">
                  Women&apos;s Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?filter=new" className="hover:text-white transition-colors">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?filter=bestsellers" className="hover:text-white transition-colors">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link to="/shop?filter=sale" className="text-[#D4AF37] hover:text-white transition-colors">
                  Sale
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Care */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D4AF37]">
              Client Care
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-white/70">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About {config.brandName}
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-white transition-colors">
                  Support &amp; FAQs
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Shopping Bag &amp; Checkout
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white transition-colors">
                  Order History (Local)
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="hover:text-white transition-colors text-left cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Ruler className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Size Guide</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('shipping')}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Delivery Information
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('returns')}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Returns &amp; Exchange
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D4AF37]">
              Direct Contact
            </h4>
            <div className="space-y-3 text-xs sm:text-sm text-white/70">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <div className="tabular-nums">
                  <a
                    href={`tel:${config.phoneDisplay}`}
                    className="hover:text-white transition-colors block text-white font-medium"
                  >
                    {config.phoneDisplay}
                  </a>
                  {config.secondaryPhoneDisplay && (
                    <a
                      href={`tel:${config.secondaryPhoneDisplay}`}
                      className="hover:text-white transition-colors block text-white font-medium mt-0.5"
                    >
                      {config.secondaryPhoneDisplay}
                    </a>
                  )}
                  <span className="text-[11px] text-white/50 block mt-0.5">
                    Call or WhatsApp · Pakistan
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <a
                  href={`mailto:${config.email}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {config.email}
                </a>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{config.addressSummary}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <div>
            © {new Date().getFullYear()} {config.brandName}. All rights reserved.
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span>{config.country}</span>
            <span aria-hidden="true">·</span>
            <span>{config.currencyCode}</span>
            <span aria-hidden="true">·</span>
            <Link to="/admin" className="hover:text-[#D4AF37] transition-colors">
              Store Admin
            </Link>
          </div>
        </div>
      </div>

      {/* Policy Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setActiveModal(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeModal === 'shipping' ? 'Delivery information' : 'Exchange and return policy'}
            className="relative w-full max-w-xl bg-white text-[#0B0B0B] p-6 sm:p-8 z-10 border border-[#E6E3DA] max-h-[80vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 p-1.5 text-[#777777] hover:text-[#0B0B0B] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {activeModal === 'shipping' && (
              <div className="space-y-4">
                <h3 className="font-serif text-2xl text-[#064E3B]">
                  Nationwide Delivery Information
                </h3>
                <div className="space-y-2.5 text-sm text-[#777777] leading-relaxed">
                  <p>
                    <strong className="text-[#0B0B0B]">Delivery Method:</strong>{' '}
                    {config.deliveryMethod}.
                  </p>
                  <p>
                    <strong className="text-[#0B0B0B]">Estimated Time:</strong>{' '}
                    {config.deliveryEstimatedDays}.
                  </p>
                  <p>
                    <strong className="text-[#0B0B0B]">Standard Charges:</strong>{' '}
                    {formatPKR(config.estimatedDeliveryFee)} nationwide.
                    {config.freeDeliveryThreshold > 0
                      ? ` Free delivery on orders of ${formatPKR(config.freeDeliveryThreshold)} or above.`
                      : ''}
                  </p>
                  <p>
                    Tracking numbers are dispatched manually via WhatsApp or phone once
                    your parcel is booked with our courier partner.
                  </p>
                </div>
              </div>
            )}

            {activeModal === 'returns' && (
              <div className="space-y-4">
                <h3 className="font-serif text-2xl text-[#064E3B]">
                  Exchange &amp; Return Policy
                </h3>
                <div className="space-y-2.5 text-sm text-[#777777] leading-relaxed">
                  <p>
                    We offer a 7-day exchange window for unworn, unwashed items with
                    original tags and packaging intact in case of sizing issues or
                    transit defects.
                  </p>
                  <p>
                    To request an exchange, message or call us at{' '}
                    <span className="text-[#0B0B0B] font-medium tabular-nums">
                      {config.allPhonesDisplay}
                    </span>{' '}
                    with your order number.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        defaultGender="ladies"
      />
    </footer>
  );
};
