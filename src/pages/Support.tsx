import React, { useState, useEffect } from 'react';
import { Ruler, Truck, RotateCcw, MessageCircle, Mail } from 'lucide-react';
import { FAQSection } from '../components/FAQSection';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { useStore } from '../context/StoreContext';
import { generateSupportWhatsAppUrl } from '../utils/whatsapp';
import { formatPKR } from '../utils/currency';

export const Support: React.FC = () => {
  const { config } = useStore();
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [sizeGuideGender, setSizeGuideGender] = useState<'ladies' | 'gents'>('ladies');

  useEffect(() => {
    document.title = `Support & FAQs | ${config.brandName}`;
  }, [config.brandName]);

  const openSizeGuide = (gender: 'ladies' | 'gents') => {
    setSizeGuideGender(gender);
    setIsSizeGuideOpen(true);
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#022C22] text-white py-16 sm:py-20 text-center border-b border-[#D4AF37]/25">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            {config.brandName} Client Care
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal mt-2">
            Support &amp; Sizing Guides
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3 max-w-2xl mx-auto">
            Standard Pakistani sizing charts, nationwide delivery details, and exchange guidance.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openSizeGuide('gents')}
              className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#C5A45A] text-[#022C22] text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-2 cursor-pointer"
            >
              <Ruler className="w-4 h-4" />
              <span>Men&apos;s Size Chart</span>
            </button>
            <button
              type="button"
              onClick={() => openSizeGuide('ladies')}
              className="px-5 py-2.5 border border-white/50 hover:border-[#D4AF37] text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-2 cursor-pointer"
            >
              <Ruler className="w-4 h-4" />
              <span>Women&apos;s Size Chart</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          <div className="p-7 bg-[#F8F7F2] border border-[#E6E3DA] flex flex-col justify-between">
            <div className="space-y-3">
              <Ruler className="w-5 h-5 text-[#C5A45A] stroke-[1.6]" />
              <h3 className="font-serif text-2xl text-[#0B0B0B]">Sizing &amp; Fit</h3>
              <p className="text-sm text-[#777777] leading-relaxed">
                Standard Pakistani stitched measurements and unstitched yardage specifications.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#E6E3DA] flex gap-2">
              <button
                type="button"
                onClick={() => openSizeGuide('gents')}
                className="flex-1 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#064E3B] text-white hover:bg-[#022C22] cursor-pointer"
              >
                Men
              </button>
              <button
                type="button"
                onClick={() => openSizeGuide('ladies')}
                className="flex-1 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#E6E3DA] bg-white text-[#0B0B0B] hover:border-[#064E3B] cursor-pointer"
              >
                Women
              </button>
            </div>
          </div>

          <div className="p-7 bg-[#F8F7F2] border border-[#E6E3DA] flex flex-col justify-between">
            <div className="space-y-3">
              <Truck className="w-5 h-5 text-[#C5A45A] stroke-[1.6]" />
              <h3 className="font-serif text-2xl text-[#0B0B0B]">Pakistan Delivery</h3>
              <ul className="text-sm text-[#777777] space-y-1.5">
                <li>{config.deliveryEstimatedDays}</li>
                <li>Default fee: {formatPKR(config.estimatedDeliveryFee)}</li>
                {config.freeDeliveryThreshold > 0 && (
                  <li>Free above {formatPKR(config.freeDeliveryThreshold)}</li>
                )}
                <li>Cash on Delivery (COD) nationwide</li>
              </ul>
            </div>
            <div className="pt-6 mt-6 border-t border-[#E6E3DA]">
              <a
                href={generateSupportWhatsAppUrl(
                  `Salam ${config.brandName}! I would like to check delivery information for my order.`,
                  config.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] bg-[#064E3B] text-white hover:bg-[#022C22] inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Inquire on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="p-7 bg-[#F8F7F2] border border-[#E6E3DA] flex flex-col justify-between">
            <div className="space-y-3">
              <RotateCcw className="w-5 h-5 text-[#C5A45A] stroke-[1.6]" />
              <h3 className="font-serif text-2xl text-[#0B0B0B]">7-Day Exchange</h3>
              <p className="text-sm text-[#777777] leading-relaxed">
                Unworn, unwashed pieces with original tags intact may be exchanged within 7 calendar days of delivery.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#E6E3DA]">
              <a
                href={generateSupportWhatsAppUrl(
                  `Salam ${config.brandName}! I need to request an exchange.`,
                  config.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] border border-[#E6E3DA] bg-white text-[#0B0B0B] hover:border-[#064E3B] block"
              >
                Request Exchange
              </a>
            </div>
          </div>
        </div>
      </div>

      <div id="faqs-content" className="border-t border-[#E6E3DA]">
        <FAQSection />
      </div>

      <div className="border-t border-[#E6E3DA] bg-[#F8F7F2] py-14">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A45A]">
            Direct Assistance
          </p>
          <h2 className="font-serif text-3xl font-normal text-[#0B0B0B]">
            Need Further Help?
          </h2>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
            <a
              href={generateSupportWhatsAppUrl(undefined, config.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
              <span>WhatsApp: {config.allPhonesDisplay}</span>
            </a>
            <a
              href={`mailto:${config.email}`}
              className="px-6 py-3 border border-[#064E3B] text-[#064E3B] hover:bg-[#064E3B] hover:text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4" />
              <span>{config.email}</span>
            </a>
          </div>
        </div>
      </div>

      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        defaultGender={sizeGuideGender}
      />
    </div>
  );
};
