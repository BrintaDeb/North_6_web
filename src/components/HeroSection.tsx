import React, { useState } from "react";
import { ArrowRight, CalendarClock, MessageCircle, Utensils } from "lucide-react";
import type { SiteContent } from "../../shared/types";
import { WaterGlassTiltPanel } from "./WaterGlassTiltPanel";
import {
  BotanicalSprigSVG,
  CornerFiligreeSVG,
  RotatingEstateSeal,
} from "./BotanicalOrnaments";

interface HeroSectionProps {
  content: SiteContent;
  onExploreMenu: () => void;
  onHostEvent: () => void;
  onOpenDineInWhatsApp: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreMenu,
  onHostEvent,
  onOpenDineInWhatsApp,
}) => {
  const [heroSlide, setHeroSlide] = useState<0 | 1 | 2>(0);
  const heroBg =
    heroSlide === 0
      ? "/media/hero-aerial-twilight.png"
      : heroSlide === 1
      ? "/media/hero-exterior-facade.png"
      : "/media/banquet-grand-majestic-hall.jpg";

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-[#1B3022] text-[#F8F4EA]"
    >
      {/* Subtle Ambient Radial Glow & Botanical Watermarks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[#13808E]/20 blur-3xl"
      />
      <BotanicalSprigSVG className="pointer-events-none absolute -bottom-8 -left-6 h-56 w-56 text-[#C5A059]/10" />

      <div className="mx-auto grid max-w-[1600px] lg:min-h-[85vh] lg:grid-cols-12">
        {/* Left Asymmetric Editorial Stage */}
        <div className="relative z-20 flex flex-col justify-between px-5 pt-10 pb-8 text-center sm:px-10 sm:py-14 lg:col-span-5 lg:py-20 lg:pr-6 lg:text-left">
          <CornerFiligreeSVG className="pointer-events-none absolute top-4 left-4 h-8 w-8 text-[#C5A059]/35 sm:h-10 sm:w-10" />
          <CornerFiligreeSVG className="pointer-events-none absolute top-4 right-4 h-8 w-8 text-[#C5A059]/35 lg:hidden" flipX />

          <div className="flex flex-col items-center lg:items-start">
            <div className="relative inline-block">
              <h1 className="font-royal text-5xl leading-[1.02] text-[#F8F4EA] sm:text-7xl xl:text-[5.25rem]">
                NORTH 6
              </h1>
              {/* Hand-drawn Champagne Gold Brush Flourish */}
              <svg
                aria-hidden="true"
                viewBox="0 0 240 16"
                fill="none"
                className="mx-auto mt-1 h-3 w-44 text-[#C5A059] sm:w-60 lg:mx-0"
              >
                <path
                  d="M4 10C65 3 160 2 236 9"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="236" cy="9" r="2.2" fill="currentColor" />
              </svg>
            </div>

            <p className="font-editorial mt-4 max-w-sm text-xl italic leading-snug text-[#EFE8D8]/95 sm:mt-5 sm:text-3xl">
              Cafe, Five Cuisines &amp; Grand Banquet
              <span className="mt-1 block not-italic font-royal text-base text-[#C5A059] sm:text-xl">
                Akhaura Border · Agartala
              </span>
            </p>

            <div className="mt-7 grid w-full max-w-sm grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:mt-9 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap">
              <button
                type="button"
                onClick={onExploreMenu}
                className="c-btn c-btn-light w-full justify-center rounded-full sm:w-auto"
              >
                <Utensils className="h-4 w-4" />
                Explore Menus
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onHostEvent}
                className="font-royal inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#C5A059]/80 bg-[#122117]/40 px-5 text-sm tracking-wide text-[#F8F4EA] backdrop-blur-sm transition-all hover:border-[#13808E] hover:bg-[#13808E] active:scale-[0.98] sm:w-auto sm:px-6"
              >
                <CalendarClock className="h-4 w-4 text-[#C5A059]" />
                Book Banquet
              </button>
            </div>
          </div>

          {/* Two Elevated Water-Glass Tilt Portals (Strictly Aligned 2-Col on Mobile & Desktop) */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4">
            <WaterGlassTiltPanel
              variant="light"
              maxTilt={8}
              rippleIntensity="medium"
              className="h-full cursor-pointer rounded-2xl! text-left"
              onClick={onOpenDineInWhatsApp}
              innerClassName="flex h-full flex-col justify-between p-3.5 sm:p-4 text-[#1B3022]"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-clean text-[9px] font-bold uppercase tracking-[0.14em] text-[#13808E] sm:text-[10px] sm:tracking-[0.18em]">
                  Table Order
                </span>
                <MessageCircle className="h-4 w-4 shrink-0 text-[#13808E]" />
              </div>
              <div className="font-royal mt-1.5 text-lg leading-tight sm:text-2xl">
                WhatsApp KOT
              </div>
            </WaterGlassTiltPanel>

            <WaterGlassTiltPanel
              variant="emerald"
              maxTilt={8}
              rippleIntensity="medium"
              className="h-full cursor-pointer rounded-2xl! text-left"
              onClick={onHostEvent}
              innerClassName="flex h-full flex-col justify-between p-3.5 sm:p-4 text-[#F8F4EA]"
            >
              <div className="font-clean text-[9px] font-bold uppercase tracking-[0.14em] text-[#C5A059] sm:text-[10px] sm:tracking-[0.18em]">
                Up to 500 Guests
              </div>
              <div className="font-royal mt-1.5 text-lg leading-tight sm:text-2xl">
                Grand Banquet
              </div>
            </WaterGlassTiltPanel>
          </div>
        </div>

        {/* Right Clear Photo Column with Sculpted Wave (Mobile Horizontal + Desktop Vertical) */}
        <div className="relative h-[290px] overflow-hidden sm:h-[360px] lg:col-span-7 lg:h-auto lg:min-h-full">
          {/* Mobile Horizontal Sculpted Top Wave */}
          <svg
            aria-hidden="true"
            viewBox="0 0 720 64"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 left-0 z-10 h-10 w-full lg:hidden"
          >
            <path
              d="M0 0H720V26C560 62 390 4 210 38C105 56 42 36 0 22V0Z"
              fill="#1B3022"
            />
            <path
              d="M0 22C42 36 105 56 210 38C390 4 560 62 720 26"
              fill="none"
              stroke="#C5A059"
              strokeOpacity="0.65"
              strokeWidth="2.4"
            />
          </svg>

          {/* Desktop Vertical Sculpted Wave */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 720"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 left-0 z-10 hidden h-full w-32 lg:block"
          >
            <path
              d="M0 0H145C110 120 175 215 115 355C65 470 155 595 95 720H0V0Z"
              fill="#1B3022"
            />
            <path
              d="M145 0C110 120 175 215 115 355C65 470 155 595 95 720"
              fill="none"
              stroke="#C5A059"
              strokeOpacity="0.65"
              strokeWidth="2.5"
            />
          </svg>

          {/* Rotating Brass Compass Estate Seal */}
          <div className="n6-float-slow pointer-events-none absolute top-10 right-4 z-20 rounded-full bg-[#1B3022]/85 p-1 text-[#C5A059] shadow-2xl ring-1 ring-[#C5A059]/45 backdrop-blur-md lg:right-auto lg:left-8 lg:p-1.5">
            <RotatingEstateSeal size={76} className="lg:hidden" />
            <RotatingEstateSeal size={108} className="hidden lg:inline-flex" />
          </div>

          <img
            src={heroBg}
            alt="NORTH 6 Restaurant and Banquet estate"
            className="h-full w-full object-cover object-center transition-all duration-700"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#122117]/70 to-transparent"
          />

          <div className="font-clean absolute bottom-4 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#C5A059]/50 bg-[#1B3022]/90 p-1.5 shadow-xl backdrop-blur-md lg:right-5 lg:bottom-5 lg:left-auto lg:translate-x-0">
            {[
              { idx: 0 as const, label: "Estate" },
              { idx: 1 as const, label: "Facade" },
              { idx: 2 as const, label: "Hall" },
            ].map((tab) => (
              <button
                key={tab.idx}
                type="button"
                onClick={() => setHeroSlide(tab.idx)}
                className={`rounded-full px-4 py-1.5 text-xs tracking-wide transition-all ${
                  heroSlide === tab.idx
                    ? "bg-[#C5A059] font-bold text-[#1B3022] shadow-sm"
                    : "text-[#F8F4EA] hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
