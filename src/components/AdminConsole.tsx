import React, { useEffect, useMemo, useState } from "react";
import {
  Ban,
  CalendarClock,
  Check,
  ChefHat,
  DatabaseBackup,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  KeyRound,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  UtensilsCrossed,
} from "lucide-react";
import type {
  BanquetBooking,
  CuisineName,
  MenuItem,
  RestaurantOrder,
  SiteContent,
} from "../../shared/types";
import {
  type AdminOverviewPayload,
  checkAdminSession,
  deleteAdminMenuItem,
  fetchAdminOverview,
  formatINR,
  loginAdmin,
  logoutAdmin,
  resetAdminDatabase,
  runAdminBackup,
  saveAdminMenuItem,
  toggleAdminBlockedSlot,
  updateAdminBookingStatus,
  updateAdminOrderStatus,
  updateAdminSiteContent,
} from "../lib/api";
import { WaterGlassTiltPanel } from "./WaterGlassTiltPanel";
import { North6Logo } from "./North6Logo";
import { CUISINES_ORDER } from "../lib/menuHelpers";
import { StaffFloorAndKDS } from "./StaffFloorAndKDS";

interface AdminConsoleProps {
  onDataMutated: () => Promise<void>;
  onExit: () => void;
}

const MEDIA_LIBRARY = [
  { label: "Border Sourdough / Brioche", url: "/media/dish-sourdough-toast.png" },
  { label: "N6 Signature Latte", url: "/media/dish-n6-signature-latte.webp" },
  { label: "Heritage Saffron Tart / Cake", url: "/media/dish-heritage-saffron-tart.png" },
  { label: "Velvet Mocha Frappe", url: "/media/dish-cold-brew-frappe.png" },
  { label: "Artisanal Wood-Fired Pizza", url: "/media/dish-artisan-pizza.jpg" },
  { label: "Club Sandwich / Gourmet Plate", url: "/media/dish-club-sandwich.jpg" },
  { label: "Patisserie Overlay Plate", url: "/media/dish-patisserie-overlay.png" },
  { label: "Heritage Tripuri Legacy", url: "/media/about-legacy-bg.jpg" },
  { label: "Cafe Garden Terrace", url: "/media/cafe-garden-terrace.jpg" },
  { label: "Cafe Interior Topview", url: "/media/cafe-interior-topview.jpg" },
  { label: "Grand Majestic Banquet Hall", url: "/media/banquet-grand-majestic-hall.jpg" },
  { label: "Royal Wedding Feast", url: "/media/banquet-royal-wedding.webp" },
];

