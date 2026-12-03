import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  Search,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import type {
  BanquetBooking,
  BanquetHall,
  BanquetPackage,
  MenuItem,
} from "../../shared/types";
import {
  createBanquetBooking,
  fetchSlotAvailability,
  formatINR,
  type SlotAvailability,
} from "../lib/api";
import { WaterGlassTiltPanel } from "./WaterGlassTiltPanel";
import { North6Logo } from "./North6Logo";
import { CUISINES_ORDER, DietaryPill } from "../lib/menuHelpers";

interface BanquetBookingEngineProps {
  halls: BanquetHall[];
  packages: BanquetPackage[];
  menuItems: MenuItem[];
  preselectedHallId?: string;
  preselectedPackageId?: string;
  preselectedDishId?: string;
}

export const BanquetBookingEngine: React.FC<BanquetBookingEngineProps> = ({
  halls,
  packages,
  menuItems,
  preselectedHallId,
  preselectedPackageId,
  preselectedDishId,
}) => {
  const [hallId, setHallId] = useState(halls[0]?.id || "hall-grand-majestic");
  const [packageId, setPackageId] = useState(packages[0]?.id || "pkg-eternal-unions");
  const [eventType, setEventType] = useState("Wedding Reception");
  const [date, setDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [guestCount, setGuestCount] = useState<number>(150);

  const [banquetMenuQty, setBanquetMenuQty] = useState<Record<string, number>>({
    "dish-banquet-royal-feast": 150,
    "ma-mutton-galawati-kebab": 150,
  });
  const [cuisineFilter, setCuisineFilter] = useState<string>("All");
  const [dishSearch, setDishSearch] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<BanquetBooking | null>(null);

  useEffect(() => {
    if (preselectedHallId) {
      setHallId(preselectedHallId);
      const h = halls.find((item) => item.id === preselectedHallId);
      if (h) {
        setGuestCount((prev) =>
          Math.min(h.capacityMax, Math.max(h.capacityMin, prev))
        );
      }
    }
  }, [preselectedHallId, halls]);

  useEffect(() => {
    if (preselectedPackageId) {
      setPackageId(preselectedPackageId);
      const p = packages.find((item) => item.id === preselectedPackageId);
      if (p) setEventType(p.name);
    }
  }, [preselectedPackageId, packages]);

  useEffect(() => {
    if (preselectedDishId) {
      setBanquetMenuQty((prev) => ({
        ...prev,
        [preselectedDishId]: prev[preselectedDishId] || guestCount,
      }));
    }
  }, [preselectedDishId, guestCount]);

  const refreshSlots = async (targetHallId: string, targetDate: string) => {
    setLoadingSlots(true);
    try {
      const data = await fetchSlotAvailability(targetHallId, targetDate);
      setSlots(data.slots);
      setSelectedSlotId((prev) => {
        const stillOk = data.slots.find((s) => s.id === prev && s.available);
        if (stillOk) return prev;
        const firstFree = data.slots.find((s) => s.available);
        return firstFree ? firstFree.id : "";
      });
    } catch {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (hallId && date) {
      refreshSlots(hallId, date);
    }
  }, [hallId, date]);

  const activeHall = useMemo(
    () => halls.find((h) => h.id === hallId) || halls[0],
    [halls, hallId]
  );
  const activePackage = useMemo(
    () => packages.find((p) => p.id === packageId) || packages[0],
    [packages, packageId]
  );
  const activeSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId),
    [slots, selectedSlotId]
  );

  const banquetDishes = useMemo(
    () => menuItems.filter((m) => m.availableBanquet),
    [menuItems]
  );

  const filteredBanquetDishes = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    return banquetDishes.filter((d) => {
      if (cuisineFilter !== "All" && d.cuisine !== cuisineFilter) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.category.toLowerCase().includes(q) &&
        !d.ingredients.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [banquetDishes, cuisineFilter, dishSearch]);

  const selectedDishesList = useMemo(() => {
    return banquetDishes
      .filter((d) => (banquetMenuQty[d.id] || 0) > 0)
      .map((d) => ({
        dish: d,
        qty: banquetMenuQty[d.id],
        lineTotal: d.banquetPricePerPlate * banquetMenuQty[d.id],
      }));
  }, [banquetDishes, banquetMenuQty]);

  const hallFeeEstimate = activeHall
    ? Math.round(
        activeHall.baseHallFee * (activeSlot?.multiplier || 1) +
          (activePackage?.perksFee || 0)
      )
    : 0;

  const cateringEstimate = selectedDishesList.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );
  const grandTotal = hallFeeEstimate + cateringEstimate;

  const toggleBanquetDish = (dish: MenuItem) => {
    setBanquetMenuQty((prev) => {
      const next = { ...prev };
      if (next[dish.id]) {
        delete next[dish.id];
      } else {
        next[dish.id] = guestCount;
      }
      return next;
    });
  };

  const adjustDishPlates = (dishId: string, delta: number) => {
    setBanquetMenuQty((prev) => {
      const cur = prev[dishId] || 0;
      const nextVal = Math.max(0, cur + delta);
      const copy = { ...prev };
      if (nextVal === 0) delete copy[dishId];
      else copy[dishId] = nextVal;
      return copy;
    });
  };

  const syncAllSelectedPlatesToGuests = (newCount: number) => {
    setGuestCount(newCount);
    setBanquetMenuQty((prev) => {
      const copy: Record<string, number> = {};
      for (const k of Object.keys(prev)) {
        copy[k] = newCount;
      }
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlotId) {
      setError("Please select an available time slot for this date.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const booking = await createBanquetBooking({
        hallId,
        packageId,
        eventType,
        date,
        slotId: selectedSlotId,
        guestCount,
        customerName,
        customerPhone,
        customerEmail,
        notes,
        _hp: honeypot,
        orderedMenu: selectedDishesList.map(({ dish, qty }) => ({
          menuItemId: dish.id,
          quantity: qty,
        })),
      });
      setConfirmedBooking(booking);
      await refreshSlots(hallId, date);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finalize booking.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="book-banquet"
      className="n6-paper-texture relative overflow-hidden border-t border-[#1B3022]/15 bg-[#F8F4EA] py-20 text-[#1B3022] sm:py-24"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-center gap-4 text-center">
          <h2 className="font-royal text-4xl text-[#1B3022] sm:text-5xl">
            Reserve Slot &amp; Menu
          </h2>
          <div className="font-clean inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#C5A059]/45 bg-[#EFE8D8]/85 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1B3022]">
            <span className="text-[#13808E]">01 Venue</span>
            <span className="opacity-35">·</span>
            <span className="text-[#13808E]">02 Schedule</span>
            <span className="opacity-35">·</span>
            <span className="text-[#13808E]">03 Catering</span>
            <span className="opacity-35">·</span>
            <span className="text-[#8F5E00]">04 Confirm</span>
          </div>
        </div>

        {confirmedBooking ? (
          <WaterGlassTiltPanel
            variant="emerald"
            maxTilt={4}
            rippleIntensity="medium"
            className="mx-auto max-w-3xl text-white"
            innerClassName="p-8 sm:p-10"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-6">
              <div className="flex items-center gap-4">
                <CheckCircle2 className="h-10 w-10 text-[#C5A059]" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#C5A059]">
                    Booking Confirmed · {confirmedBooking.referenceCode}
                  </div>
                  <h3 className="font-serif-display text-3xl font-semibold text-white">
                    {confirmedBooking.hallName}
                  </h3>
                </div>
              </div>
              <North6Logo variant="gold" size="md" showWordmark={false} />
            </div>

            <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-xs uppercase tracking-wider text-[#C5A059]">
                  Date &amp; Timing Slot
                </div>
                <div className="mt-1 text-base font-semibold">
                  {confirmedBooking.date} · {confirmedBooking.slotLabel}
                </div>
                <div className="text-xs text-white/75">{confirmedBooking.slotWindow}</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-xs uppercase tracking-wider text-[#C5A059]">
                  Package &amp; Guests
                </div>
                <div className="mt-1 text-base font-semibold">
                  {confirmedBooking.packageName} ({confirmedBooking.eventType})
                </div>
                <div className="text-xs text-white/75">
                  {confirmedBooking.guestCount} Guests · {confirmedBooking.customerName}
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-black/25 p-5">
              <div className="text-xs font-bold uppercase tracking-widest text-[#C5A059]">
                Ordered Banquet Menu ({confirmedBooking.orderedMenu.length} dishes)
              </div>
              {confirmedBooking.orderedMenu.length === 0 ? (
                <p className="mt-2 text-xs text-white/75">
                  Hall &amp; slot reserved (Catering menu to be finalized with coordinator).
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-sm">
                  {confirmedBooking.orderedMenu.map((item) => (
                    <div key={item.menuItemId} className="flex justify-between">
                      <span>
                        {item.name} ({item.quantity} plates × {formatINR(item.unitPrice)})
                      </span>
                      <span className="font-semibold">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4">
                <span className="text-xs uppercase tracking-widest text-white/75">
                  Total Estimated Reservation
                </span>
                <span className="font-serif-display text-2xl font-bold text-[#C5A059]">
                  {formatINR(confirmedBooking.grandTotal)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                className="rounded-xl bg-[#C5A059] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#112016]"
              >
                Book Another Event Slot
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl border border-white/30 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10"
              >
                Print Confirmation Pass
              </button>
            </div>
          </WaterGlassTiltPanel>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
            {/* Left 8 Columns */}
            <div className="min-w-0 space-y-6 sm:space-y-8 lg:col-span-8">
              {/* STEP 1 */}
              <div className="water-glass-light rounded-3xl p-4 sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                    Step 01 · Space &amp; Celebration Style
                  </span>
                  {activeHall && (
                    <span className="rounded-full bg-[#1B3022] px-3 py-1 text-[11px] font-semibold text-[#C5A059]">
                      Max {activeHall.capacityMax} Guests
                    </span>
                  )}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {halls.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setHallId(h.id);
                        const clamped = Math.min(
                          h.capacityMax,
                          Math.max(h.capacityMin, guestCount)
                        );
                        syncAllSelectedPlatesToGuests(clamped);
                      }}
                      className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                        hallId === h.id
                          ? "border-[#1B3022] bg-[#1B3022] text-white shadow-lg"
                          : "border-[#1B3022]/15 bg-white/80 text-[#1B3022] hover:border-[#C5A059]"
                      }`}
                    >
                      <img
                        src={h.image}
                        alt={h.name}
                        className="h-24 w-full rounded-xl object-cover"
                      />
                      <div className="mt-2.5 font-serif-display text-base font-semibold">
                        {h.name}
                      </div>
                      <div
                        className={`mt-1 text-xs ${
                          hallId === h.id ? "text-[#C5A059]" : "text-[#8F5E00]"
                        }`}
                      >
                        {h.capacityMin}–{h.capacityMax} Guests · {formatINR(h.baseHallFee)}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="bnq-pkg"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Package Tier
                    </label>
                    <select
                      id="bnq-pkg"
                      value={packageId}
                      onChange={(e) => {
                        setPackageId(e.target.value);
                        const p = packages.find((pk) => pk.id === e.target.value);
                        if (p) setEventType(p.name);
                      }}
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2.5 text-sm"
                    >
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (+{formatINR(p.perksFee)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bnq-event-type"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Event Occasion
                    </label>
                    <input
                      id="bnq-event-type"
                      type="text"
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      placeholder="Wedding, Reception, Seminar..."
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bnq-guests"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#C5A059]" />
                        Expected Guests
                      </span>
                    </label>
                    <input
                      id="bnq-guests"
                      type="number"
                      min={activeHall?.capacityMin || 10}
                      max={activeHall?.capacityMax || 500}
                      value={guestCount}
                      onChange={(e) =>
                        syncAllSelectedPlatesToGuests(
                          Math.max(10, Number(e.target.value) || 50)
                        )
                      }
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2.5 text-sm font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 2 */}
              <div className="water-glass-light rounded-3xl p-4 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                    Step 02 · Event Date &amp; Venue Timing Slot
                  </span>
                  <span className="text-xs font-medium text-[#13808E]">
                    Live availability synced with venue calendar
                  </span>
                </div>

                <div className="mt-4 grid gap-5 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="bnq-date"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Event Date *
                    </label>
                    <input
                      id="bnq-date"
                      type="date"
                      required
                      min={new Date().toISOString().slice(0, 10)}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-white px-3.5 py-3 text-sm font-medium"
                    />
                  </div>

                  <div className="sm:col-span-8">
                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80">
                      Available Timings &amp; Slots ({activeHall?.name})
                    </div>
                    {loadingSlots ? (
                      <div className="rounded-xl bg-white/70 p-4 text-sm text-[#1B3022]/70">
                        Checking real-time hall schedule...
                      </div>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {slots.map((slot) => {
                          const isSelected = selectedSlotId === slot.id && slot.available;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                                !slot.available
                                  ? "cursor-not-allowed border-[#8F5E00]/25 bg-[#EFE8D8]/70 opacity-65"
                                  : isSelected
                                  ? "border-[#1B3022] bg-[#1B3022] text-white shadow-md"
                                  : "border-[#1B3022]/15 bg-white/85 text-[#1B3022] hover:border-[#C5A059]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-serif-display text-base font-semibold">
                                  {slot.label}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    !slot.available
                                      ? "bg-[#8F5E00]/15 text-[#8F5E00]"
                                      : isSelected
                                      ? "bg-[#C5A059] text-[#112016]"
                                      : "bg-[#13808E]/15 text-[#13808E]"
                                  }`}
                                >
                                  {slot.available ? "Open" : "Booked"}
                                </span>
                              </div>
                              <div
                                className={`mt-1 flex items-center gap-1.5 text-xs ${
                                  isSelected ? "text-[#E9E5DF]" : "text-[#1B3022]/70"
                                }`}
                              >
                                <Clock className="h-3.5 w-3.5 text-[#C5A059]" />
                                {slot.window}
                              </div>
                              {!slot.available && slot.reason && (
                                <div className="mt-1 text-[11px] font-medium text-[#8F5E00]">
                                  {slot.reason}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* STEP 3: Multi-Cuisine Banquet Menu Builder */}
              <div className="water-glass-light rounded-3xl p-4 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                      Step 03 · Order Catering Menu for Your Slot
                    </span>
                    <h3 className="mt-1 font-serif-display text-2xl font-semibold text-[#1B3022]">
                      Select Dishes Across Cuisines
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => syncAllSelectedPlatesToGuests(guestCount)}
                    className="rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-xs font-semibold text-[#1B3022] hover:border-[#C5A059]"
                  >
                    Match Plates to {guestCount} Guests
                  </button>
                </div>

                {/* Cuisine Pills & Search */}
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {(["All", ...CUISINES_ORDER] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCuisineFilter(c)}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition-all ${
                          cuisineFilter === c
                            ? "bg-[#1B3022] text-[#C5A059]"
                            : "bg-white/80 text-[#1B3022] hover:bg-white"
                        }`}
                      >
                        {c === "All" ? "All Cuisines" : c.split(" (")[0]}
                      </button>
                    ))}
                  </div>

                  <div className="relative min-w-[200px]">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#1B3022]/50" />
                    <input
                      type="search"
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      placeholder="Filter banquet dishes..."
                      aria-label="Filter banquet dishes"
                      className="w-full rounded-xl border border-[#1B3022]/20 bg-white py-1.5 pr-3 pl-8 text-xs"
                    />
                  </div>
                </div>

                <div className="mt-5 grid max-h-[540px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredBanquetDishes.map((dish) => {
                    const plates = banquetMenuQty[dish.id] || 0;
                    const selected = plates > 0;
                    return (
                      <div
                        key={dish.id}
                        className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
                          selected
                            ? "border-[#13808E] bg-[#13808E]/8 shadow-sm"
                            : "border-[#1B3022]/12 bg-white/85"
                        }`}
                      >
                        <div className="flex gap-3">
                          <img
                            src={dish.image}
                            alt={dish.name}
                            className="h-14 w-14 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <DietaryPill dietary={dish.dietary} />
                              <span className="text-xs font-bold text-[#8F5E00]">
                                {formatINR(dish.banquetPricePerPlate)}/plate
                              </span>
                            </div>
                            <div className="mt-1 truncate font-serif-display text-base font-semibold text-[#1B3022]">
                              {dish.name}
                            </div>
                            <div className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#13808E]">
                              {dish.cuisine.split(" (")[0]} · {dish.category}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#1B3022]/10 pt-2.5">
                          <button
                            type="button"
                            onClick={() => toggleBanquetDish(dish)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                              selected
                                ? "bg-[#13808E] text-white"
                                : "bg-[#1B3022]/10 text-[#1B3022] hover:bg-[#1B3022] hover:text-[#C5A059]"
                            }`}
                          >
                            {selected ? "Selected" : "+ Add to Banquet"}
                          </button>

                          {selected && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adjustDishPlates(dish.id, -10)}
                                className="rounded-lg bg-white p-1 text-[#1B3022] shadow-xs"
                                aria-label={`Decrease plates for ${dish.name}`}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[64px] text-center text-xs font-bold text-[#1B3022]">
                                {plates} plates
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustDishPlates(dish.id, 10)}
                                className="rounded-lg bg-white p-1 text-[#1B3022] shadow-xs"
                                aria-label={`Increase plates for ${dish.name}`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 4 */}
              <div className="water-glass-light rounded-3xl p-4 sm:p-8">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
                  Step 04 · Host &amp; Coordinator Details
                </span>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="bnq-name"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Host Full Name *
                    </label>
                    <input
                      id="bnq-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name or organization"
                      className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bnq-phone"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="bnq-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 87778..."
                      className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bnq-email"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Email Address
                    </label>
                    <input
                      id="bnq-email"
                      type="email"
                      autoComplete="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="bnq-notes"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                  >
                    Stage Decor, AV &amp; Custom Culinary Notes
                  </label>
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
                  <textarea
                    id="bnq-notes"
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Floral theme, live tandoor counter, projector setup..."
                    className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Right 4 Columns */}
            <div className="min-w-0 lg:col-span-4">
              <div className="lg:sticky lg:top-24">
                <WaterGlassTiltPanel
                  variant="emerald"
                  maxTilt={5}
                  rippleIntensity="strong"
                  className="text-white"
                  innerClassName="p-6"
                >
                  <div className="flex items-center justify-between border-b border-white/15 pb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C5A059]">
                        Live Booking Estimate
                      </span>
                      <h3 className="font-serif-display text-2xl font-semibold text-white">
                        {activeHall?.name}
                      </h3>
                    </div>
                    <Sparkles className="h-6 w-6 text-[#C5A059]" />
                  </div>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between text-[#E9E5DF]/85">
                      <span>Date &amp; Slot</span>
                      <span className="text-right font-semibold text-white">
                        {date}
                        <br />
                        <span className="text-xs text-[#C5A059]">
                          {activeSlot
                            ? `${activeSlot.label} (${activeSlot.window})`
                            : "No open slot"}
                        </span>
                      </span>
                    </div>

                    <div className="flex justify-between text-[#E9E5DF]/85">
                      <span>Package ({activePackage?.name})</span>
                      <span className="font-semibold text-white">
                        {guestCount} Guests
                      </span>
                    </div>

                    <div className="flex justify-between text-[#E9E5DF]/85">
                      <span>Venue Slot &amp; Package</span>
                      <span className="font-semibold text-white">
                        {formatINR(hallFeeEstimate)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-white/15 pt-4">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-[#C5A059]">
                      <span className="inline-flex items-center gap-1.5">
                        <Utensils className="h-3.5 w-3.5" />
                        Ordered Menu ({selectedDishesList.length})
                      </span>
                      <span>{formatINR(cateringEstimate)}</span>
                    </div>

                    <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1 text-xs">
                      {selectedDishesList.length === 0 ? (
                        <p className="text-white/65">
                          Select dishes in Step 03 to bundle banquet catering with your slot.
                        </p>
                      ) : (
                        selectedDishesList.map(({ dish, qty, lineTotal }) => (
                          <div
                            key={dish.id}
                            className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="truncate font-semibold text-white">
                                {dish.name}
                              </div>
                              <div className="text-[11px] text-white/70">
                                {qty} plates × {formatINR(dish.banquetPricePerPlate)}
                              </div>
                            </div>
                            <span className="shrink-0 font-bold text-[#C5A059]">
                              {formatINR(lineTotal)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between border-t border-white/20 pt-4">
                    <span className="text-xs font-semibold uppercase tracking-widest text-white/80">
                      Estimated Grand Total
                    </span>
                    <span className="font-serif-display text-3xl font-bold text-[#C5A059]">
                      {formatINR(grandTotal)}
                    </span>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2 rounded-xl border border-[#C5A059]/60 bg-[#C5A059]/20 p-3 text-xs text-white"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#C5A059]" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !selectedSlotId}
                    className="mt-5 w-full rounded-2xl bg-[#C5A059] py-4 text-xs font-bold uppercase tracking-[0.18em] text-[#112016] shadow-xl transition-all hover:bg-[#d7b570] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting
                      ? "Reserving Slot & Menu..."
                      : "Confirm Banquet Slot & Menu"}
                  </button>
                </WaterGlassTiltPanel>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
