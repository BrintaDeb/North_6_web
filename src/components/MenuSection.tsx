import React, { useMemo, useState } from "react";
import {
  ChefHat,
  Clock,
  Flame,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import type { CuisineName, MenuItem, SiteContent } from "../../shared/types";
import { WaterGlassTiltPanel } from "./WaterGlassTiltPanel";
import { formatINR } from "../lib/api";

export interface CartSelection {
  item: MenuItem;
  variantLabel?: string;
  unitPrice: number;
  qty: number;
}

interface MenuSectionProps {
  menuItems: MenuItem[];
  siteContent: SiteContent;
  cartEntries: Record<string, CartSelection>;
  tableNumber: string;
  onChangeTableNumber: (tbl: string) => void;
  onAddToCart: (item: MenuItem, variantLabel?: string, unitPrice?: number) => void;
  onUpdateCartQty: (cartKey: string, delta: number) => void;
  onOpenOrderDrawer: () => void;
  onAddDishToBanquet: (item: MenuItem) => void;
}

export const CUISINES_ORDER: CuisineName[] = [
  "Olive & Rosemary (European)",
  "Mehfil-E-Angaar (Tandoor)",
  "Noor-E-Zaiqa (Indian Heritage)",
  "Mandarin Court (Oriental)",
  "Artisanal Cafe & Tripura Heritage",
];

const CUISINE_SUBTITLES: Record<CuisineName, string> = {
  "Olive & Rosemary (European)":
    "Where timeless European kitchens meet contemporary sizzlers, pastas & British-continental classics",
  "Mehfil-E-Angaar (Tandoor)":
    "Charcoal clay-oven kebabs, royal Lucknowi delicacies, tandoori platters & artisanal Indian breads",
  "Noor-E-Zaiqa (Indian Heritage)":
    "The soul of India served on a plate — slow-cooked daals, regional curries, dum biryanis & sweets",
  "Mandarin Court (Oriental)":
    "Kolkata Tangra heritage, steamed baos, 7-sauce wok mains, Thai curries, Korean BBQ & noodles",
  "Artisanal Cafe & Tripura Heritage":
    "Signature triple-origin roasts, border sourdough, Tripuri Mui Borok fusion & French-local patisserie",
};

const DIETARY_FILTERS = ["All", "Veg", "Eggitarian", "Non-Veg", "Vegan"] as const;

const DINE_IN_TABLES = [
  "Table 01",
  "Table 02",
  "Table 03",
  "Table 04",
  "Table 05",
  "Table 06",
  "Table 07",
  "Table 08",
  "Table 09",
  "Table 10",
  "Garden Terrace T1",
  "Garden Terrace T2",
  "Garden Terrace T3",
  "Cafe Lounge L1",
];

export function makeCartKey(itemId: string, variantLabel?: string): string {
  return variantLabel ? `${itemId}__${variantLabel}` : itemId;
}

export const MenuSection: React.FC<MenuSectionProps> = ({
  menuItems,
  siteContent,
  cartEntries,
  tableNumber,
  onChangeTableNumber,
  onAddToCart,
  onUpdateCartQty,
  onOpenOrderDrawer,
  onAddDishToBanquet,
}) => {
  const [selectedCuisine, setSelectedCuisine] = useState<"All" | CuisineName>("All");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("All");
  const [dietary, setDietary] = useState<(typeof DIETARY_FILTERS)[number]>("All");
  const [query, setQuery] = useState("");

  // Per-dish selected variant/sauce state
  const [chosenVariant, setChosenVariant] = useState<Record<string, number>>({});
  const [chosenSauce, setChosenSauce] = useState<Record<string, string>>({});

  const restaurantDishes = useMemo(
    () => menuItems.filter((item) => item.availableRestaurant),
    [menuItems]
  );

  const featuredHighlights = useMemo(
    () => restaurantDishes.filter((d) => d.featured).slice(0, 3),
    [restaurantDishes]
  );

  const subCategoriesForActiveCuisine = useMemo(() => {
    const base =
      selectedCuisine === "All"
        ? restaurantDishes
        : restaurantDishes.filter((d) => d.cuisine === selectedCuisine);
    return ["All", ...Array.from(new Set(base.map((d) => d.category)))];
  }, [restaurantDishes, selectedCuisine]);

  const filteredDishes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurantDishes.filter((item) => {
      if (selectedCuisine !== "All" && item.cuisine !== selectedCuisine) return false;
      if (selectedSubCategory !== "All" && item.category !== selectedSubCategory) return false;
      if (dietary !== "All") {
        const matchesMain = item.dietary === dietary;
        const matchesVariant = item.variants?.some((v) => v.dietary === dietary);
        if (!matchesMain && !matchesVariant) return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.cuisine.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.ingredients.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [restaurantDishes, selectedCuisine, selectedSubCategory, dietary, query]);

  // Group filtered dishes by Cuisine -> Sub-Category so "All Cuisines" shows everything cleanly organized!
  const groupedByCuisine = useMemo(() => {
    const cuisinesToShow =
      selectedCuisine === "All" ? CUISINES_ORDER : [selectedCuisine];
    const groups: {
      cuisine: CuisineName;
      subGroups: { subCategory: string; items: MenuItem[] }[];
      totalItems: number;
    }[] = [];

    for (const c of cuisinesToShow) {
      const itemsInCuisine = filteredDishes.filter((d) => d.cuisine === c);
      if (itemsInCuisine.length === 0) continue;
      const subCats = Array.from(new Set(itemsInCuisine.map((d) => d.category)));
      const subGroups = subCats.map((sc) => ({
        subCategory: sc,
        items: itemsInCuisine.filter((d) => d.category === sc),
      }));
      groups.push({ cuisine: c, subGroups, totalItems: itemsInCuisine.length });
    }
    return groups;
  }, [filteredDishes, selectedCuisine]);

  const totalCartItems = Object.values(cartEntries).reduce((sum, e) => sum + e.qty, 0);
  const totalCartAmount = Object.values(cartEntries).reduce(
    (sum, e) => sum + e.unitPrice * e.qty,
    0
  );

  const renderDishCard = (dish: MenuItem) => {
    const hasVariants = dish.variants && dish.variants.length > 0;
    const vIdx = chosenVariant[dish.id] ?? 0;
    const activeVariant = hasVariants ? dish.variants![vIdx] || dish.variants![0] : undefined;
    const activeSauce = dish.sauceChoices?.length
      ? chosenSauce[dish.id] || dish.sauceChoices[0]
      : undefined;

    const effectiveVariantLabel = activeVariant
      ? activeSauce
        ? `${activeVariant.label} · ${activeSauce}`
        : activeVariant.label
      : activeSauce;

    const effectivePrice = activeVariant ? activeVariant.price : dish.price;
    const effectiveDietary = activeVariant?.dietary || dish.dietary;

    const cartKey = makeCartKey(dish.id, effectiveVariantLabel);
    const currentQty = cartEntries[cartKey]?.qty || 0;

    return (
      <WaterGlassTiltPanel
        key={dish.id}
        variant="light"
        maxTilt={5}
        rippleIntensity="subtle"
        innerClassName="flex h-full flex-col p-4 sm:p-5"
      >
        <div className="flex gap-3.5">
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <span className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-[#8F5E00]">
                {dish.category}
              </span>
              <DietaryPill dietary={effectiveDietary} />
            </div>
            <h4 className="mt-0.5 font-serif-display text-lg font-semibold leading-snug text-[#1B3022]">
              {dish.name}
            </h4>
            <div className="mt-0.5 line-clamp-1 text-[11px] font-medium text-[#13808E]">
              {dish.ingredients}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-serif-display text-lg font-bold text-[#1B3022]">
                {formatINR(effectivePrice)}
              </span>
              {dish.badge && (
                <span className="rounded-full bg-[#C5A059]/20 px-2 py-0.5 text-[10px] font-bold text-[#8F5E00]">
                  {dish.badge}
                </span>
              )}
            </div>
          </div>
        </div>

        <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#1B3022]/80">
          {dish.description}
        </p>

        {/* Interactive Variant / Sauce Selector */}
        {(hasVariants || dish.sauceChoices?.length) && (
          <div className="mt-3 space-y-2 border-t border-[#1B3022]/10 pt-2.5">
            {hasVariants && (
              <div className="flex flex-wrap gap-1.5">
                {dish.variants!.map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setChosenVariant((prev) => ({ ...prev, [dish.id]: idx }))}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      vIdx === idx
                        ? "bg-[#1B3022] text-[#C5A059] shadow-xs"
                        : "bg-white/80 text-[#1B3022] ring-1 ring-[#1B3022]/15 hover:bg-white"
                    }`}
                  >
                    {v.label} · {formatINR(v.price)}
                  </button>
                ))}
              </div>
            )}

            {dish.sauceChoices && dish.sauceChoices.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor={`sauce-${dish.id}`}
                  className="text-[10px] font-bold uppercase tracking-wider text-[#8F5E00]"
                >
                  Sauce:
                </label>
                <select
                  id={`sauce-${dish.id}`}
                  value={activeSauce}
                  onChange={(e) =>
                    setChosenSauce((prev) => ({ ...prev, [dish.id]: e.target.value }))
                  }
                  className="flex-1 rounded-lg border border-[#1B3022]/20 bg-white px-2 py-1 text-xs font-medium text-[#1B3022]"
                >
                  {dish.sauceChoices.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="mt-3.5 flex items-center gap-2 border-t border-[#1B3022]/10 pt-3">
          {currentQty === 0 ? (
            <button
              type="button"
              onClick={() => onAddToCart(dish, effectiveVariantLabel, effectivePrice)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B3022] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#F9F7F2] transition-colors hover:bg-[#294833]"
            >
              <Plus className="h-3.5 w-3.5 text-[#C5A059]" />
              Add to Table Order
            </button>
          ) : (
            <div className="flex flex-1 items-center justify-between rounded-xl bg-[#13808E] px-3 py-1.5 text-white">
              <button
                type="button"
                onClick={() => onUpdateCartQty(cartKey, -1)}
                className="rounded-lg p-1 hover:bg-white/15"
                aria-label={`Remove one ${dish.name}`}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-bold">{currentQty} added</span>
              <button
                type="button"
                onClick={() => onUpdateCartQty(cartKey, 1)}
                className="rounded-lg p-1 hover:bg-white/15"
                aria-label={`Add one ${dish.name}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {dish.availableBanquet && (
            <button
              type="button"
              onClick={() => onAddDishToBanquet(dish)}
              className="rounded-xl border border-[#C5A059]/60 px-2.5 py-2 text-[11px] font-semibold text-[#8F5E00] transition-colors hover:bg-[#C5A059]/20"
            >
              + Banquet
            </button>
          )}
        </div>
      </WaterGlassTiltPanel>
    );
  };

  return (
    <section id="menu" className="relative overflow-hidden bg-[#F9F7F2] py-20 sm:py-24">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Chef's Highlights Banner */}
        <div className="mb-14 text-center">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-[#8F5E00]">
            <ChefHat className="h-4 w-4 text-[#C5A059]" />
            NORTH 6 Complete Multi-Cuisine Menu
          </span>
          <h2 className="mt-3 font-serif-display text-3xl font-semibold text-[#1B3022] sm:text-5xl">
            Five Culinary Worlds, One Table
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-[#1B3022]/75">
            Explore every dish from Olive &amp; Rosemary, Mehfil-E-Angaar, Noor-E-Zaiqa, Mandarin Court, and our Artisanal Cafe. Order directly from your table via automated WhatsApp Kitchen Ticket.
          </p>
        </div>

        {/* Live Dine-In Table + Automated WhatsApp Bar */}
        <WaterGlassTiltPanel
          variant="emerald"
          maxTilt={3}
          rippleIntensity="medium"
          className="mb-14 text-white"
          innerClassName="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-8 sm:py-6"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#13808E] text-white shadow-lg">
              <MessageCircle className="h-6 w-6" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
                Dine-In WhatsApp Automation · Live Table KOT
              </div>
              <h3 className="font-serif-display text-xl font-semibold text-white sm:text-2xl">
                Ordering at the Restaurant? Pick Your Table &amp; Send to Kitchen
              </h3>
              <p className="mt-0.5 text-xs text-[#E9E5DF]/85">
                Instant Kitchen Ticket dispatched to NORTH 6 WhatsApp ({siteContent.phone}) &amp; live kitchen dashboard.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/25">
              <label
                htmlFor="quick-table-select"
                className="text-[11px] font-bold uppercase tracking-wider text-[#C5A059]"
              >
                Table:
              </label>
              <select
                id="quick-table-select"
                value={tableNumber}
                onChange={(e) => onChangeTableNumber(e.target.value)}
                className="bg-transparent text-sm font-semibold text-white focus:outline-none"
              >
                {DINE_IN_TABLES.map((t) => (
                  <option key={t} value={t} className="bg-[#1B3022] text-white">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenOrderDrawer}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C5A059] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#112016] shadow-lg transition-all hover:bg-[#d8b772]"
            >
              <UtensilsCrossed className="h-4 w-4" />
              {totalCartItems > 0
                ? `WhatsApp Checkout (${totalCartItems} · ${formatINR(totalCartAmount)})`
                : "Open Dine-In Order Tray"}
            </button>
          </div>
        </WaterGlassTiltPanel>

        {/* 3 Featured Chef Highlights */}
        {featuredHighlights.length > 0 && (
          <div className="mb-16 grid gap-6 md:grid-cols-3">
            {featuredHighlights.map((dish) => {
              const cartKey = makeCartKey(dish.id);
              const qty = cartEntries[cartKey]?.qty || 0;
              return (
                <WaterGlassTiltPanel
                  key={dish.id}
                  variant="light"
                  maxTilt={7}
                  rippleIntensity="medium"
                  innerClassName="flex h-full flex-col p-5"
                >
                  <div className="relative h-52 overflow-hidden rounded-2xl">
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    {dish.badge && (
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#1B3022]/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C5A059]">
                        <Sparkles className="h-3 w-3" />
                        {dish.badge}
                      </span>
                    )}
                    <span className="absolute right-3 bottom-3 rounded-xl bg-white/95 px-3 py-1 font-serif-display text-base font-bold text-[#1B3022] shadow-md">
                      {formatINR(dish.price)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-1 flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8F5E00]">
                        {dish.category}
                      </span>
                      <DietaryPill dietary={dish.dietary} />
                    </div>
                    <h3 className="mt-1 font-serif-display text-2xl font-semibold text-[#1B3022]">
                      {dish.name}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#1B3022]/75">
                      {dish.description}
                    </p>

                    <div className="mt-4 flex items-center gap-2 border-t border-[#1B3022]/10 pt-3">
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(dish)}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B3022] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F9F7F2] hover:bg-[#284733]"
                        >
                          <Plus className="h-3.5 w-3.5 text-[#C5A059]" />
                          Add to Order
                        </button>
                      ) : (
                        <div className="flex flex-1 items-center justify-between rounded-xl bg-[#13808E] px-3 py-1.5 text-white">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(cartKey, -1)}
                            className="rounded-lg p-1 hover:bg-white/15"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="text-xs font-bold">{qty} in tray</span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(cartKey, 1)}
                            className="rounded-lg p-1 hover:bg-white/15"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onAddDishToBanquet(dish)}
                        className="rounded-xl border border-[#C5A059]/60 bg-[#C5A059]/15 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#8F5E00] hover:bg-[#C5A059] hover:text-[#112016]"
                      >
                        + Banquet
                      </button>
                    </div>
                  </div>
                </WaterGlassTiltPanel>
              );
            })}
          </div>
        )}

        {/* Cuisine Selector Tabs + Search + Sub-Course Pills */}
        <div className="mb-10 space-y-4 rounded-3xl border border-[#1B3022]/12 bg-[#E9E5DF]/75 p-4 backdrop-blur-md sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCuisine("All");
                  setSelectedSubCategory("All");
                }}
                className={`rounded-2xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedCuisine === "All"
                    ? "bg-[#1B3022] text-[#C5A059] shadow-md"
                    : "bg-white/85 text-[#1B3022] hover:bg-white"
                }`}
              >
                All Cuisines ({restaurantDishes.length})
              </button>
              {CUISINES_ORDER.map((cuisine) => {
                const count = restaurantDishes.filter((d) => d.cuisine === cuisine).length;
                return (
                  <button
                    key={cuisine}
                    type="button"
                    onClick={() => {
                      setSelectedCuisine(cuisine);
                      setSelectedSubCategory("All");
                    }}
                    className={`rounded-2xl px-4 py-2.5 text-xs font-bold tracking-wide transition-all ${
                      selectedCuisine === cuisine
                        ? "bg-[#1B3022] text-[#C5A059] shadow-md"
                        : "bg-white/85 text-[#1B3022] hover:bg-white"
                    }`}
                  >
                    {cuisine} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-[#1B3022]/10 pt-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {subCategoriesForActiveCuisine.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubCategory(sub)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    selectedSubCategory === sub
                      ? "bg-[#13808E] text-white"
                      : "bg-white/70 text-[#1B3022]/85 hover:bg-white"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-white/70 p-1">
                {DIETARY_FILTERS.map((df) => (
                  <button
                    key={df}
                    type="button"
                    onClick={() => setDietary(df)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      dietary === df
                        ? "bg-[#1B3022] text-[#C5A059]"
                        : "text-[#1B3022]/75 hover:bg-white"
                    }`}
                  >
                    {df}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1B3022]/50" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dish, sauce, spice..."
                  aria-label="Search full menu"
                  className="w-full rounded-xl border border-[#1B3022]/15 bg-white py-2 pr-3 pl-9 text-sm text-[#1B3022] placeholder:text-[#1B3022]/45 focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* All Menu Grouped Cleanly by Cuisine -> Course */}
        <div className="space-y-16">
          {groupedByCuisine.map((group) => (
            <div key={group.cuisine} className="space-y-8">
              <div className="flex flex-col justify-between gap-3 border-b-2 border-[#C5A059]/50 pb-4 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#8F5E00]">
                    <Flame className="h-3.5 w-3.5 text-[#C5A059]" />
                    Cuisine Chapter · {group.totalItems} Dishes
                  </span>
                  <h3 className="mt-1 font-serif-display text-3xl font-semibold text-[#1B3022] sm:text-4xl">
                    {group.cuisine}
                  </h3>
                  <p className="mt-1 text-sm text-[#1B3022]/75">
                    {CUISINE_SUBTITLES[group.cuisine]}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#1B3022] px-3.5 py-1.5 text-[11px] font-semibold text-[#C5A059] sm:self-auto">
                  <Clock className="h-3.5 w-3.5" />
                  {siteContent.dailyHours}
                </span>
              </div>

              <div className="space-y-10">
                {group.subGroups.map((sub) => (
                  <div key={sub.subCategory}>
                    <div className="mb-4 flex items-center gap-3">
                      <h4 className="font-serif-display text-xl font-semibold text-[#1B3022] sm:text-2xl">
                        {sub.subCategory}
                      </h4>
                      <span className="rounded-full bg-[#E9E5DF] px-2.5 py-0.5 text-xs font-semibold text-[#1B3022]/75">
                        {sub.items.length}
                      </span>
                      <div className="h-px flex-1 bg-[#1B3022]/10" />
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {sub.items.map(renderDishCard)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {groupedByCuisine.length === 0 && (
          <div className="mt-8 rounded-3xl border border-[#1B3022]/10 bg-white/80 p-10 text-center">
            <p className="font-serif-display text-xl text-[#1B3022]">
              No dishes matched your filter across cuisines.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCuisine("All");
                setSelectedSubCategory("All");
                setDietary("All");
                setQuery("");
              }}
              className="mt-4 rounded-xl bg-[#1B3022] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#C5A059]"
            >
              Show All Dishes
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export const DietaryPill: React.FC<{ dietary: MenuItem["dietary"] }> = ({ dietary }) => {
  const color =
    dietary === "Non-Veg"
      ? "border-[#8F5E00] text-[#8F5E00]"
      : "border-[#13808E] text-[#13808E]";
  const dot =
    dietary === "Non-Veg"
      ? "bg-[#8F5E00]"
      : "bg-[#13808E]";
  return (
    <span
      className={`font-clean inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${color}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {dietary}
    </span>
  );
};
