import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { generateSupportWhatsAppUrl, openWhatsAppSafely } from '../utils/whatsapp';
import { MagneticElement } from './motion/MagneticButton';

export const WhatsAppFloatingButton: React.FC = () => {
  const { config } = useStore();
  const { showToast } = useToast();
  const { pathname } = useLocation();
  const [showTooltip, setShowTooltip] = useState(true);

  // Lift slightly on mobile product detail pages so it never overlaps the sticky buy bar
  const onProductPage = pathname.startsWith('/product/');

  const handleClick = () => {
    const url = generateSupportWhatsAppUrl(
      `Hello ${config.brandName}! I would like assistance with your collection.`,
      config.whatsappNumber
    );
    const { opened } = openWhatsAppSafely(url);
    if (!opened) {
      showToast('Unable to open WhatsApp automatically. Please allow popups or visit Contact.', 'error');
    }
  };

  return (
    <div
      className={`fixed right-4 sm:right-6 z-40 flex items-center gap-3 no-print ${
        onProductPage ? 'bottom-20 lg:bottom-6' : 'bottom-5 sm:bottom-6'
      }`}
    >
      {showTooltip && (
        <div className="hidden sm:flex items-center gap-2 bg-white text-[#0B0B0B] text-xs py-2 px-3.5 border border-[#E6E3DA] shadow-[inset_0_1.1px_0_rgba(255,255,255,0.95),0_8px_20px_-10px_rgba(2,44,34,0.22)]">
          <span>Questions on sizing or delivery?</span>
          <button
            type="button"
            onClick={() => setShowTooltip(false)}
            className="fx-btn-tactile text-[#6B7280] hover:text-[#0B0B0B] p-0.5 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <MagneticElement maxOffset={6} strength={0.32}>
        <button
          type="button"
          onClick={handleClick}
          aria-label={`Chat with ${config.brandName} on WhatsApp at ${config.allPhonesDisplay}`}
          className="fx-btn-primary fx-shimmer-sweep w-13 h-13 bg-[#064E3B] hover:bg-[#022C22] text-[#D4AF37] border border-[#D4AF37]/50 rounded-full flex items-center justify-center cursor-pointer"
          title="Chat on WhatsApp"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      </MagneticElement>
    </div>
  );
};
