import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BellRing,
  Check,
  Eye,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Wifi,
} from "lucide-react";
import type { CuisineName, MenuItem, SiteContent } from "../../shared/types";
import { formatINR } from "../lib/api";
import {
  CUISINES_ORDER,
  DietaryPill,
  makeCartKey,
  type CartSelection,
} from "../lib/menuHelpers";
import { CuisineEmblemSVG } from "./BotanicalOrnaments";
import { MenuQRModal } from "./MenuQRModal";
import { TableCompanionModal, type CompanionTab } from "./TableCompanionModal";

interface MenuPageProps {
  menuItems: MenuItem[];
  siteContent: SiteContent;
  cartEntries: Record<string, CartSelection>;
  tableNumber: string;
  initialCuisine?: "All" | CuisineName;
  onChangeTableNumber: (tbl: string) => void;
  onAddToCart: (item: MenuItem, variantLabel?: string, unitPrice?: number) => void;
  onUpdateCartQty: (cartKey: string, delta: number) => void;
  onOpenOrderDrawer: () => void;
  onAddDishToBanquet: (item: MenuItem) => void;
  onInspectDish: (item: MenuItem) => void;
  onBackHome: () => void;
}

interface CuisineHeaderStyle {
  shortTitle: string;
  bgPhoto: string;
  headerBgHex: string;
}

const CUISINE_STYLES: Record<CuisineName, CuisineHeaderStyle> = {
  "Olive & Rosemary (European)": {
    shortTitle: "Olive & Rosemary",
    bgPhoto: "/media/cuisine-bg-european.jpg",
    headerBgHex: "#1F2D3D",
  },
  "Mehfil-E-Angaar (Tandoor)": {
    shortTitle: "Mehfil-E-Angaar",
    bgPhoto: "/media/cuisine-bg-tandoor.jpg",
    headerBgHex: "#3D2B1F",
  },
  "Noor-E-Zaiqa (Indian Heritage)": {
    shortTitle: "Noor-E-Zaiqa",
    bgPhoto: "/media/cuisine-bg-indian.jpg",
    headerBgHex: "#1B3022",
  },
  "Mandarin Court (Oriental)": {
    shortTitle: "Mandarin Court",
    bgPhoto: "/media/cuisine-bg-oriental.jpg",
    headerBgHex: "#13808E",
  },
  "Artisanal Cafe & Tripura Heritage": {
    shortTitle: "Cafe & Heritage",
    bgPhoto: "/media/cuisine-bg-heritage-cafe.jpg",
    headerBgHex: "#5C6E49",
  },
};

const DIETARY_FILTERS = ["All", "Veg", "Eggitarian", "Non-Veg", "Vegan"] as const;
const TASTE_MODES = [
  { id: "all", label: "All Tastes" },
  { id: "mild", label: "Mild / Family" },
  { id: "spicy", label: "Spicy" },
  { id: "budget", label: "Under ₹350" },
  { id: "favs", label: "Favorites" },
] as const;
type TasteMode = (typeof TASTE_MODES)[number]["id"];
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

const MANDARIN_SAUCES = [
  "Manchurian",
  "Chilli",
  "Hot Garlic",
  "Sweet N Sour",
  "Kung Pao",
  "Ginger Wine",
  "Chilli Oyster",
];

const MANDARIN_PROTEINS = [
  { label: "Chicken", price: 329 },
  { label: "Fish", price: 369 },
  { label: "Lamb", price: 399 },
  { label: "Prawn", price: 499 },
  { label: "Paneer (Veg)", price: 549 },
];

