import React from "react";
import { ArrowRight, Eye, Plus } from "lucide-react";
import type { CuisineName, MenuItem } from "../../shared/types";
import { formatINR } from "../lib/api";
import { WaterGlassTiltPanel } from "./WaterGlassTiltPanel";
import { DietaryPill } from "./MenuSection";

interface HomeMenuPreviewProps {
  menuItems: MenuItem[];
  onOpenFullMenu: (cuisine?: "All" | CuisineName) => void;
  onAddToCart: (item: MenuItem) => void;
  onInspectDish: (item: MenuItem) => void;
}

const CUISINE_CARDS: {
  cuisine: CuisineName;
  short: string;
  subtitle: string;
  image: string;
  blockClass: string;
}[] = [
  {
    cuisine: "Olive & Rosemary (European)",
    short: "Olive & Rosemary",
    subtitle: "European & Continental",
    image: "/media/cuisine-bg-european.jpg",
    blockClass: "bg-[#263150] text-[#F8EFDC]",
  },
  {
    cuisine: "Mehfil-E-Angaar (Tandoor)",
    short: "Mehfil-E-Angaar",
    subtitle: "Charcoal Clay Tandoor",
    image: "/media/cuisine-bg-tandoor.jpg",
    blockClass: "bg-[#3D2B1F] text-[#F8F4EA]",
  },
  {
    cuisine: "Noor-E-Zaiqa (Indian Heritage)",
    short: "Noor-E-Zaiqa",
    subtitle: "Royal Indian & Biryani",
    image: "/media/cuisine-bg-indian.jpg",
    blockClass: "bg-[#1B3022] text-[#F8F4EA]",
  },
  {
    cuisine: "Mandarin Court (Oriental)",
    short: "Mandarin Court",
    subtitle: "Oriental, Bao & 7-Sauce Wok",
    image: "/media/cuisine-bg-oriental.jpg",
    blockClass: "bg-[#13808E] text-[#F8F4EA]",
  },
  {
    cuisine: "Artisanal Cafe & Tripura Heritage",
    short: "Cafe & Heritage",
    subtitle: "Coffee & Tripuri Fusion",
    image: "/media/cuisine-bg-heritage-cafe.jpg",
    blockClass: "bg-[#5C6E49] text-[#F8F4EA]",
  },
];

export const HomeMenuPreview: React.FC<HomeMenuPreviewProps> = ({
  menuItems,
  onOpenFullMenu,
  onAddToCart,
  onInspectDish,
}) => {
  const highlights = menuItems.filter((d) => d.featured).slice(0, 3);

  return (
    <section id="menu-preview" className="bg-[#F8F4EA] py-20 text-[#1B3022] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h2 className="font-royal text-4xl text-[#1B3022] sm:text-5xl">
            Culinary Menus
          </h2>

          <button
            type="button"
            onClick={() => onOpenFullMenu("All")}
            className="c-btn self-start md:self-auto"
          >
            Explore All {menuItems.length} Dishes
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Minimal Highlight Cards */}
        <div className="mb-14 grid gap-6 md:grid-cols-3">
          {highlights.map((dish) => (
            <WaterGlassTiltPanel
              key={dish.id}
              variant="light"
              maxTilt={6}
              rippleIntensity="subtle"
              innerClassName="flex h-full flex-col p-5 text-[#1B3022]"
            >
              <button
                type="button"
                onClick={() => onInspectDish(dish)}
                className="group/img relative h-52 w-full overflow-hidden rounded-2xl border border-[#1B3022]/15 text-left"
              >
                <img
                  src={dish.image}
                  alt={dish.name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                />
                <span className="absolute right-0 bottom-0 rounded-tl-xl bg-[#1B3022] px-3 py-1.5 text-sm font-bold uppercase tracking-wider text-[#C5A059]">
                  {formatINR(dish.price)}
                </span>
              </button>

              <div className="mt-4 flex flex-1 flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#13808E]">
                    {dish.badge || dish.category}
                  </span>
                  <DietaryPill dietary={dish.dietary} />
                </div>

                <button
                  type="button"
                  onClick={() => onInspectDish(dish)}
                  className="mt-1.5 text-left font-royal text-2xl text-[#1B3022] hover:text-[#13808E]"
                >
                  {dish.name}
                </button>

                <div className="mt-5 flex items-center gap-2 border-t border-[#1B3022]/15 pt-4">
                  <button
                    type="button"
                    onClick={() => onAddToCart(dish)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B3022] py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F8F4EA] transition-colors hover:bg-[#13808E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Order Dish
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectDish(dish)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#1B3022]/25 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#1B3022] hover:bg-[#13808E] hover:text-[#F8F4EA]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                </div>
              </div>
            </WaterGlassTiltPanel>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CUISINE_CARDS.map((card) => {
            const count = menuItems.filter((m) => m.cuisine === card.cuisine).length;
            return (
              <button
                key={card.cuisine}
                type="button"
                onClick={() => onOpenFullMenu(card.cuisine)}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-[#C5A059]/30 text-left transition-transform duration-300 hover:-translate-y-1 ${card.blockClass}`}
              >
                <div className="relative h-36 w-full overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.short}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute top-2 left-2 rounded-full bg-[#F8F4EA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1B3022]">
                    {count} Dishes
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-royal text-lg font-semibold">{card.short}</h3>
                  <p className="mt-1 flex-1 text-xs opacity-90">{card.subtitle}</p>
                  <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider underline-offset-4 group-hover:underline">
                    Open Menu <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
