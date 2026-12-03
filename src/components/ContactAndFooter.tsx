import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import type { SiteContent } from "../../shared/types";
import { North6Logo } from "./North6Logo";
import { CornerFiligreeSVG, RotatingEstateSeal } from "./BotanicalOrnaments";

interface ContactAndFooterProps {
  siteContent: SiteContent;
  onJumpToSection: (id: string) => void;
  onOpenMenu?: () => void;
  onOpenAdmin: () => void;
}

export const ContactAndFooter: React.FC<ContactAndFooterProps> = ({
  siteContent,
  onJumpToSection,
  onOpenMenu,
  onOpenAdmin,
}) => {
  const [sent, setSent] = useState(false);

  return (
    <>
      <section id="contact" className="border-t border-[#1B3022]/15 bg-[#F8F4EA] py-20 text-[#1B3022]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="font-royal text-4xl text-[#1B3022] sm:text-5xl">
                Visit Akhaura Border
              </h2>

              <div className="mt-6 rounded-3xl border border-[#C5A059]/45 bg-[#EFE8D8] p-6">
                <div className="text-xs font-bold uppercase tracking-widest text-[#13808E]">
                  Direct Concierge
                </div>
                <div className="mt-2 font-royal text-3xl text-[#1B3022]">
                  {siteContent.phone}
                </div>
                <div className="mt-1 text-sm text-[#1B3022]/85">{siteContent.address}</div>
                <div className="mt-1 text-xs uppercase tracking-wider text-[#8F5E00]">
                  {siteContent.dailyHours}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-[#C5A059]/45 bg-white p-6 shadow-md sm:p-8">
                <CornerFiligreeSVG className="pointer-events-none absolute top-3 right-3 h-9 w-9 text-[#C5A059]/50" flipX />
                <h3 className="font-royal text-3xl text-[#1B3022]">
                  Concierge Note
                </h3>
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
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSent(true);
                    }}
                    className="mt-5 space-y-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        placeholder="Full name"
                        aria-label="Full name"
                        className="rounded-xl border border-[#1B3022]/20 bg-[#F8F4EA]/50 px-4 py-3 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#13808E] focus:outline-none"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Phone number"
                        aria-label="Phone number"
                        className="rounded-xl border border-[#1B3022]/20 bg-[#F8F4EA]/50 px-4 py-3 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#13808E] focus:outline-none"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      placeholder="Your dining or banquet inquiry..."
                      aria-label="Message"
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-[#F8F4EA]/50 px-4 py-3 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#13808E] focus:outline-none"
                    />
                    <button type="submit" className="c-btn w-full">
                      <Send className="h-4 w-4" />
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1B3022]/15 bg-[#EFE8D8] py-14 text-[#1B3022]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left Schedule & Stamp */}
            <div className="flex flex-col justify-between gap-8 lg:col-span-4">
              <div>
                <North6Logo variant="brand" size="lg" subtitle="AKHAURA BORDER · AGARTALA" />
                <div className="mt-6 space-y-1 text-xs font-semibold uppercase tracking-wider text-[#1B3022]/75">
                  <div>Opening Hours</div>
                  <div className="text-sm font-bold text-[#13808E]">
                    {siteContent.dailyHours}
                  </div>
                  <div>Monday – Sunday · All 5 Cuisines</div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <RotatingEstateSeal size={118} className="text-[#1B3022]" />
              </div>
            </div>

            {/* Right Contact Grid & Navigation */}
            <div className="flex flex-col justify-between gap-10 lg:col-span-8">
              <div className="grid rounded-2xl border border-[#C5A059]/40 bg-[#F8F4EA] md:grid-cols-3">
                <div className="border-b border-[#C5A059]/30 p-5 md:border-r md:border-b-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                    Address
                  </div>
                  <div className="mt-2 text-sm font-medium text-[#1B3022]">
                    {siteContent.address}
                  </div>
                </div>
                <div className="border-b border-[#C5A059]/30 p-5 md:border-r md:border-b-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                    Phone &amp; WhatsApp
                  </div>
                  <div className="mt-2 text-sm font-bold text-[#13808E]">
                    {siteContent.phone}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                    Concierge Email
                  </div>
                  <div className="mt-2 text-sm font-medium text-[#1B3022]">
                    {siteContent.email}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-6">
                <div className="flex flex-wrap gap-6 font-royal text-2xl text-[#1B3022]">
                  <button type="button" onClick={() => onJumpToSection("hero")} className="hover:text-[#13808E]">
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={() => (onOpenMenu ? onOpenMenu() : onJumpToSection("banquet"))}
                    className="hover:text-[#13808E]"
                  >
                    Menus
                  </button>
                  <button type="button" onClick={() => onJumpToSection("banquet")} className="hover:text-[#13808E]">
                    Banquet Halls
                  </button>
                  <button type="button" onClick={() => onJumpToSection("book-banquet")} className="hover:text-[#13808E]">
                    Book Slot
                  </button>
                  <button type="button" onClick={onOpenAdmin} className="text-[#8F5E00] hover:text-[#13808E]">
                    Admin Console
                  </button>
                </div>

                <p className="text-xs text-[#1B3022]/70">
                  © {new Date().getFullYear()} NORTH 6 Restaurant &amp; Banquet.
                </p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
