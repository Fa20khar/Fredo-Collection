import React, { useState, useEffect } from 'react';
import { Phone, Mail, MessageCircle, Send, Clock, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { generateSupportWhatsAppUrl, openWhatsAppSafely, sanitizeWaNumber } from '../utils/whatsapp';
import { isValidPakistanPhone, isValidEmail } from '../utils/pakistan';
import { FAQSection } from '../components/FAQSection';

export const Contact: React.FC = () => {
  const { config } = useStore();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [preferredChannel, setPreferredChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedStatus, setSubmittedStatus] = useState(false);

  useEffect(() => {
    document.title = `Contact | ${config.brandName}`;
  }, [config.brandName]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Please enter your name.';
    if (phone.trim() && !isValidPakistanPhone(phone)) {
      errs.phone = 'Use Pakistani format: 03XXXXXXXXX or +923XXXXXXXXX.';
    }
    if (email.trim() && !isValidEmail(email)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!phone.trim() && !email.trim()) {
      errs.phone = 'Please provide a mobile number or email address.';
    }
    if (!message.trim()) errs.message = 'Please enter your message.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (preferredChannel === 'whatsapp') {
      const formatted = `Salam ${config.brandName}!\nName: ${name.trim()}\nSubject: ${subject.trim() || 'General Inquiry'}\nPhone: ${phone.trim()}\nEmail: ${email.trim()}\n\nMessage:\n${message.trim()}`;
      const url = `https://wa.me/${sanitizeWaNumber(config.whatsappNumber)}?text=${encodeURIComponent(formatted)}`;
      const { opened } = openWhatsAppSafely(url);
      if (!opened) {
        showToast('Popup blocked — please allow popups or message us directly via the WhatsApp link.', 'error');
        return;
      }
    } else {
      const mailtoUrl = `mailto:${config.email}?subject=${encodeURIComponent(subject.trim() || 'Inquiry from ' + name.trim())}&body=${encodeURIComponent(`Name: ${name.trim()}\nPhone: ${phone.trim()}\n\nMessage:\n${message.trim()}`)}`;
      window.location.href = mailtoUrl;
    }

    setSubmittedStatus(true);
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#022C22] text-white py-16 sm:py-20 text-center border-b border-[#D4AF37]/25">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Client Care
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal mt-2">
            Contact {config.brandName}
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3 max-w-lg mx-auto">
            Reach our team for sizing guidance, fabric details, or nationwide delivery inquiries across Pakistan.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Info */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A45A]">
                Direct Channels
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#0B0B0B] mt-1">
                Get in Touch
              </h2>
            </div>

            <div className="space-y-4">
              <div className="p-5 bg-[#F8F7F2] border border-[#E6E3DA] flex items-start gap-4">
                <MessageCircle className="w-5 h-5 text-[#064E3B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#777777]">
                    WhatsApp Business
                  </div>
                  <div className="font-medium text-[#0B0B0B] text-sm mt-1 tabular-nums">
                    <div>{config.phoneDisplay}</div>
                    {config.secondaryPhoneDisplay && <div>{config.secondaryPhoneDisplay}</div>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium text-[#064E3B]">
                    <a
                      href={generateSupportWhatsAppUrl(undefined, config.whatsappNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Message {config.phoneDisplay} →
                    </a>
                    {config.secondaryWhatsappNumber && (
                      <a
                        href={generateSupportWhatsAppUrl(undefined, config.secondaryWhatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        Message {config.secondaryPhoneDisplay} →
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 bg-[#F8F7F2] border border-[#E6E3DA] flex items-start gap-4">
                <Phone className="w-5 h-5 text-[#064E3B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#777777]">
                    Phone Support
                  </div>
                  <div className="font-medium text-[#0B0B0B] text-sm mt-1 tabular-nums">
                    <a href={`tel:${config.phoneDisplay}`} className="block hover:text-[#064E3B]">
                      {config.phoneDisplay}
                    </a>
                    {config.secondaryPhoneDisplay && (
                      <a
                        href={`tel:${config.secondaryPhoneDisplay}`}
                        className="block hover:text-[#064E3B] mt-0.5"
                      >
                        {config.secondaryPhoneDisplay}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 bg-[#F8F7F2] border border-[#E6E3DA] flex items-start gap-4">
                <Mail className="w-5 h-5 text-[#064E3B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#777777]">
                    Email
                  </div>
                  <a
                    href={`mailto:${config.email}`}
                    className="font-medium text-[#0B0B0B] hover:text-[#064E3B] text-sm mt-1 block break-all"
                  >
                    {config.email}
                  </a>
                </div>
              </div>

              <div className="p-5 bg-white border border-[#E6E3DA] flex items-start gap-4">
                <Clock className="w-5 h-5 text-[#C5A45A] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#777777]">
                    Hours
                  </div>
                  <div className="font-medium text-[#0B0B0B] text-sm mt-1">
                    Monday – Sunday · 10:00 AM – 10:00 PM PKT
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 bg-[#F8F7F2] p-6 sm:p-10 border border-[#E6E3DA]">
            <h3 className="font-serif text-2xl font-normal text-[#0B0B0B] mb-2">
              Send an Inquiry
            </h3>
            <p className="text-xs sm:text-sm text-[#777777] mb-6">
              Share your question below and launch WhatsApp or your email app directly.
            </p>

            {submittedStatus && (
              <div className="mb-6 p-4 bg-white border border-[#064E3B]/40 flex items-start gap-3 text-xs text-[#0B0B0B]">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#064E3B] shrink-0 mt-0.5" />
                <div>
                  Message prepared in {preferredChannel === 'whatsapp' ? 'WhatsApp' : 'your email client'}. Please tap send to complete your inquiry.
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777] mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors({ ...errors, name: '' });
                    }}
                    className="w-full text-sm p-3 bg-white border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                  />
                  {errors.name && <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777] mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors({ ...errors, phone: '' });
                    }}
                    placeholder="03XXXXXXXXX or +923XXXXXXXXX"
                    className="w-full text-sm p-3 bg-white border border-[#E6E3DA] tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                  {errors.phone && <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.phone}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors({ ...errors, email: '' });
                    }}
                    className="w-full text-sm p-3 bg-white border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                  />
                  {errors.email && <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.email}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777] mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full text-sm p-3 bg-white border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777] mb-1">
                  Message *
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors({ ...errors, message: '' });
                  }}
                  className="w-full text-sm p-3 bg-white border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                />
                {errors.message && (
                  <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPreferredChannel('whatsapp')}
                  className={`py-2.5 px-3 text-xs font-semibold uppercase tracking-[0.12em] border flex items-center justify-center gap-2 cursor-pointer ${
                    preferredChannel === 'whatsapp'
                      ? 'border-[#064E3B] bg-[#064E3B] text-white'
                      : 'border-[#E6E3DA] bg-white text-[#0B0B0B]'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreferredChannel('email')}
                  className={`py-2.5 px-3 text-xs font-semibold uppercase tracking-[0.12em] border flex items-center justify-center gap-2 cursor-pointer ${
                    preferredChannel === 'email'
                      ? 'border-[#064E3B] bg-[#064E3B] text-white'
                      : 'border-[#E6E3DA] bg-white text-[#0B0B0B]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-6 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  {preferredChannel === 'whatsapp'
                    ? 'Open WhatsApp Inquiry'
                    : `Compose Email to ${config.brandName}`}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <div id="faqs" className="border-t border-[#E6E3DA]">
        <FAQSection />
      </div>
    </div>
  );
};