type AdminTab = "kds" | "floor" | "menu" | "banquets" | "orders" | "copy" | "backups";

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  onDataMutated,
  onExit,
}) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [authError, setAuthError] = useState("");
  const [db, setDb] = useState<AdminOverviewPayload | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("menu");
  const [toast, setToast] = useState<string>("");

  // Menu Editor filters & state
  const [cuisineFilter, setCuisineFilter] = useState<"All" | CuisineName>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [savingDish, setSavingDish] = useState(false);

  // Slot Blocker state
  const [blockHallId, setBlockHallId] = useState("hall-grand-majestic");
  const [blockDate, setBlockDate] = useState(() =>
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );
  const [blockSlotId, setBlockSlotId] = useState("slot-morning");
  const [blockReason, setBlockReason] = useState("Private Management Hold");

  // Site Copy & WhatsApp Webhook Editor state
  const [copyDraft, setCopyDraft] = useState<SiteContent | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await checkAdminSession();
        if (!active) return;
        if (s.authenticated) {
          const overview = await fetchAdminOverview();
          if (!active) return;
          setAuthenticated(true);
          setAdminUser(s.username || "Admin");
          setDb(overview);
          setCopyDraft(overview.siteContent);
        }
      } catch {
        // Keep unauthenticated sign-in gate
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSigningIn(true);
    try {
      const res = await loginAdmin({ username, password, _hp: honeypot });
      if (!res.ok) {
        setAuthError(res.error || "Invalid credentials.");
        return;
      }
      const overview = await fetchAdminOverview();
      setPassword("");
      setAuthenticated(true);
      setAdminUser(res.username || username);
      setDb(overview);
      setCopyDraft(overview.siteContent);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setAuthenticated(false);
    setDb(null);
    setPassword("");
  };

  const refreshAdmin = async () => {
    try {
      const overview = await fetchAdminOverview();
      setDb(overview);
      setCopyDraft(overview.siteContent);
      await onDataMutated();
    } catch {
      setAuthenticated(false);
      setAuthError("Your session expired. Please sign in again.");
    }
  };

  const filteredMenu = useMemo(() => {
    if (!db) return [];
    const q = searchQuery.trim().toLowerCase();
    return db.menuItems.filter((item) => {
      if (cuisineFilter !== "All" && item.cuisine !== cuisineFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db, cuisineFilter, searchQuery]);

  const startNewDish = () => {
    setEditingDish({
      id: `dish-${Date.now()}`,
      name: "",
      cuisine: "Olive & Rosemary (European)",
      category: "Starters",
      ingredients: "",
      description: "",
      price: 349,
      banquetPricePerPlate: 270,
      badge: "Chef's Special",
      dietary: "Veg",
      image: "/media/dish-sourdough-toast.png",
      availableRestaurant: true,
      availableBanquet: true,
      featured: false,
      sortOrder: (db?.menuItems.length || 90) + 1,
    });
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    setSavingDish(true);
    try {
      await saveAdminMenuItem(editingDish);
      await refreshAdmin();
      setEditingDish(null);
      showToast(`Saved "${editingDish.name}" to live menu!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save dish.");
    } finally {
      setSavingDish(false);
    }
  };

  const handleRewritePolish = () => {
    if (!editingDish) return;
    const ing = editingDish.ingredients || "fresh seasonal herbs & house spices";
    setEditingDish({
      ...editingDish,
      description: `Handcrafted in the NORTH 6 kitchen using ${ing.toLowerCase()}, balanced for refined Akhaura Border hospitality and plated fresh for dine-in tables and grand banquets.`,
    });
  };

  const handleDeleteDish = async (dish: MenuItem) => {
    if (!window.confirm(`Remove "${dish.name}" from the menu?`)) return;
    await deleteAdminMenuItem(dish.id);
    await refreshAdmin();
    showToast(`Deleted "${dish.name}".`);
  };

  const handleBookingStatus = async (id: string, status: BanquetBooking["status"]) => {
    await updateAdminBookingStatus(id, status);
    await refreshAdmin();
    showToast(`Updated banquet booking status to ${status}.`);
  };

  const handleOrderStatus = async (id: string, status: RestaurantOrder["status"]) => {
    await updateAdminOrderStatus(id, status);
    await refreshAdmin();
    showToast(`Updated kitchen order status to ${status}.`);
  };

  const handleToggleSlotBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    await toggleAdminBlockedSlot({
      hallId: blockHallId,
      date: blockDate,
      slotId: blockSlotId,
      reason: blockReason,
    });
    await refreshAdmin();
    showToast("Updated venue slot lock status.");
  };

  const handleSaveSiteCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!copyDraft) return;
    try {
      await updateAdminSiteContent(copyDraft);
      await refreshAdmin();
      showToast("Website copy, social URLs & WhatsApp settings saved live!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update configuration.");
    }
  };

  const handleRunBackup = async () => {
    const res = await runAdminBackup();
    setDb((prev) => (prev ? { ...prev, backups: res.backups } : prev));
    showToast(`Created SHA-256 verified backup: ${res.backup.filename}`);
  };

  const handleResetSeed = async () => {
    if (!window.confirm("Restore default NORTH 6 multi-cuisine menu, bookings, and content?"))
      return;
    const reset = await resetAdminDatabase();
    setDb(reset);
    setCopyDraft(reset.siteContent);
    await onDataMutated();
    showToast("Created snapshot & restored full default NORTH 6 dataset.");
  };

  const guestWhatsAppLink = (ord: RestaurantOrder) => {
    const digits = ord.customerPhone.replace(/\D/g, "");
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hello ${ord.customerName}! Your NORTH 6 order *${ord.orderCode}*${
      ord.tableNumber ? ` (${ord.tableNumber})` : ""
    } is currently *${ord.status}*. Total: ₹${ord.totalAmount}. Thank you for dining with us!`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  if (checkingSession) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#1B3022] text-[#F8F4EA]">
        <div className="flex flex-col items-center gap-3">
          <North6Logo variant="gold" size="lg" showWordmark={false} />
          <span className="font-clean text-xs uppercase tracking-[0.22em] text-[#C5A059]">
            Verifying Secure Session...
          </span>
        </div>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="min-h-screen bg-[#112016] pt-24 pb-20 text-[#F9F7F2] sm:pt-32">
        <div className="mx-auto max-w-md px-4">
          <WaterGlassTiltPanel
            variant="dark"
            maxTilt={6}
            rippleIntensity="medium"
            innerClassName="p-6 sm:p-8"
          >
            <div className="flex flex-col items-center text-center">
              <North6Logo variant="gold" size="lg" showWordmark={false} />
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#C5A059]">
                <ShieldCheck className="h-4 w-4" />
                NORTH 6 Management Console
              </span>
              <h1 className="mt-2 font-royal text-3xl font-semibold text-white">
                Protected Sign In
              </h1>
              <p className="mt-2 text-xs text-[#E9E5DF]/75 sm:text-sm">
                Authorized personnel only. Protected by hashed credentials, HttpOnly sessions &amp; brute-force lockout.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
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

              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#C5A059]"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C5A059]" />
                  <input
                    id="admin-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={64}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Admin username"
                    className="min-h-[44px] w-full rounded-xl border border-white/20 bg-white/10 py-3 pr-4 pl-10 text-sm text-white placeholder:text-white/40 focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#C5A059]"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C5A059]" />
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="min-h-[44px] w-full rounded-xl border border-white/20 bg-white/10 py-3 pr-4 pl-10 text-sm text-white placeholder:text-white/40 focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-[#C5A059]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="min-h-[46px] w-full rounded-xl bg-[#C5A059] py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#112016] shadow-lg transition-colors hover:bg-[#d7b570] disabled:opacity-60"
              >
                {signingIn ? "Authenticating..." : "Sign In Securely"}
              </button>
            </form>
          </WaterGlassTiltPanel>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#F9F7F2] pt-20 pb-20 text-[#1B3022] sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-3xl bg-[#1B3022] p-6 text-[#F9F7F2] shadow-xl sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#C5A059]">
              <ShieldCheck className="h-4 w-4" />
              Signed in as {adminUser} · Secure Session
            </span>
            <h1 className="mt-1 font-serif-display text-3xl font-semibold text-white">
              NORTH 6 Admin Console
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetSeed}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default Data
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5A059]/45 bg-[#122117] px-3.5 py-2 text-xs font-semibold text-[#C5A059] hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl bg-[#C5A059] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#112016]"
            >
              Return to Live Site
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className="mb-6 flex items-center gap-2 rounded-2xl border border-[#13808E]/30 bg-[#13808E]/12 px-4 py-3 text-sm font-semibold text-[#13808E]"
          >
            <Check className="h-4 w-4" />
            {toast}
          </div>
        )}

        {db && (
          <div className="mb-8 grid gap-4 sm:grid-cols-4">
            <WaterGlassTiltPanel variant="light" maxTilt={5} innerClassName="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8F5E00]">
                Total Menu Dishes
              </div>
              <div className="mt-1 font-serif-display text-3xl font-bold text-[#1B3022]">
                {db.menuItems.length}
              </div>
            </WaterGlassTiltPanel>
            <WaterGlassTiltPanel variant="light" maxTilt={5} innerClassName="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8F5E00]">
                Banquet Bookings
              </div>
              <div className="mt-1 font-serif-display text-3xl font-bold text-[#1B3022]">
                {db.banquetBookings.length}
              </div>
            </WaterGlassTiltPanel>
            <WaterGlassTiltPanel variant="light" maxTilt={5} innerClassName="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8F5E00]">
                Dine-In / KOT Orders
              </div>
              <div className="mt-1 font-serif-display text-3xl font-bold text-[#1B3022]">
                {db.restaurantOrders.length}
              </div>
            </WaterGlassTiltPanel>
            <WaterGlassTiltPanel variant="light" maxTilt={5} innerClassName="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8F5E00]">
                Banquet Revenue
              </div>
              <div className="mt-1 font-serif-display text-3xl font-bold text-[#13808E]">
                {formatINR(
                  db.banquetBookings
                    .filter((b) => b.status !== "Cancelled")
                    .reduce((s, b) => s + b.grandTotal, 0)
                )}
              </div>
            </WaterGlassTiltPanel>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: "kds" as const, label: "Kitchen Display (KDS)", icon: ChefHat },
            { id: "floor" as const, label: "Live Floor Map", icon: LayoutGrid },
            { id: "menu" as const, label: "Menu Editor & Rewrite", icon: UtensilsCrossed },
            { id: "banquets" as const, label: "Banquet Bookings & Slots", icon: CalendarClock },
            { id: "orders" as const, label: "Dine-In WhatsApp & KOT", icon: ShoppingBag },
            { id: "copy" as const, label: "Copy, Socials & Wi-Fi", icon: FileText },
            { id: "backups" as const, label: "Daily Backups", icon: DatabaseBackup },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all ${
                  activeTab === tab.id
                    ? "bg-[#1B3022] text-[#C5A059] shadow-lg"
                    : "bg-white text-[#1B3022] shadow-xs hover:bg-[#E9E5DF]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: MENU STUDIO */}
        {activeTab === "menu" && db && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif-display text-2xl font-semibold">
                  Menu Studio — Filter, Edit &amp; Rewrite Across Cuisines
                </h2>
                <p className="text-sm text-[#1B3022]/70">
                  Changes sync immediately to the Cuisine Menu, WhatsApp Dine-In Tray, and Banquet Menu Builder.
                </p>
              </div>
              <button
                type="button"
                onClick={startNewDish}
                className="inline-flex items-center gap-2 rounded-xl bg-[#13808E] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-[#106c78]"
              >
                <Plus className="h-4 w-4" />
                Add New Dish
              </button>
            </div>

            {/* Filter by Cuisine + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B3022]/10 bg-white p-4">
              <div className="flex flex-wrap gap-1.5">
                {(["All", ...CUISINES_ORDER] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCuisineFilter(c)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      cuisineFilter === c
                        ? "bg-[#1B3022] text-[#C5A059]"
                        : "bg-[#F9F7F2] text-[#1B3022] hover:bg-[#E9E5DF]"
                    }`}
                  >
                    {c === "All" ? `All (${db.menuItems.length})` : c.split(" (")[0]}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[220px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1B3022]/50" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dish name..."
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] py-2 pr-3 pl-9 text-sm"
                />
              </div>
            </div>

            {editingDish && (
              <form
                onSubmit={handleSaveDish}
                className="water-glass-light rounded-3xl border-2 border-[#C5A059] p-6 shadow-xl"
              >
                <div className="mb-4 flex items-center justify-between border-b border-[#1B3022]/10 pb-3">
                  <h3 className="font-serif-display text-2xl font-semibold text-[#1B3022]">
                    {db.menuItems.some((m) => m.id === editingDish.id)
                      ? `Edit & Rewrite: ${editingDish.name}`
                      : "Create New Dish"}
                  </h3>
                  <button
                    type="button"
                    onClick={handleRewritePolish}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A059]/20 px-3 py-1.5 text-xs font-bold text-[#8F5E00] hover:bg-[#C5A059]/35"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Auto-Rewrite Culinary Copy
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Dish Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingDish.name}
                      onChange={(e) =>
                        setEditingDish({ ...editingDish, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Cuisine Chapter
                    </label>
                    <select
                      value={editingDish.cuisine}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          cuisine: e.target.value as CuisineName,
                        })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    >
                      {CUISINES_ORDER.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Sub-Course (e.g. Starters, Pasta, Biryani)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingDish.category}
                      onChange={(e) =>
                        setEditingDish({ ...editingDish, category: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Dietary Tag
                    </label>
                    <select
                      value={editingDish.dietary}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          dietary: e.target.value as MenuItem["dietary"],
                        })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    >
                      {(["Veg", "Eggitarian", "Non-Veg", "Vegan"] as const).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Dine-In Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingDish.price}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          price: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Banquet Price / Plate (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingDish.banquetPricePerPlate}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          banquetPricePerPlate: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Ingredients / Flavor Notes
                    </label>
                    <input
                      type="text"
                      value={editingDish.ingredients}
                      onChange={(e) =>
                        setEditingDish({ ...editingDish, ingredients: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Highlight Badge
                    </label>
                    <input
                      type="text"
                      value={editingDish.badge || ""}
                      onChange={(e) =>
                        setEditingDish({ ...editingDish, badge: e.target.value })
                      }
                      placeholder="Chef's Special, Seasonal..."
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase">
                      Media Photo
                    </label>
                    <select
                      value={editingDish.image}
                      onChange={(e) =>
                        setEditingDish({ ...editingDish, image: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                    >
                      {MEDIA_LIBRARY.map((m) => (
                        <option key={m.url} value={m.url}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="mb-1 block text-xs font-semibold uppercase">
                    Full Dish Description (Rewrite Here)
                  </label>
                  <textarea
                    rows={3}
                    value={editingDish.description}
                    onChange={(e) =>
                      setEditingDish({ ...editingDish, description: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-6 text-sm">
                  <label className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={editingDish.availableRestaurant}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          availableRestaurant: e.target.checked,
                        })
                      }
                      className="accent-[#1B3022]"
                    />
                    Show in Restaurant &amp; Dine-In Menu
                  </label>
                  <label className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={editingDish.availableBanquet}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          availableBanquet: e.target.checked,
                        })
                      }
                      className="accent-[#1B3022]"
                    />
                    Available in Banquet Menu Builder
                  </label>
                  <label className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={editingDish.featured}
                      onChange={(e) =>
                        setEditingDish({
                          ...editingDish,
                          featured: e.target.checked,
                        })
                      }
                      className="accent-[#C5A059]"
                    />
                    Pin as Chef&apos;s Highlight
                  </label>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingDish(null)}
                    className="rounded-xl border border-[#1B3022]/20 px-5 py-2.5 text-xs font-bold uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingDish}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B3022] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#C5A059]"
                  >
                    <Save className="h-4 w-4" />
                    {savingDish ? "Saving..." : "Save Dish Changes"}
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredMenu.map((dish) => (
                <div
                  key={dish.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#1B3022]/12 bg-white p-4 shadow-xs"
                >
                  <div className="flex gap-3">
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[10px] font-bold uppercase tracking-wider text-[#8F5E00]">
                        {dish.cuisine.split(" (")[0]} · {dish.category}
                      </div>
                      <div className="truncate font-serif-display text-lg font-semibold">
                        {dish.name}
                      </div>
                      <div className="text-xs font-semibold text-[#13808E]">
                        Dine-In {formatINR(dish.price)} · Banquet{" "}
                        {formatINR(dish.banquetPricePerPlate)}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs text-[#1B3022]/75">
                    {dish.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#1B3022]/10 pt-3">
                    <div className="flex gap-1.5 text-[10px] font-semibold">
                      {dish.availableRestaurant && (
                        <span className="rounded bg-[#1B3022]/10 px-2 py-0.5">
                          Dine-In
                        </span>
                      )}
                      {dish.availableBanquet && (
                        <span className="rounded bg-[#C5A059]/25 px-2 py-0.5 text-[#8F5E00]">
                          Banquet
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingDish({ ...dish })}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1B3022] px-3 py-1.5 text-xs font-semibold text-[#C5A059]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Rewrite
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDish(dish)}
                        className="rounded-lg border border-[#8F5E00]/30 p-1.5 text-[#8F5E00] hover:bg-[#8F5E00]/10"
                        aria-label={`Delete ${dish.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: BANQUET BOOKINGS & SLOT BLOCKER */}
        {activeTab === "banquets" && db && (
          <div className="space-y-8">
            <form
              onSubmit={handleToggleSlotBlock}
              className="water-glass-light rounded-3xl p-6"
            >
              <h2 className="flex items-center gap-2 font-serif-display text-2xl font-semibold">
                <Ban className="h-5 w-5 text-[#8F5E00]" />
                Slot Availability Override (Block / Open Venue Slots)
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-5">
                <select
                  value={blockHallId}
                  onChange={(e) => setBlockHallId(e.target.value)}
                  className="rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                >
                  {db.banquetHalls.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={blockDate}
                  onChange={(e) => setBlockDate(e.target.value)}
                  className="rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={blockSlotId}
                  onChange={(e) => setBlockSlotId(e.target.value)}
                  className="rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                >
                  {db.banquetSlots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({s.window})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Block reason..."
                  className="rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B3022] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#C5A059]"
                >
                  Toggle Block / Open
                </button>
              </div>
            </form>

            <div className="space-y-4">
              {db.banquetBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-3xl border border-[#1B3022]/12 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-[#13808E]">
                        {bk.referenceCode} · {bk.eventType}
                      </div>
                      <h3 className="mt-1 font-serif-display text-2xl font-semibold">
                        {bk.hallName} — {bk.customerName}
                      </h3>
                      <div className="mt-1 text-sm text-[#1B3022]/75">
                        <strong>Date &amp; Slot:</strong> {bk.date} · {bk.slotLabel} (
                        {bk.slotWindow}) · <strong>{bk.guestCount} Guests</strong> ·{" "}
                        {bk.customerPhone}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-serif-display text-2xl font-bold text-[#1B3022]">
                        {formatINR(bk.grandTotal)}
                      </span>
                      <select
                        value={bk.status}
                        onChange={(e) =>
                          handleBookingStatus(
                            bk.id,
                            e.target.value as BanquetBooking["status"]
                          )
                        }
                        className="rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] px-3 py-2 text-xs font-bold"
                      >
                        {(
                          ["Confirmed", "Pending Review", "Completed", "Cancelled"] as const
                        ).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {bk.orderedMenu.length > 0 && (
                    <div className="mt-4 rounded-2xl bg-[#F9F7F2] p-4">
                      <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8F5E00]">
                        Ordered Banquet Menu ({bk.orderedMenu.length} dishes)
                      </div>
                      <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                        {bk.orderedMenu.map((item) => (
                          <div
                            key={item.menuItemId}
                            className="flex justify-between rounded-xl bg-white px-3 py-2"
                          >
                            <span>
                              {item.name} × {item.quantity}
                            </span>
                            <span className="font-bold">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: DINE-IN WHATSAPP & KITCHEN ORDERS */}
        {activeTab === "orders" && db && (
          <div className="space-y-4">
            {db.restaurantOrders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-3xl border border-[#1B3022]/12 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest text-[#8F5E00]">
                      {ord.orderCode} · {ord.serviceType}
                      {ord.tableNumber ? ` · ${ord.tableNumber}` : ""}
                    </div>
                    <h3 className="mt-1 font-serif-display text-xl font-semibold">
                      {ord.customerName} ({ord.customerPhone})
                    </h3>
                    <div className="text-sm text-[#1B3022]/75">
                      {ord.date} · {ord.slotWindow}
                      {ord.tableGuests ? ` · ${ord.tableGuests} Guests` : ""}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-serif-display text-2xl font-bold">
                      {formatINR(ord.totalAmount)}
                    </span>
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        handleOrderStatus(
                          ord.id,
                          e.target.value as RestaurantOrder["status"]
                        )
                      }
                      className="rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] px-3 py-2 text-xs font-bold"
                    >
                      {(
                        ["Confirmed", "Preparing", "Ready", "Completed", "Cancelled"] as const
                      ).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <a
                      href={guestWhatsAppLink(ord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2 text-xs font-bold text-[#0b2917] hover:bg-[#20bd5a]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Notify Guest WA
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ord.items.map((item, idx) => (
                    <span
                      key={`${item.menuItemId}-${idx}`}
                      className="rounded-xl bg-[#F9F7F2] px-3 py-1.5 text-xs font-medium"
                    >
                      {item.name}
                      {item.variantLabel ? ` [${item.variantLabel}]` : ""} ×{" "}
                      {item.quantity} ({formatINR(item.unitPrice * item.quantity)})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: BRAND COPY & WHATSAPP AUTOMATION CONFIG */}
        {activeTab === "copy" && copyDraft && (
          <form
            onSubmit={handleSaveSiteCopy}
            className="water-glass-light space-y-5 rounded-3xl p-6 sm:p-8"
          >
            <h2 className="font-serif-display text-2xl font-semibold">
              Rewrite Brand Headlines, Venue Info &amp; WhatsApp Automation
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={copyDraft.heroTitle}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, heroTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Daily Hours
                </label>
                <input
                  type="text"
                  value={copyDraft.dailyHours}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, dailyHours: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  WhatsApp Kitchen Number (E.164 digits, e.g. 918777845949)
                </label>
                <input
                  type="text"
                  value={copyDraft.whatsappNumber}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, whatsappNumber: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Optional WhatsApp Automation Webhook URL (POST JSON KOT)
                </label>
                <input
                  type="url"
                  value={copyDraft.whatsappWebhookUrl || ""}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, whatsappWebhookUrl: e.target.value })
                  }
                  placeholder="https://hook.your-automation.com/whatsapp-kot"
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Address
                </label>
                <input
                  type="text"
                  value={copyDraft.address}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Hero Subtitle
                </label>
                <textarea
                  rows={2}
                  value={copyDraft.heroSubtitle}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, heroSubtitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              {(["instagram", "facebook", "youtube", "twitter", "yelp"] as const).map((plat) => (
                <div key={plat}>
                  <label className="mb-1 block text-xs font-semibold uppercase">
                    {plat === "twitter" ? "Twitter / X" : plat} URL
                  </label>
                  <input
                    type="url"
                    value={copyDraft.socialLinks?.[plat] || ""}
                    onChange={(e) =>
                      setCopyDraft({
                        ...copyDraft,
                        socialLinks: {
                          ...(copyDraft.socialLinks || {}),
                          [plat]: e.target.value,
                        },
                      })
                    }
                    placeholder={`https://www.${plat === "twitter" ? "x" : plat}.com/...`}
                    className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>
              ))}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Guest Wi-Fi Network (SSID)
                </label>
                <input
                  type="text"
                  value={copyDraft.wifiSsid || ""}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, wifiSsid: e.target.value })
                  }
                  placeholder="NORTH6_GUEST_5G"
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Guest Wi-Fi Password
                </label>
                <input
                  type="text"
                  value={copyDraft.wifiPassword || ""}
                  onChange={(e) =>
                    setCopyDraft({ ...copyDraft, wifiPassword: e.target.value })
                  }
                  placeholder="N6BorderEstate"
                  className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B3022] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#C5A059]"
            >
              <Save className="h-4 w-4" />
              Save Brand Copy &amp; WhatsApp Settings
            </button>
          </form>
        )}

        {(activeTab === "kds" || activeTab === "floor") && (
          <StaffFloorAndKDS mode={activeTab} onStatusChanged={refreshAdmin} />
        )}

        {/* TAB 5: DAILY BACKUPS & SNAPSHOT INTEGRITY */}
        {activeTab === "backups" && db && (
          <div className="water-glass-light space-y-6 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif-display text-2xl font-semibold text-[#1B3022]">
                  Automated Daily Database Backups
                </h2>
                <p className="text-sm text-[#1B3022]/75">
                  Daily SHA-256 verified JSON snapshots retained automatically (14-day rolling schedule + daily Vercel Cron).
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleRunBackup}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#13808E] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#106c78]"
                >
                  <DatabaseBackup className="h-4 w-4" />
                  Run Backup Now
                </button>
                <a
                  href="/api/admin/backups/download"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1B3022] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#1B3022] hover:bg-[#1B3022] hover:text-[#F8F4EA]"
                >
                  <Download className="h-4 w-4" />
                  Download Snapshot
                </a>
              </div>
            </div>

            <div className="space-y-2.5">
              {(!db.backups || db.backups.length === 0) ? (
                <div className="rounded-2xl border border-dashed border-[#1B3022]/25 bg-white p-6 text-center text-sm text-[#1B3022]/70">
                  No snapshots written in this runtime container yet. Click &ldquo;Run Backup Now&rdquo; to create an instant verified snapshot.
                </div>
              ) : (
                db.backups.map((b) => (
                  <div
                    key={b.filename}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B3022]/12 bg-white px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#1B3022]">{b.filename}</div>
                      <div className="font-mono text-[11px] text-[#13808E]">
                        SHA-256: {b.checksumSha256.slice(0, 24)}...
                      </div>
                    </div>
                    <div className="text-right text-[#1B3022]/75">
                      <div>{new Date(b.createdAt).toLocaleString()}</div>
                      <div className="font-semibold">{Math.round(b.sizeBytes / 1024)} KB</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
