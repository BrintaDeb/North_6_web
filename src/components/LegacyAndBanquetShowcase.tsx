import React from "react";
import { ArrowRight, Users } from "lucide-react";
import type { BanquetHall, BanquetPackage, SiteContent } from "../../shared/types";
import { WaterGlassTiltPanel } from "./WaterGlassTiltPanel";
import { BotanicalSprigSVG, CornerFiligreeSVG } from "./BotanicalOrnaments";
import { formatINR } from "../lib/api";

interface LegacyAndBanquetShowcaseProps {
  siteContent: SiteContent;
  halls: BanquetHall[];
  packages: BanquetPackage[];
  onSelectHallForBooking: (hallId: string) => void;
  onSelectPackageForBooking: (pkgId: string) => void;
}

export const LegacyAndBanquetShowcase: React.FC<LegacyAndBanquetShowcaseProps> = ({
  siteContent,
  halls,
  packages,
  onSelectHallForBooking,
  onSelectPackageForBooking,
}) => {
  return (
    <>
      {/* Creative Courtyard Triad on Tactile Paper Grain #F8F4EA */}
      <section
        id="banquet"
        className="n6-paper-texture relative overflow-hidden bg-[#F8F4EA] py-14 text-[#1B3022] sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col items-center justify-between gap-4 border-b border-[#C5A059]/35 pb-5 text-center sm:mb-12 sm:flex-row sm:items-end sm:text-left">
            <div>
              <h2 className="font-royal text-4xl text-[#1B3022] sm:text-5xl">
                Our Spaces
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectHallForBooking(halls[0]?.id || "hall-grand-majestic")}
              className="c-btn w-full rounded-full sm:w-auto"
            >
              Reserve Event
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid items-stretch gap-6 lg:grid-cols-3 lg:items-end lg:gap-7">
            {halls.map((hall, idx) => {
              const isCenterArch = idx === 1;
              return (
                <WaterGlassTiltPanel
                  key={hall.id}
                  variant={isCenterArch ? "emerald" : "light"}
                  maxTilt={7}
                  rippleIntensity="medium"
                  className={`cursor-pointer ${isCenterArch ? "lg:-translate-y-3" : ""}`}
                  onClick={() => onSelectHallForBooking(hall.id)}
                  innerClassName="relative flex h-full flex-col p-3.5 sm:p-4"
                >
                  <CornerFiligreeSVG
                    className={`pointer-events-none absolute top-2 right-2 h-8 w-8 ${
                      isCenterArch ? "text-[#C5A059]/45" : "text-[#C5A059]/60"
                    }`}
                    flipX
                  />

                  <div
                    className={`relative overflow-hidden ${
                      isCenterArch
                        ? "h-60 rounded-t-[84px] rounded-b-2xl ring-1 ring-[#C5A059]/45 sm:h-72 sm:rounded-t-[105px]"
                        : "h-56 rounded-2xl sm:h-64"
                    }`}
                  >
                    <img
                      src={hall.image}
                      alt={hall.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="font-clean absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#1B3022]/90 px-3 py-1 text-xs font-medium text-[#F8F4EA] backdrop-blur-sm">
                      <Users className="h-3.5 w-3.5 text-[#C5A059]" />
                      {hall.capacityMax} Guests
                    </div>
                    <div className="font-clean tabular-nums absolute right-3 bottom-3 rounded-full bg-[#C5A059] px-3.5 py-1 text-xs font-bold text-[#1B3022] shadow-md">
                      {formatINR(hall.baseHallFee)}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between px-1 pb-1">
                    <div>
                      <h3
                        className={`font-royal text-2xl ${
                          isCenterArch ? "text-[#F8F4EA]" : "text-[#1B3022]"
                        }`}
                      >
                        {hall.name}
                      </h3>
                      <div
                        className={`font-clean tabular-nums text-xs ${
                          isCenterArch ? "text-[#C5A059]" : "text-[#13808E]"
                        }`}
                      >
                        {hall.areaSqm}
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-transform group-hover:translate-x-1 ${
                        isCenterArch
                          ? "border-[#C5A059]/60 text-[#C5A059]"
                          : "border-[#1B3022]/25 text-[#1B3022]"
                      }`}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </WaterGlassTiltPanel>
              );
            })}
          </div>

          {/* 3 Editorial Package Pills */}
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {packages.map((pkg, idx) => (
              <button
                key={pkg.id}
                type="button"
                onClick={() => onSelectPackageForBooking(pkg.id)}
                className="group flex items-center justify-between rounded-2xl border border-[#C5A059]/40 bg-[#EFE8D8]/85 px-6 py-4 text-left backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#13808E] hover:bg-white hover:shadow-lg"
              >
                <div className="min-w-0 pr-3">
                  <div className="font-editorial text-xs font-semibold uppercase tracking-[0.2em] text-[#8F5E00]">
                    0{idx + 1} · Tier
                  </div>
                  <div className="font-royal text-2xl text-[#1B3022] group-hover:text-[#13808E]">
                    {pkg.name}
                  </div>
                  <div className="font-clean truncate text-xs text-[#13808E]">
                    {pkg.subtitle}
                  </div>
                </div>
                <span className="font-clean tabular-nums shrink-0 rounded-full bg-[#1B3022] px-3 py-1 text-xs font-bold text-[#C5A059]">
                  +{formatINR(pkg.perksFee)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Coastal Teal #13808E Architectural Legacy & Quote Strip */}
      <section className="relative overflow-hidden bg-[#13808E] py-14 text-[#F8F4EA] sm:py-22">
        <BotanicalSprigSVG className="pointer-events-none absolute top-4 right-10 h-44 w-44 text-[#F8F4EA]/10 sm:h-60 sm:w-60" />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-8 px-4 text-center sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:text-left">
          <div className="lg:col-span-7">
            <h2 className="font-royal text-3xl text-[#F8F4EA] sm:text-5xl">
              {siteContent.legacyTitle}
            </h2>
            <blockquote className="font-editorial mt-4 text-xl italic leading-relaxed text-[#F8F4EA]/95 sm:mt-5 sm:text-3xl">
              &ldquo;{siteContent.testimonialQuote}&rdquo;
            </blockquote>
            <div className="font-clean mt-4 flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#EFE8D8]/85 sm:mt-5 lg:justify-start">
              <span className="h-px w-8 bg-[#C5A059]" />
              {siteContent.testimonialAuthor}
            </div>
          </div>

          <div className="lg:col-span-5">
            <WaterGlassTiltPanel
              variant="dark"
              maxTilt={7}
              rippleIntensity="medium"
              className="rounded-t-[86px]! rounded-b-3xl! sm:rounded-t-[110px]!"
              innerClassName="p-2.5 sm:p-3"
            >
              <img
                src="/media/legacy-architectural-sketch.png"
                alt="NORTH 6 Estate Illustration"
                className="h-56 w-full rounded-t-[74px] rounded-b-2xl object-cover sm:h-64 sm:rounded-t-[96px]"
              />
            </WaterGlassTiltPanel>
          </div>
        </div>
      </section>
    </>
  );
};
