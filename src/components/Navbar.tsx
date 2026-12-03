import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  MapPin,
  Menu,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { North6Logo } from "./North6Logo";

export type ActiveView = "home" | "menu" | "admin";

interface NavbarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  cartCount: number;
  onOpenOrderDrawer: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onChangeView,
  cartCount,
  onOpenOrderDrawer,
  onJumpToSection,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [elevated, setElevated] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setElevated(y > 16);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleHomeAnchor = (id: string) => {
    setMobileOpen(false);
    if (activeView !== "home") {
      onChangeView("home");
      setTimeout(() => onJumpToSection(id), 80);
    } else {
      onJumpToSection(id);
    }
  };

  const handleOpenMenuPage = () => {
    setMobileOpen(false);
    onChangeView("menu");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b bg-[#F8F4EA]/95 backdrop-blur-lg transition-shadow duration-300 ${
        elevated
          ? "border-[#C5A059]/45 shadow-[0_12px_34px_-14px_rgba(27,48,34,0.22)]"
          : "border-[#1B3022]/15"
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-2 px-3.5 sm:h-20 sm:px-6 lg:flex lg:justify-between lg:px-8"
      >
        {/* Mobile Left Hamburger (Balanced against Right Actions) */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#1B3022]/20 bg-[#EFE8D8]/70 text-[#1B3022] transition-all hover:border-[#13808E] hover:bg-[#13808E] hover:text-[#F8F4EA] active:scale-95 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        {/* Desktop Left Interactive Nav Links */}
        <div className="hidden flex-1 items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={handleOpenMenuPage}
            className={`n6-nav-link group font-royal text-base tracking-wide ${
              activeView === "menu" ? "is-active font-semibold" : "text-[#1B3022]"
            }`}
          >
            <Utensils className="h-3.5 w-3.5 text-[#C5A059] transition-transform duration-300 group-hover:rotate-12" />
            <span>Menus</span>
          </button>
          <button
            type="button"
            onClick={() => handleHomeAnchor("banquet")}
            className="n6-nav-link group font-royal text-base tracking-wide text-[#1B3022]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#C5A059] transition-transform duration-300 group-hover:scale-125" />
            <span>Banquet</span>
          </button>
          <button
            type="button"
            onClick={() => handleHomeAnchor("book-banquet")}
            className="n6-nav-link group font-royal text-base tracking-wide text-[#1B3022]"
          >
            <CalendarClock className="h-3.5 w-3.5 text-[#C5A059] transition-transform duration-300 group-hover:-translate-y-0.5" />
            <span>Book Slot</span>
          </button>
        </div>

        {/* Centered Interactive Brand Mark */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => handleHomeAnchor("hero")}
            className="group inline-flex items-center rounded-2xl px-2 py-1 transition-transform duration-300 hover:scale-[1.03] active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#13808E]"
          >
            <North6Logo
              variant="brand"
              size="sm"
              subtitle="AKHAURA · AGARTALA"
              className="sm:hidden"
            />
            <North6Logo
              variant="brand"
              size="md"
              subtitle="AKHAURA · AGARTALA"
              className="hidden sm:inline-flex"
            />
          </button>
        </div>

        {/* Right Actions (Aligned for Mobile + Desktop) */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-3 lg:flex-1">
          <button
            type="button"
            onClick={() => handleHomeAnchor("contact")}
            className="n6-nav-link group hidden font-royal text-base tracking-wide text-[#1B3022] lg:inline-flex"
          >
            <MapPin className="h-3.5 w-3.5 text-[#C5A059] transition-transform duration-300 group-hover:scale-110" />
            <span>Visit</span>
          </button>

          <button
            type="button"
            onClick={onOpenOrderDrawer}
            className="group relative inline-flex h-10 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-[#1B3022] bg-[#1B3022] px-3 text-xs font-medium tracking-wider text-[#F8F4EA] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#13808E] hover:bg-[#13808E] hover:shadow-md active:scale-95 sm:h-10 sm:px-4"
            aria-label={`Open Table Tray (${cartCount} items)`}
          >
            <ShoppingBag className="h-4 w-4 text-[#C5A059] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
            <span className="font-clean hidden uppercase sm:inline">Tray</span>
            {cartCount > 0 && (
              <span className="font-clean tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C5A059] px-1 text-[10px] font-bold text-[#1B3022]">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onChangeView(activeView === "admin" ? "home" : "admin");
            }}
            className={`group inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs transition-all duration-300 hover:-translate-y-0.5 active:scale-95 sm:px-3.5 ${
              activeView === "admin"
                ? "border-[#13808E] bg-[#13808E] text-[#F8F4EA] shadow-md"
                : "border-[#1B3022]/25 bg-white/60 text-[#1B3022] hover:border-[#C5A059] hover:bg-white hover:shadow-sm"
            }`}
            aria-label={activeView === "admin" ? "Exit Admin Console" : "Admin Console"}
          >
            <ShieldCheck className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
            <span className="font-clean hidden uppercase tracking-wider sm:inline">
              {activeView === "admin" ? "Exit" : "Admin"}
            </span>
          </button>
        </div>
      </nav>

      {/* Live Scroll Progress Gold/Teal Hairline */}
      <div className="pointer-events-none h-[2px] w-full bg-[#1B3022]/8">
        <div
          className="h-full origin-left bg-gradient-to-r from-[#13808E] via-[#C5A059] to-[#1B3022] transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Polished Mobile Slide-Down Drawer */}
      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 top-16 bottom-0 z-40 bg-[#122117]/40 backdrop-blur-xs sm:top-20 lg:hidden"
          />
          <div className="relative z-50 border-t border-[#C5A059]/30 bg-[#F8F4EA] px-5 pt-3 pb-6 text-[#1B3022] shadow-2xl lg:hidden">
            <div className="flex flex-col divide-y divide-[#1B3022]/10">
              <button
                type="button"
                onClick={() => handleHomeAnchor("hero")}
                className="flex min-h-[48px] items-center justify-between py-2.5 text-left font-royal text-xl text-[#1B3022]"
              >
                <span>Home Sanctuary</span>
                <ChevronRight className="h-4 w-4 text-[#C5A059]" />
              </button>
              <button
                type="button"
                onClick={handleOpenMenuPage}
                className="flex min-h-[48px] items-center justify-between py-2.5 text-left font-royal text-xl text-[#13808E]"
              >
                <span>Full Menus (5 Cuisines)</span>
                <ChevronRight className="h-4 w-4 text-[#13808E]" />
              </button>
              <button
                type="button"
                onClick={() => handleHomeAnchor("banquet")}
                className="flex min-h-[48px] items-center justify-between py-2.5 text-left font-royal text-xl text-[#1B3022]"
              >
                <span>Banquet Spaces</span>
                <ChevronRight className="h-4 w-4 text-[#C5A059]" />
              </button>
              <button
                type="button"
                onClick={() => handleHomeAnchor("book-banquet")}
                className="flex min-h-[48px] items-center justify-between py-2.5 text-left font-royal text-xl text-[#1B3022]"
              >
                <span>Book Slot &amp; Menu</span>
                <ChevronRight className="h-4 w-4 text-[#C5A059]" />
              </button>
              <button
                type="button"
                onClick={() => handleHomeAnchor("contact")}
                className="flex min-h-[48px] items-center justify-between py-2.5 text-left font-royal text-xl text-[#1B3022]"
              >
                <span>Visit &amp; Socials</span>
                <ChevronRight className="h-4 w-4 text-[#C5A059]" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenOrderDrawer();
                }}
                className="font-clean inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#1B3022] px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F8F4EA]"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#C5A059]" />
                Tray ({cartCount})
              </button>
              <a
                href="https://wa.me/918777845949"
                target="_blank"
                rel="noopener noreferrer"
                className="font-clean inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#25D366] px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0b2917]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </>
      )}
    </header>
  );
};
