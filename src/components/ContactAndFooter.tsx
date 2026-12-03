import React, { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import type { SiteContent } from "../../shared/types";
import { submitContactInquiry } from "../lib/api";
import { North6Logo } from "./North6Logo";
import {
  BotanicalSprigSVG,
  CornerFiligreeSVG,
  RotatingEstateSeal,
} from "./BotanicalOrnaments";

interface ContactAndFooterProps {
  siteContent: SiteContent;
  onJumpToSection: (id: string) => void;
  onOpenMenu?: () => void;
  onOpenAdmin: () => void;
}

const InstagramGlyph: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const YouTubeGlyph: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.43zM9.75 15.02V8.48l5.75 3.27-5.75 3.27z" />
  </svg>
);

const FacebookGlyph: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.6v3h2.7v8h3.2z" />
  </svg>
);

const XGlyph: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const YelpGlyph: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12.2 2c.7 0 1.3.5 1.4 1.2l.8 5.2c.1.7-.4 1.3-1 1.4-.6.1-1.1-.2-1.4-.7l-2.4-4.7c-.4-.7-.1-1.6.6-2 .6-.3 1.3-.4 2-.4zm-3.8 8.3c.6.3.8 1 .5 1.6-.2.4-.7.7-1.2.7l-4.5-.2c-.8 0-1.4-.7-1.3-1.5.1-.7.6-1.2 1.3-1.3l4.6-.5c.2.1.4.2.6.2zm6.1 1.4c.5-.4 1.3-.3 1.7.2.2.2.3.5.3.9l-.3 4.5c0 .8-.7 1.4-1.5 1.3-.6 0-1.1-.5-1.3-1.1l-1-4.3c-.1-.6.2-1.2.8-1.5zm-4.4 2.8c.5-.4 1.2-.2 1.6.3.3.5.3 1.1 0 1.6l-2.5 3.9c-.4.7-1.3.9-2 .5-.6-.4-.9-1.1-.7-1.8l1.6-4.2c.2-.2.5-.3 2-.3z" />
  </svg>
);