export const MenuPage: React.FC<MenuPageProps> = ({
  menuItems,
  siteContent,
  cartEntries,
  tableNumber,
  initialCuisine = "All",
  onChangeTableNumber,
  onAddToCart,
  onUpdateCartQty,
  onOpenOrderDrawer,
  onAddDishToBanquet,
  onInspectDish,
  onBackHome,
}) => {
  const [activeCuisine, setActiveCuisine] = useState<"All" | CuisineName>(initialCuisine);
  const [serviceBannerMode, setServiceBannerMode] = useState<"on_site" | "takeout" | "banquet">(
    "on_site"
  );
  const [dietary, setDietary] = useState<(typeof DIETARY_FILTERS)[number]>(() => {
    try {
      const saved = localStorage.getItem("n6_pref_dietary");
      if (saved && DIETARY_FILTERS.includes(saved as (typeof DIETARY_FILTERS)[number])) {
        return saved as (typeof DIETARY_FILTERS)[number];
      }
    } catch {
      // Ignore storage access errors
    }
    return "All";
  });
  const [tasteMode, setTasteMode] = useState<TasteMode>("all");
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("n6_pref_favorites");
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  });
  const [qrOpen, setQrOpen] = useState(false);
  const [companionOpen, setCompanionOpen] = useState(false);
  const [companionTab, setCompanionTab] = useState<CompanionTab>("wifi");
  const [activeWokSauce, setActiveWokSauce] = useState<string>(MANDARIN_SAUCES[0]);
  const [query, setQuery] = useState("");
  const [chosenVariant, setChosenVariant] = useState<Record<string, number>>({});
  const [activeSubAnchor, setActiveSubAnchor] = useState<string>("");

  useEffect(() => {
    try {
      localStorage.setItem("n6_pref_dietary", dietary);
    } catch {
      // Ignore storage access errors
    }
  }, [dietary]);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem("n6_pref_favorites", JSON.stringify(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const allDishes = useMemo(
    () => menuItems.filter((item) => item.availableRestaurant || item.availableBanquet),
    [menuItems]
  );

  const filteredDishes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDishes.filter((item) => {
      if (activeCuisine !== "All" && item.cuisine !== activeCuisine) return false;
      if (dietary !== "All") {
        const matchesMain = item.dietary === dietary;
        const matchesVariant = item.variants?.some((v) => v.dietary === dietary);
        if (!matchesMain && !matchesVariant) return false;
      }
      if (tasteMode === "mild" && (item.spicyLevel ?? 0) > 0) return false;
      if (tasteMode === "spicy" && (item.spicyLevel ?? 0) === 0) return false;
      if (tasteMode === "budget" && item.price > 350) return false;
      if (tasteMode === "favs" && !favoriteIds.includes(item.id)) return false;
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
  }, [allDishes, activeCuisine, dietary, tasteMode, favoriteIds, query]);

  const cuisineSections = useMemo(() => {
    const order = activeCuisine === "All" ? CUISINES_ORDER : [activeCuisine];
    return order
      .map((cuisine) => {
        const items = filteredDishes.filter((d) => d.cuisine === cuisine);
        if (items.length === 0) return null;
        const subCats = Array.from(new Set(items.map((d) => d.category)));
        return {
          cuisine,
          style: CUISINE_STYLES[cuisine],
          total: items.length,
          subGroups: subCats.map((subCategory) => ({
            subCategory,
            anchorId: `${cuisine.slice(0, 6).replace(/[^a-zA-Z]/g, "")}-${subCategory
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")}`,
            items: items.filter((d) => d.category === subCategory),
          })),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [filteredDishes, activeCuisine]);

  const asideLinks = useMemo(
    () =>
      cuisineSections.flatMap((sec) =>
        sec.subGroups.map((sg) => ({
          id: sg.anchorId,
          label: sg.subCategory,
          count: sg.items.length,
        }))
      ),
    [cuisineSections]
  );

  const headerTheme =
    activeCuisine === "All"
      ? {
          title: "The Menus",
          bgPhoto: "/media/cuisine-bg-indian.jpg",
          headerBgHex: "#1B3022",
        }
      : {
          title: CUISINE_STYLES[activeCuisine].shortTitle,
          bgPhoto: CUISINE_STYLES[activeCuisine].bgPhoto,
          headerBgHex: CUISINE_STYLES[activeCuisine].headerBgHex,
        };

  const wokDish = useMemo(
    () => menuItems.find((m) => m.id === "mc-wok-main-custom"),
    [menuItems]
  );

  const totalCartItems = Object.values(cartEntries).reduce((sum, e) => sum + e.qty, 0);
  const totalCartAmount = Object.values(cartEntries).reduce(
    (sum, e) => sum + e.unitPrice * e.qty,
    0
  );

  const scrollToSubCourse = (id: string) => {
    setActiveSubAnchor(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#F8F4EA] text-[#1B3022]">
      {/* Compact Service Mode Bar (Responsive 2-row Mobile Alignment) */}
      <div className="bg-[#1B3022] px-4 py-3 text-[#F8F4EA]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:justify-start sm:gap-4">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[36px] items-center gap-1 text-[#C5A059] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
            <div className="flex items-center gap-3.5">
              {[
                { id: "on_site" as const, label: "Dine-In" },
                { id: "takeout" as const, label: "Takeaway" },
                { id: "banquet" as const, label: "Banquet" },
              ].map((mode) => (
                <label
                  key={mode.id}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 ${
                    serviceBannerMode === mode.id ? "font-semibold text-[#C5A059]" : "opacity-80"
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceMode"
                    checked={serviceBannerMode === mode.id}
                    onChange={() => setServiceBannerMode(mode.id)}
                    className="accent-[#C5A059]"
                  />
                  {mode.label}
                </label>
              ))}
            </div>
          </div>

          {/* Mobile Clean 2-Row Action Bar + Desktop Inline Bar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <select
                value={tableNumber}
                onChange={(e) => onChangeTableNumber(e.target.value)}
                aria-label="Select Dine-In Table"
                className="min-h-[40px] w-full rounded-full border border-[#C5A059]/50 bg-[#122117] px-3 py-1.5 text-xs font-medium text-[#F8F4EA] focus:outline-none sm:w-auto"
              >
                {DINE_IN_TABLES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onOpenOrderDrawer}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#C5A059] px-3.5 py-1.5 text-xs font-bold text-[#1B3022] hover:bg-[#d8b772] sm:w-auto"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {totalCartItems > 0
                    ? `Tray (${totalCartItems} · ${formatINR(totalCartAmount)})`
                    : "WhatsApp Tray"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => {
                  setCompanionTab("waiter");
                  setCompanionOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#C5A059]/55 bg-[#122117]/80 px-2.5 py-1.5 text-xs font-semibold text-[#C5A059] transition-colors hover:bg-[#13808E] hover:text-white"
                aria-label="Call Waiter"
              >
                <BellRing className="h-3.5 w-3.5 shrink-0" />
                <span>Waiter</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCompanionTab("wifi");
                  setCompanionOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#C5A059]/55 bg-[#122117]/80 px-2.5 py-1.5 text-xs font-semibold text-[#F8F4EA] transition-colors hover:bg-[#13808E] hover:text-white"
                aria-label="Open Table Hub (Wi-Fi, Games, Rewards & Pay)"
              >
                <Wifi className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" />
                <span>Table Hub</span>
              </button>

              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#C5A059]/55 bg-[#122117]/80 px-2.5 py-1.5 text-xs font-semibold text-[#C5A059] transition-colors hover:bg-[#13808E] hover:text-white"
                aria-label="Open Direct Menu QR Code"
              >
                <QrCode className="h-3.5 w-3.5 shrink-0" />
                <span>QR</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Cuisine Tabs (Snap-Scroll on Mobile, Even Columns on Desktop) */}
      <div className="border-b border-[#1B3022]/20 bg-[#F8F4EA]">
        <div className="no-scrollbar mx-auto flex max-w-7xl snap-x flex-nowrap overflow-x-auto divide-x divide-[#1B3022]/12">
          <button
            type="button"
            onClick={() => setActiveCuisine("All")}
            className={`flex min-w-[128px] shrink-0 snap-start items-center justify-between gap-2 px-4 py-3.5 text-left text-sm transition-colors md:min-w-0 md:flex-1 ${
              activeCuisine === "All"
                ? "bg-[#13808E] text-[#F8F4EA]"
                : "bg-[#F8F4EA] text-[#1B3022] hover:bg-[#EFE8D8]"
            }`}
          >
            <span>All Menus</span>
            <span className="font-clean tabular-nums text-xs opacity-80">{allDishes.length}</span>
          </button>

          {CUISINES_ORDER.map((cuisine) => {
            const st = CUISINE_STYLES[cuisine];
            const count = allDishes.filter((d) => d.cuisine === cuisine).length;
            const isActive = activeCuisine === cuisine;
            return (
              <button
                key={cuisine}
                type="button"
                onClick={() => setActiveCuisine(cuisine)}
                className={`flex min-w-[162px] shrink-0 snap-start items-center justify-between gap-2 px-4 py-3.5 text-left text-sm transition-colors md:min-w-0 md:flex-1 ${
                  isActive
                    ? "bg-[#13808E] text-[#F8F4EA]"
                    : "bg-[#F8F4EA] text-[#1B3022] hover:bg-[#EFE8D8]"
                }`}
              >
                <span className="truncate">{st.shortTitle}</span>
                <span className="font-clean tabular-nums text-xs opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Scalloped Split Header (Compact on Mobile so Food Starts Right Away) */}
      <div
        className="relative overflow-hidden text-[#F8F4EA] transition-colors duration-500"
        style={{ backgroundColor: headerTheme.headerBgHex }}
      >
        <div className="mx-auto grid max-w-[1600px] lg:min-h-[240px] lg:grid-cols-12">
          <div className="relative z-20 flex items-center gap-3.5 px-5 py-6 sm:px-12 sm:py-9 lg:col-span-5">
            {activeCuisine !== "All" && (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-[#122117]/35 text-[#C5A059] sm:h-14 sm:w-14">
                <CuisineEmblemSVG cuisine={activeCuisine} className="h-7 w-7 sm:h-9 sm:w-9" />
              </div>
            )}
            <h1 className="font-royal text-3xl text-[#F8F4EA] sm:text-5xl lg:text-6xl">
              {headerTheme.title}
            </h1>
          </div>

          <div className="relative h-[136px] overflow-hidden sm:h-[190px] lg:col-span-7 lg:h-auto lg:min-h-full">
            <svg
              aria-hidden="true"
              viewBox="0 0 180 420"
              preserveAspectRatio="none"
              className="pointer-events-none absolute top-0 left-0 z-10 hidden h-full w-28 lg:block"
            >
              <path
                d="M0 0H145C105 90 175 150 115 225C60 295 160 355 95 420H0V0Z"
                fill={headerTheme.headerBgHex}
              />
              <path
                d="M145 0C105 90 175 150 115 225C60 295 160 355 95 420"
                fill="none"
                stroke="#C5A059"
                strokeOpacity="0.6"
                strokeWidth="2.2"
              />
            </svg>

            <img
              src={headerTheme.bgPhoto}
              alt={headerTheme.title}
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
      </div>

      {/* Main Split Aside + Minimalist Menu Ledger */}
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        <aside className="w-full shrink-0 border-b border-[#1B3022]/15 lg:sticky lg:top-20 lg:w-72 lg:self-start lg:border-r lg:border-b-0">
          {/* Botanical Search & Dietary Panel */}
          <div className="bg-[#1B3022] p-5 text-[#F8F4EA]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C5A059]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dish..."
                aria-label="Search menu"
                className="font-clean w-full rounded-xl border border-[#F8F4EA]/25 bg-[#122117] py-2 pr-3 pl-9 text-sm text-[#F8F4EA] placeholder:text-[#F8F4EA]/50 focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {DIETARY_FILTERS.map((df) => (
                <button
                  key={df}
                  type="button"
                  onClick={() => setDietary(df)}
                  className={`font-clean rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    dietary === df
                      ? "border-[#C5A059] bg-[#C5A059] text-[#1B3022]"
                      : "border-[#F8F4EA]/25 text-[#F8F4EA] hover:bg-white/10"
                  }`}
                >
                  {df}
                </button>
              ))}
            </div>

            {/* Personalized Taste & Mood Chips */}
            <div className="mt-3 border-t border-[#F8F4EA]/12 pt-3">
              <div className="font-clean mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-[#C5A059]">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Personalize For {tableNumber}
                </span>
                <span>{filteredDishes.length} shown</span>
              </div>
              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap">
                {TASTE_MODES.map((tm) => (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => setTasteMode(tm.id)}
                    className={`font-clean shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      tasteMode === tm.id
                        ? "border-[#13808E] bg-[#13808E] text-[#F8F4EA]"
                        : "border-[#F8F4EA]/20 bg-[#122117]/60 text-[#EFE8D8]/85 hover:border-[#C5A059]"
                    }`}
                  >
                    {tm.id === "favs" ? `${tm.label} (${favoriteIds.length})` : tm.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Mobile Quick Course Jump Strip */}
          {asideLinks.length > 0 && (
            <div className="no-scrollbar sticky top-16 z-30 flex flex-nowrap gap-1.5 overflow-x-auto border-b border-[#1B3022]/10 bg-[#EFE8D8]/95 px-3.5 py-2.5 backdrop-blur-md sm:top-20 lg:hidden">
              {asideLinks.map((lnk) => (
                <button
                  key={lnk.id}
                  type="button"
                  onClick={() => scrollToSubCourse(lnk.id)}
                  className={`font-clean shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeSubAnchor === lnk.id
                      ? "border-[#13808E] bg-[#13808E] text-[#F8F4EA]"
                      : "border-[#1B3022]/15 bg-[#F8F4EA] text-[#1B3022]"
                  }`}
                >
                  {lnk.label}
                </button>
              ))}
            </div>
          )}

          <div className="hidden max-h-[60vh] overflow-y-auto p-5 lg:block">
            <nav aria-label="Menu Courses" className="space-y-1.5">
              {asideLinks.map((lnk) => (
                <button
                  key={lnk.id}
                  type="button"
                  onClick={() => scrollToSubCourse(lnk.id)}
                  className={`c-menu-aside-link w-full py-1 text-left text-base text-[#1B3022] hover:text-[#13808E] ${
                    activeSubAnchor === lnk.id ? "is-active font-semibold text-[#13808E]" : ""
                  }`}
                >
                  <span className="truncate pr-2">{lnk.label}</span>
                  <span className="font-clean text-xs opacity-55">{lnk.count}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Minimalist Menu Charts — Clean Mobile Cards + Desktop Ledger */}
        <div className="n6-paper-texture min-w-0 flex-1 bg-[#F8F4EA] px-3.5 pt-6 pb-24 sm:px-10 sm:py-10 sm:pb-12">
          {cuisineSections.map((sec, secIdx) => (
            <div key={sec.cuisine} className="mb-16 last:mb-0">
              {/* Architectural Cuisine Chapter Banner */}
              <div
                className="mb-10 grid overflow-hidden rounded-3xl border border-[#C5A059]/35 shadow-md md:grid-cols-12"
                style={{ backgroundColor: sec.style.headerBgHex }}
              >
                <div className="relative flex items-center gap-4 p-6 text-[#F8F4EA] md:col-span-6">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-black/15 text-[#C5A059]">
                    <CuisineEmblemSVG cuisine={sec.cuisine} className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="font-editorial text-xs font-semibold uppercase tracking-[0.26em] text-[#C5A059]">
                      Chapter {["I", "II", "III", "IV", "V"][secIdx] || secIdx + 1} · {sec.total} Dishes
                    </div>
                    <h2 className="font-royal text-3xl sm:text-4xl">{sec.style.shortTitle}</h2>
                  </div>
                </div>
                <div className="relative min-h-[148px] md:col-span-6">
                  <img
                    src={sec.style.bgPhoto}
                    alt={sec.cuisine}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="space-y-12">
                {sec.subGroups.map((sub) => (
                  <section
                    key={sub.subCategory}
                    id={sub.anchorId}
                    className="scroll-mt-32 sm:scroll-mt-36 lg:scroll-mt-24"
                  >
                    <div className="mb-4">
                      <hr className="c-double-rule text-[#1B3022]/40" />
                      <div className="mt-3 flex items-baseline justify-between gap-4">
                        <h3 className="font-royal text-2xl text-[#1B3022] sm:text-3xl">
                          {sub.subCategory}
                        </h3>
                        <span className="font-clean text-xs font-semibold text-[#13808E]">
                          {sub.items.length}
                        </span>
                      </div>
                    </div>

                    <div>
                      {sub.items.map((dish) => {
                        const hasVariants = dish.variants && dish.variants.length > 0;
                        const vIdx = chosenVariant[dish.id] ?? 0;
                        const activeVariant = hasVariants
                          ? dish.variants![vIdx] || dish.variants![0]
                          : undefined;
                        const effectiveLabel = activeVariant?.label;
                        const effectivePrice =
                          serviceBannerMode === "banquet"
                            ? activeVariant?.banquetPrice ?? dish.banquetPricePerPlate
                            : activeVariant
                            ? activeVariant.price
                            : dish.price;
                        const effectiveDietary = activeVariant?.dietary || dish.dietary;
                        const cartKey = makeCartKey(dish.id, effectiveLabel);
                        const currentQty = cartEntries[cartKey]?.qty || 0;

                        const isFav = favoriteIds.includes(dish.id);
                        return (
                          <div
                            key={dish.id}
                            className="mb-2.5 flex flex-col gap-2.5 rounded-2xl border border-[#C5A059]/25 bg-white/80 p-3.5 shadow-2xs transition-colors hover:bg-[#EFE8D8]/65 sm:mb-0 sm:rounded-none sm:border-0 sm:border-t sm:border-[#1B3022]/12 sm:bg-transparent sm:px-3 sm:py-4 sm:shadow-none"
                          >
                            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                              {/* Full Dish Name ALWAYS Visible (No Truncation on Mobile Devices of Any Size) */}
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                <div className="pt-1">
                                  <DietaryPill dietary={effectiveDietary} />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onInspectDish(dish)}
                                  className="group min-w-0 flex-1 text-left"
                                >
                                  <span className="font-royal block whitespace-normal break-words text-[1.22rem] leading-snug text-[#1B3022] group-hover:text-[#13808E] group-hover:underline sm:text-xl">
                                    {dish.name}
                                  </span>
                                  <span className="font-clean mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                                    {dish.spicyLevel && dish.spicyLevel > 0 ? (
                                      <span className="rounded-full bg-[#8F5E00]/12 px-2 py-0.5 font-bold text-[#8F5E00]">
                                        {dish.spicyLevel === 2 ? "Fiery" : "Medium Spice"}
                                      </span>
                                    ) : null}
                                    {dish.dealLabel && (
                                      <span className="rounded-full bg-[#C5A059]/25 px-2 py-0.5 font-bold text-[#1B3022]">
                                        {dish.dealLabel}
                                      </span>
                                    )}
                                    {dish.allergens && dish.allergens[0] && dish.allergens[0] !== "Allergen-Friendly" && (
                                      <span className="rounded-full border border-[#1B3022]/15 px-2 py-0.5 font-medium text-[#1B3022]/75">
                                        Contains: {dish.allergens.slice(0, 2).join(", ")}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </div>

                              {/* Aligned Price + Favorite + Inspect + Add/Stepper */}
                              <div className="flex shrink-0 items-center justify-between gap-2 pl-0 sm:justify-end sm:gap-2.5">
                                <span className="font-clean tabular-nums text-base font-bold text-[#1B3022]">
                                  {formatINR(effectivePrice)}
                                </span>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(dish.id)}
                                    aria-label={isFav ? `Remove ${dish.name} from favorites` : `Save ${dish.name} to favorites`}
                                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                                      isFav
                                        ? "border-[#C5A059] bg-[#C5A059]/20 text-[#8F5E00]"
                                        : "border-[#1B3022]/15 bg-white/70 text-[#1B3022]/50 hover:text-[#1B3022]"
                                    }`}
                                  >
                                    <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => onInspectDish(dish)}
                                    aria-label={`View details for ${dish.name}`}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1B3022]/15 bg-white/70 text-[#1B3022]/70 hover:border-[#13808E] hover:text-[#13808E]"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>

                                  {serviceBannerMode === "banquet" || !dish.availableRestaurant ? (
                                    <button
                                      type="button"
                                      onClick={() => onAddDishToBanquet(dish)}
                                      className="font-clean inline-flex min-h-[38px] items-center rounded-full border border-[#13808E] px-3.5 py-1.5 text-xs font-semibold text-[#13808E] hover:bg-[#13808E] hover:text-white"
                                    >
                                      + Banquet
                                    </button>
                                  ) : currentQty === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAddToCart(dish, effectiveLabel, effectivePrice)
                                      }
                                      className="font-clean inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#1B3022] bg-[#1B3022] px-4 py-1.5 text-xs font-semibold text-[#F8F4EA] transition-colors hover:bg-[#13808E] hover:border-[#13808E]"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      Add
                                    </button>
                                  ) : (
                                    <div className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#13808E] px-3 py-1 text-[#F8F4EA]">
                                      <button
                                        type="button"
                                        onClick={() => onUpdateCartQty(cartKey, -1)}
                                        aria-label={`Remove one ${dish.name}`}
                                        className="p-0.5"
                                      >
                                        <Minus className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="font-clean tabular-nums min-w-[18px] text-center text-xs font-bold">
                                        {currentQty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onUpdateCartQty(cartKey, 1)}
                                        aria-label={`Add one ${dish.name}`}
                                        className="p-0.5"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {hasVariants && (
                              <div className="flex flex-wrap gap-1.5 pl-1">
                                {dish.variants!.map((v, idx) => (
                                  <button
                                    key={v.label}
                                    type="button"
                                    onClick={() =>
                                      setChosenVariant((prev) => ({ ...prev, [dish.id]: idx }))
                                    }
                                    className={`font-clean rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                                      vIdx === idx
                                        ? "border-[#13808E] bg-[#13808E] text-[#F8F4EA]"
                                        : "border-[#1B3022]/20 text-[#1B3022] hover:border-[#1B3022]"
                                    }`}
                                  >
                                    {v.label} ·{" "}
                                    {formatINR(
                                      serviceBannerMode === "banquet"
                                        ? v.banquetPrice ??
                                            Math.max(70, Math.round(v.price * 0.78))
                                        : v.price
                                    )}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Mandarin Court 7-Sauce Wok Matrix — Mobile Tap Selector + Desktop Matrix */}
                    {sec.cuisine === "Mandarin Court (Oriental)" &&
                      sub.subCategory === "Oriental Main Course" &&
                      wokDish && (
                        <div className="mt-6 rounded-2xl border border-[#13808E]/35 bg-[#EFE8D8] p-4 text-[#1B3022] sm:p-5">
                          <div className="font-clean mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#13808E]">
                            7-Sauce Wok Matrix
                          </div>

                          {/* Mobile Tap-Friendly Selector (< sm) */}
                          <div className="space-y-3 sm:hidden">
                            <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
                              {MANDARIN_SAUCES.map((sauce) => (
                                <button
                                  key={sauce}
                                  type="button"
                                  onClick={() => setActiveWokSauce(sauce)}
                                  className={`font-clean shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                    activeWokSauce === sauce
                                      ? "border-[#1B3022] bg-[#1B3022] text-[#C5A059]"
                                      : "border-[#13808E]/30 bg-white text-[#1B3022]"
                                  }`}
                                >
                                  {sauce}
                                </button>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {MANDARIN_PROTEINS.map((prot) => {
                                const label = `${prot.label} · ${activeWokSauce}`;
                                const cartKey = makeCartKey(wokDish.id, label);
                                const qty = cartEntries[cartKey]?.qty || 0;
                                return (
                                  <button
                                    key={prot.label}
                                    type="button"
                                    onClick={() => onAddToCart(wokDish, label, prot.price)}
                                    className={`font-clean flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
                                      qty > 0
                                        ? "border-[#13808E] bg-[#13808E] text-white"
                                        : "border-[#1B3022]/15 bg-white text-[#1B3022]"
                                    }`}
                                  >
                                    <span className="truncate pr-1">{prot.label}</span>
                                    <span className="tabular-nums shrink-0">
                                      {qty > 0 ? `${qty}× ` : ""}
                                      {formatINR(prot.price)}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Desktop Table (sm+) */}
                          <div className="hidden overflow-x-auto sm:block">
                            <table className="font-clean w-full min-w-[540px] border-collapse text-left text-xs">
                              <thead>
                                <tr className="border-b border-[#1B3022]/20 text-[11px] font-bold uppercase text-[#1B3022]">
                                  <th className="py-2 pr-3">Sauce</th>
                                  {MANDARIN_PROTEINS.map((p) => (
                                    <th key={p.label} className="px-2 py-2 text-center">
                                      {p.label}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {MANDARIN_SAUCES.map((sauce, sIdx) => (
                                  <tr
                                    key={sauce}
                                    className="border-b border-[#1B3022]/10 last:border-b-0"
                                  >
                                    <td className="py-2 pr-3 font-semibold text-[#1B3022]">
                                      {sIdx + 1}. {sauce}
                                    </td>
                                    {MANDARIN_PROTEINS.map((prot) => {
                                      const label = `${prot.label} · ${sauce}`;
                                      const cartKey = makeCartKey(wokDish.id, label);
                                      const qty = cartEntries[cartKey]?.qty || 0;
                                      return (
                                        <td key={prot.label} className="px-1.5 py-1.5 text-center">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onAddToCart(wokDish, label, prot.price)
                                            }
                                            className={`inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                              qty > 0
                                                ? "border-[#1B3022] bg-[#1B3022] text-[#F8F4EA]"
                                                : "border-[#13808E]/40 bg-[#F8F4EA] text-[#13808E] hover:bg-[#13808E] hover:text-white"
                                            }`}
                                          >
                                            {qty > 0 ? (
                                              <>
                                                <Check className="h-3 w-3" />
                                                {qty} × {formatINR(prot.price)}
                                              </>
                                            ) : (
                                              formatINR(prot.price)
                                            )}
                                          </button>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                  </section>
                ))}
              </div>
            </div>
          ))}

          {cuisineSections.length === 0 && (
            <div className="rounded-3xl border border-[#1B3022]/25 p-12 text-center">
              <p className="font-royal text-2xl">No dishes matched.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCuisine("All");
                  setDietary("All");
                  setTasteMode("all");
                  setQuery("");
                }}
                className="c-btn mt-4 rounded-full"
              >
                Show All Dishes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sticky Bottom Dining Action Dock (Waiter / Pay + Review Tray) */}
      <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-2 rounded-2xl border border-[#C5A059]/60 bg-[#1B3022]/95 p-2 text-[#F8F4EA] shadow-2xl backdrop-blur-md sm:hidden">
        <button
          type="button"
          onClick={() => {
            setCompanionTab("pay");
            setCompanionOpen(true);
          }}
          className="font-clean inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#C5A059]/45 bg-[#122117] px-3 text-xs font-bold text-[#C5A059]"
        >
          <span>Split &amp; Pay</span>
        </button>

        <button
          type="button"
          onClick={onOpenOrderDrawer}
          className="font-clean inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C5A059] px-4 text-xs font-bold text-[#1B3022]"
        >
          <MessageCircle className="h-4 w-4 text-[#1B3022]" />
          <span>
            {totalCartItems > 0
              ? `Order Tray (${totalCartItems}) · ${formatINR(totalCartAmount)}`
              : `Open Tray (${tableNumber})`}
          </span>
        </button>
      </div>

      <MenuQRModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        tables={DINE_IN_TABLES}
        initialTable={tableNumber}
      />

      <TableCompanionModal
        open={companionOpen}
        initialTab={companionTab}
        onClose={() => setCompanionOpen(false)}
        tableNumber={tableNumber}
        siteContent={siteContent}
      />
    </div>
  );
};
