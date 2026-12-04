import React, { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { CuisineName, MenuItem } from "../shared/types";
import { fetchBootstrap, formatINR, type BootstrapPayload } from "./lib/api";
import { WaterGlassFilterDefs } from "./components/WaterGlassTiltPanel";
import { Navbar, type ActiveView } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import { makeCartKey, type CartSelection } from "./lib/menuHelpers";
import { MenuPage } from "./components/MenuPage";
import { LegacyAndBanquetShowcase } from "./components/LegacyAndBanquetShowcase";
import { BanquetBookingEngine } from "./components/BanquetBookingEngine";
import { OrderDrawerModal } from "./components/OrderDrawerModal";
import { DishDetailModal } from "./components/DishDetailModal";
import { AdminConsole } from "./components/AdminConsole";
import { ContactAndFooter } from "./components/ContactAndFooter";
import { North6Logo } from "./components/North6Logo";

export function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    if (typeof window !== "undefined") {
      const v = new URLSearchParams(window.location.search).get("view");
      if (v === "menu") return "menu";
    }
    return "home";
  });
  const [menuInitialCuisine, setMenuInitialCuisine] = useState<"All" | CuisineName>("All");
  const [cartEntries, setCartEntries] = useState<Record<string, CartSelection>>({});
  const [tableNumber, setTableNumber] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const t = params.get("table");
      if (t) return t;
      try {
        const saved = localStorage.getItem("n6_pref_table");
        if (saved) return saved;
      } catch {
        // Ignore storage restrictions
      }
    }
    return "Table 04";
  });
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [inspectedDish, setInspectedDish] = useState<MenuItem | null>(null);

  const [preselectedHallId, setPreselectedHallId] = useState<string | undefined>();
  const [preselectedPackageId, setPreselectedPackageId] = useState<string | undefined>();
  const [preselectedDishId, setPreselectedDishId] = useState<string | undefined>();

  const loadBootstrap = useCallback(async () => {
    const payload = await fetchBootstrap();
    setData(payload);
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const jumpToSection = (id: string) => {
    const scrollTarget = () => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    if (activeView !== "home") {
      setActiveView("home");
      setTimeout(scrollTarget, 80);
    } else {
      scrollTarget();
    }
  };

  const openFullMenuPage = (cuisine: "All" | CuisineName = "All") => {
    setMenuInitialCuisine(cuisine);
    setActiveView("menu");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddToCart = (
    item: MenuItem,
    variantLabel?: string,
    unitPrice?: number
  ) => {
    const key = makeCartKey(item.id, variantLabel);
    const price = unitPrice ?? item.price;
    setCartEntries((prev) => ({
      ...prev,
      [key]: {
        item,
        variantLabel,
        unitPrice: price,
        qty: (prev[key]?.qty || 0) + 1,
      },
    }));
  };

  const handleUpdateCartQty = (cartKey: string, delta: number) => {
    setCartEntries((prev) => {
      const existing = prev[cartKey];
      if (!existing) return prev;
      const nextQty = Math.max(0, existing.qty + delta);
      const copy = { ...prev };
      if (nextQty === 0) delete copy[cartKey];
      else copy[cartKey] = { ...existing, qty: nextQty };
      return copy;
    });
  };

  const handleAddDishToBanquet = (item: MenuItem) => {
    setPreselectedDishId(item.id);
    jumpToSection("book-banquet");
  };

  const cartCount = Object.values(cartEntries).reduce((sum, e) => sum + e.qty, 0);
  const cartTotal = Object.values(cartEntries).reduce(
    (sum, e) => sum + e.unitPrice * e.qty,
    0
  );

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#1B3022] text-[#F8F4EA]">
        <North6Logo variant="cream" size="xl" showWordmark />
        <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#C5A059]">
          Preparing Culinary Experience...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F4EA] text-[#1B3022]">
      <WaterGlassFilterDefs />

      <Navbar
        activeView={activeView}
        onChangeView={(v) => {
          if (v === "menu") setMenuInitialCuisine("All");
          setActiveView(v);
        }}
        cartCount={cartCount}
        onOpenOrderDrawer={() => setOrderDrawerOpen(true)}
        onJumpToSection={jumpToSection}
      />

      {activeView === "admin" ? (
        <main>
          <AdminConsole
            onDataMutated={loadBootstrap}
            onExit={() => setActiveView("home")}
          />
        </main>
      ) : activeView === "menu" ? (
        <main>
          <MenuPage
            key={menuInitialCuisine}
            menuItems={data.menuItems}
            siteContent={data.siteContent}
            cartEntries={cartEntries}
            tableNumber={tableNumber}
            initialCuisine={menuInitialCuisine}
            onChangeTableNumber={(tbl) => {
              setTableNumber(tbl);
              try {
                localStorage.setItem("n6_pref_table", tbl);
              } catch {
                // Ignore storage errors
              }
            }}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onOpenOrderDrawer={() => setOrderDrawerOpen(true)}
            onAddDishToBanquet={handleAddDishToBanquet}
            onInspectDish={(dish) => setInspectedDish(dish)}
            onBackHome={() => {
              setActiveView("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
          <ContactAndFooter
            siteContent={data.siteContent}
            onJumpToSection={jumpToSection}
            onOpenMenu={() => openFullMenuPage("All")}
            onOpenAdmin={() => setActiveView("admin")}
          />
        </main>
      ) : (
        <main>
          <HeroSection
            content={data.siteContent}
            onExploreMenu={() => openFullMenuPage("All")}
            onHostEvent={() => jumpToSection("book-banquet")}
            onOpenDineInWhatsApp={() => setOrderDrawerOpen(true)}
          />

          <LegacyAndBanquetShowcase
            siteContent={data.siteContent}
            halls={data.banquetHalls}
            packages={data.banquetPackages}
            onSelectHallForBooking={(hallId) => {
              setPreselectedHallId(hallId);
              jumpToSection("book-banquet");
            }}
            onSelectPackageForBooking={(pkgId) => {
              setPreselectedPackageId(pkgId);
              jumpToSection("book-banquet");
            }}
          />

          <BanquetBookingEngine
            halls={data.banquetHalls}
            packages={data.banquetPackages}
            menuItems={data.menuItems}
            preselectedHallId={preselectedHallId}
            preselectedPackageId={preselectedPackageId}
            preselectedDishId={preselectedDishId}
          />

          <ContactAndFooter
            siteContent={data.siteContent}
            onJumpToSection={jumpToSection}
            onOpenMenu={() => openFullMenuPage("All")}
            onOpenAdmin={() => setActiveView("admin")}
          />
        </main>
      )}

      {activeView !== "admin" && cartCount > 0 && !orderDrawerOpen && (
        <button
          type="button"
          onClick={() => setOrderDrawerOpen(true)}
          className={`${
            activeView === "menu" ? "hidden sm:inline-flex" : "inline-flex"
          } fixed right-5 bottom-5 z-40 items-center gap-3 rounded-full border border-[#C5A059] bg-[#1B3022] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#F8F4EA] shadow-2xl transition-transform hover:scale-105`}
        >
          <MessageCircle className="h-5 w-5 text-[#25D366]" />
          <span>
            {tableNumber} · {cartCount} items · {formatINR(cartTotal)}
          </span>
        </button>
      )}

      <DishDetailModal
        dish={inspectedDish}
        onClose={() => setInspectedDish(null)}
        onAddToTableOrder={handleAddToCart}
        onAddToBanquet={handleAddDishToBanquet}
      />

      <OrderDrawerModal
        open={orderDrawerOpen}
        onClose={() => setOrderDrawerOpen(false)}
        diningSlots={data.diningSlots}
        cartEntries={cartEntries}
        tableNumber={tableNumber}
        onChangeTableNumber={setTableNumber}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={() => setCartEntries({})}
      />
    </div>
  );
}

export default App;