export const ContactAndFooter: React.FC<ContactAndFooterProps> = ({
  siteContent,
  onJumpToSection,
  onOpenMenu,
  onOpenAdmin,
}) => {
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [contactError, setContactError] = useState("");
  const [sending, setSending] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError("");
    setSending(true);
    try {
      await submitContactInquiry({ name, phone, message, _hp: honeypot });
      setSent(true);
      setName("");
      setPhone("");
      setMessage("");
    } catch (err) {
      setContactError(
        err instanceof Error ? err.message : "Could not submit your inquiry. Please check your details."
      );
    } finally {
      setSending(false);
    }
  };

  const waDigits = (siteContent.whatsappNumber || "918777845949").replace(/\D/g, "");
  const socials = [
    {
      key: "instagram",
      label: "Instagram",
      sub: "NORTH 6 · north6.in",
      href: siteContent.socialLinks?.instagram || "https://www.instagram.com/",
      icon: <InstagramGlyph />,
    },
    {
      key: "facebook",
      label: "Facebook",
      sub: "NORTH 6 · north6.in",
      href: siteContent.socialLinks?.facebook || "https://www.facebook.com/",
      icon: <FacebookGlyph />,
    },
    {
      key: "youtube",
      label: "YouTube",
      sub: "NORTH 6 · north6.in",
      href: siteContent.socialLinks?.youtube || "https://www.youtube.com/",
      icon: <YouTubeGlyph />,
    },
    {
      key: "twitter",
      label: "Twitter / X",
      sub: "NORTH 6 · north6.in",
      href: siteContent.socialLinks?.twitter || "https://x.com/",
      icon: <XGlyph />,
    },
    {
      key: "yelp",
      label: "Yelp",
      sub: "NORTH 6 · Reviews",
      href: siteContent.socialLinks?.yelp || "https://www.yelp.com/",
      icon: <YelpGlyph />,
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      sub: siteContent.phone || "+91 87778 45949",
      href: `https://wa.me/${waDigits}`,
      icon: <MessageCircle className="h-5 w-5" />,
    },
  ];

  return (
    <>
      {/* Concierge Contact Section — Responsive Mobile Alignment */}
      <section
        id="contact"
        className="n6-paper-texture border-t border-[#1B3022]/15 bg-[#F8F4EA] py-14 text-[#1B3022] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="text-center lg:col-span-6 lg:text-left">
              <h2 className="font-royal text-4xl text-[#1B3022] sm:text-5xl">
                Visit Akhaura Border
              </h2>

              <div className="mt-6 rounded-3xl border border-[#C5A059]/45 bg-[#EFE8D8] p-5 text-left sm:p-6">
                <div className="font-clean text-xs font-bold uppercase tracking-widest text-[#13808E]">
                  Direct Concierge
                </div>
                <div className="font-royal tabular-nums mt-2 text-2xl text-[#1B3022] sm:text-3xl">
                  {siteContent.phone}
                </div>
                <div className="mt-1.5 text-sm text-[#1B3022]/85">{siteContent.address}</div>
                <div className="font-clean mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#1B3022]/8 px-3 py-1 text-xs font-semibold text-[#8F5E00]">
                  <Clock className="h-3.5 w-3.5" />
                  {siteContent.dailyHours}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-[#C5A059]/45 bg-white p-5 shadow-md sm:p-8">
                <CornerFiligreeSVG
                  className="pointer-events-none absolute top-3 right-3 h-8 w-8 text-[#C5A059]/50 sm:h-9 sm:w-9"
                  flipX
                />
                <h3 className="font-royal text-3xl text-[#1B3022]">Concierge Note</h3>
                {sent ? (
                  <div className="mt-6 rounded-2xl border border-[#1B3022] bg-[#1B3022] p-5 text-sm text-[#F8F4EA]">
                    <div className="flex items-center gap-2 font-bold text-[#C5A059]">
                      <CheckCircle2 className="h-5 w-5" />
                      Inquiry Received
                    </div>
                    <p className="mt-1 opacity-90">
                      Thank you for contacting NORTH 6. Our team will respond shortly.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="mt-5 space-y-3.5">
                    <input
                      type="text"
                      name="_hp"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        aria-label="Full name"
                        className="min-h-[44px] w-full rounded-xl border border-[#1B3022]/20 bg-[#F8F4EA]/50 px-4 py-3 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#13808E] focus:outline-none"
                      />
                      <input
                        type="tel"
                        required
                        minLength={8}
                        maxLength={18}
                        pattern="^\+?[0-9\s()-]{8,18}$"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone number"
                        aria-label="Phone number"
                        className="min-h-[44px] w-full rounded-xl border border-[#1B3022]/20 bg-[#F8F4EA]/50 px-4 py-3 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#13808E] focus:outline-none"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      maxLength={1200}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Your dining or banquet inquiry..."
                      aria-label="Message"
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-[#F8F4EA]/50 px-4 py-3 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#13808E] focus:outline-none"
                    />
                    {contactError && (
                      <p role="alert" className="text-xs font-semibold text-[#8F5E00]">
                        {contactError}
                      </p>
                    )}
                    <button type="submit" disabled={sending} className="c-btn w-full rounded-full disabled:opacity-60">
                      <Send className="h-4 w-4" />
                      {sending ? "Sending..." : "Send Message"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Media Handles Band Right Above Footer (Copied from north6.in Channels + WhatsApp) */}
      <section
        aria-label="Social Media Handles"
        className="border-t border-[#C5A059]/35 bg-[#EFE8D8] py-10 text-[#1B3022] sm:py-12"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
            <h3 className="font-royal text-3xl text-[#1B3022] sm:text-4xl">
              Connect With Us
            </h3>
            <span className="font-clean text-[11px] font-bold uppercase tracking-[0.2em] text-[#13808E]">
              north6.in · Akhaura Border
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {socials.map((item) => (
              <a
                key={item.key}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-[#C5A059]/45 bg-[#F8F4EA] p-3.5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#13808E] hover:bg-[#1B3022] hover:text-[#F8F4EA] hover:shadow-xl active:scale-[0.98]"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B3022] text-[#C5A059] transition-colors duration-300 group-hover:bg-[#13808E] group-hover:text-[#F8F4EA]">
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-royal truncate text-lg leading-tight">
                      {item.label}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-45 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C5A059] group-hover:opacity-100" />
                  </div>
                  <div className="font-clean truncate text-[10px] font-semibold text-[#13808E] transition-colors group-hover:text-[#C5A059]">
                    {item.sub}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Creative Sculpted Deep-Forest Botanical Footer */}
      <footer className="relative overflow-hidden bg-[#1B3022] pt-16 pb-12 text-[#F8F4EA]">
        {/* Top Cream-to-Forest Wave Transition with Gold Trim */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 left-0 h-10 w-full sm:h-14"
        >
          <path
            d="M0 0H1440V18C1180 68 890 8 610 42C360 72 150 18 0 46V0Z"
            fill="#EFE8D8"
          />
          <path
            d="M0 46C150 18 360 72 610 42C890 8 1180 68 1440 18"
            fill="none"
            stroke="#C5A059"
            strokeOpacity="0.55"
            strokeWidth="2.5"
          />
        </svg>

        <BotanicalSprigSVG className="pointer-events-none absolute -bottom-10 -left-10 h-64 w-64 text-[#C5A059]/8" />
        <BotanicalSprigSVG className="pointer-events-none absolute top-14 -right-8 h-52 w-52 text-[#13808E]/20" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Brand + Rotating Compass Seal */}
            <div className="flex flex-col items-center justify-between gap-6 text-center lg:col-span-4 lg:items-start lg:text-left">
              <div className="flex flex-col items-center lg:items-start">
                <North6Logo
                  variant="cream"
                  size="lg"
                  subtitle="AKHAURA BORDER · AGARTALA"
                />
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#C5A059]/35 bg-[#122117]/75 px-4 py-2 text-xs text-[#EFE8D8]">
                  <Clock className="h-3.5 w-3.5 text-[#C5A059]" />
                  <span>{siteContent.dailyHours}</span>
                </div>
              </div>

              <div className="n6-float-slow rounded-full border border-[#C5A059]/35 bg-[#122117]/70 p-2 text-[#C5A059] shadow-xl">
                <RotatingEstateSeal size={114} />
              </div>
            </div>

            {/* Frosted Contact Pillars + Interactive Nav Links */}
            <div className="flex flex-col justify-between gap-8 lg:col-span-8">
              <div className="grid gap-3.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#C5A059]/30 bg-[#122117]/70 p-5 text-center transition-colors hover:border-[#C5A059] sm:text-left">
                  <div className="font-clean inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
                    <MapPin className="h-3.5 w-3.5" />
                    Estate Location
                  </div>
                  <div className="mt-2 text-sm leading-relaxed text-[#EFE8D8]/90">
                    {siteContent.address}
                  </div>
                </div>

                <a
                  href={`tel:${waDigits}`}
                  className="rounded-2xl border border-[#C5A059]/30 bg-[#122117]/70 p-5 text-center transition-all hover:-translate-y-0.5 hover:border-[#13808E] sm:text-left"
                >
                  <div className="font-clean inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
                    <Phone className="h-3.5 w-3.5" />
                    Phone &amp; WhatsApp
                  </div>
                  <div className="font-royal tabular-nums mt-2 text-xl text-[#F8F4EA]">
                    {siteContent.phone}
                  </div>
                </a>

                <a
                  href={`mailto:${siteContent.email}`}
                  className="rounded-2xl border border-[#C5A059]/30 bg-[#122117]/70 p-5 text-center transition-all hover:-translate-y-0.5 hover:border-[#13808E] sm:text-left"
                >
                  <div className="font-clean inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
                    <Mail className="h-3.5 w-3.5" />
                    Concierge Email
                  </div>
                  <div className="mt-2 truncate text-sm font-medium text-[#EFE8D8]/95">
                    {siteContent.email}
                  </div>
                </a>
              </div>

              {/* Interactive Footer Menu Links */}
              <div className="flex flex-col items-center justify-between gap-5 border-t border-[#C5A059]/25 pt-6 sm:flex-row">
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-royal text-xl text-[#F8F4EA]">
                  <button
                    type="button"
                    onClick={() => onJumpToSection("hero")}
                    className="transition-colors hover:text-[#C5A059]"
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={() => (onOpenMenu ? onOpenMenu() : onJumpToSection("banquet"))}
                    className="transition-colors hover:text-[#C5A059]"
                  >
                    Menus
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToSection("banquet")}
                    className="transition-colors hover:text-[#C5A059]"
                  >
                    Banquet
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToSection("book-banquet")}
                    className="transition-colors hover:text-[#C5A059]"
                  >
                    Book Slot
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="text-[#C5A059] transition-opacity hover:opacity-75"
                  >
                    Admin Console
                  </button>
                </div>

                <p className="font-clean text-xs text-[#EFE8D8]/65">
                  © {new Date().getFullYear()} NORTH 6 Restaurant &amp; Banquet
                </p>
              </div>
            </div>
          </div>

          {/* Subtle Editorial Oversized Backdrop Signature */}
          <div
            aria-hidden="true"
            className="font-royal mt-10 select-none text-center text-5xl tracking-[0.18em] text-[#F8F4EA]/[0.05] sm:text-7xl lg:text-8xl"
          >
            NORTH 6 AGARTALA
          </div>
        </div>
      </footer>
    </>
  );
};
