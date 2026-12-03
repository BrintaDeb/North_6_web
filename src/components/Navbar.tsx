import React, { useState } from "react";
import { Menu, ShieldCheck, ShoppingBag, X } from "lucide-react";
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

  const linkClass = (isActive = false) =>
    `text-sm tracking-wide transition-colors hover:text-[#13808E] ${
      isActive ? "text-[#13808E] underline decoration-1 underline-offset-8" : "text-[#1B3022]"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#1B3022]/20 bg-[#F8F4EA]/95 backdrop-blur-md">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        {/* Left Links */}
        <div className="hidden flex-1 items-center gap-8 lg:flex">
          <button
            type="button"
            onClick={handleOpenMenuPage}
            className={linkClass(activeView === "menu")}
          >
            Menus
          </button>
          <button
            type="button"
            onClick={() => handleHomeAnchor("banquet")}
            className={linkClass(false)}
          >
            Banquet
          </button>
          <button
            type="button"
            onClick={() => handleHomeAnchor("book-banquet")}
            className={linkClass(false)}
          >
            Book Slot
          </button>
        </div>

        {/* Centered Brand Mark */}
        <button
          type="button"
          onClick={() => handleHomeAnchor("hero")}
          className="group shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#13808E]"
        >
          <North6Logo variant="brand" size="md" subtitle="AKHAURA · AGARTALA" />
        </button>

        {/* Right Actions */}
        <div className="flex flex-1 items-center justify-end gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => handleHomeAnchor("contact")}
            className={`hidden lg:inline-block ${linkClass(false)}`}
          >
            Visit
          </button>

          <button
            type="button"
            onClick={onOpenOrderDrawer}
            className="inline-flex items-center gap-2 rounded-full border border-[#1B3022] bg-[#1B3022] px-4 py-2 text-xs font-medium tracking-wider text-[#F8F4EA] transition-colors hover:bg-[#13808E] hover:border-[#13808E]"
            aria-label={`Open Table Tray (${cartCount} items)`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#C5A059]" />
            <span className="font-clean hidden uppercase sm:inline">Tray</span>
            {cartCount > 0 && (
              <span className="font-clean inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C5A059] px-1 text-[10px] font-bold text-[#1B3022]">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeView(activeView === "admin" ? "home" : "admin")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs transition-colors ${
              activeView === "admin"
                ? "border-[#13808E] bg-[#13808E] text-[#F8F4EA]"
                : "border-[#1B3022]/30 text-[#1B3022] hover:border-[#1B3022]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="font-clean hidden uppercase tracking-wider sm:inline">
              {activeView === "admin" ? "Exit" : "Admin"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1B3022]/30 text-[#1B3022] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#1B3022]/15 bg-[#F8F4EA] px-6 py-4 text-[#1B3022] shadow-lg lg:hidden">
          <div className="flex flex-col divide-y divide-[#1B3022]/10">
            <button
              type="button"
              onClick={() => handleHomeAnchor("hero")}
              className="py-3 text-left text-base"
            >
              Home
            </button>
            <button
              type="button"
              onClick={handleOpenMenuPage}
              className="py-3 text-left text-base font-semibold text-[#13808E]"
            >
              Full Menus (5 Cuisines)
            </button>
            <button
              type="button"
              onClick={() => handleHomeAnchor("banquet")}
              className="py-3 text-left text-base"
            >
              Banquet Halls
            </button>
            <button
              type="button"
              onClick={() => handleHomeAnchor("book-banquet")}
              className="py-3 text-left text-base"
            >
              Book Slot &amp; Menu
            </button>
            <button
              type="button"
              onClick={() => handleHomeAnchor("contact")}
              className="py-3 text-left text-base"
            >
              Visit Us
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
