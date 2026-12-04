import React, { useEffect, useState } from "react";
import {
  BellRing,
  Check,
  ChefHat,
  Clock,
  Flame,
  LayoutGrid,
  Star,
} from "lucide-react";
import type {
  GuestReview,
  RestaurantOrder,
  WaiterCall,
} from "../../shared/types";
import {
  fetchAdminFloorStatus,
  formatINR,
  updateAdminOrderStatus,
  updateAdminWaiterCallStatus,
} from "../lib/api";

const ALL_TABLES = [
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

const STATIONS = [
  "All Stations",
  "Tandoor & Grill",
  "Oriental Wok",
  "European Kitchen",
  "Indian Curry",
  "Cafe & Bar",
] as const;

function mapCuisineToStation(cuisine?: string): string {
  if (!cuisine) return "Cafe & Bar";
  if (cuisine.includes("Tandoor")) return "Tandoor & Grill";
  if (cuisine.includes("Mandarin")) return "Oriental Wok";
  if (cuisine.includes("European")) return "European Kitchen";
  if (cuisine.includes("Indian Heritage")) return "Indian Curry";
  return "Cafe & Bar";
}

function formatElapsed(iso?: string, nowMs = Date.now()): string {
  if (!iso) return "00:00";
  const diff = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const StaffFloorAndKDS: React.FC<{
  mode: "kds" | "floor";
  onStatusChanged: () => Promise<void>;
}> = ({ mode, onStatusChanged }) => {
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [calls, setCalls] = useState<WaiterCall[]>([]);
  const [reviews, setReviews] = useState<GuestReview[]>([]);
  const [station, setStation] = useState<(typeof STATIONS)[number]>("All Stations");
  const [nowMs, setNowMs] = useState(Date.now());

  const loadLive = async () => {
    try {
      const data = await fetchAdminFloorStatus();
      setOrders(data.orders || []);
      setCalls(data.waiterCalls || []);
      setReviews(data.guestReviews || []);
    } catch {
      // Keep last known live view cleanly
    }
  };

  useEffect(() => {
    loadLive();
    const poll = setInterval(loadLive, 4000);
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  const handleOrderAction = async (
    id: string,
    nextStatus: RestaurantOrder["status"]
  ) => {
    await updateAdminOrderStatus(id, nextStatus);
    await loadLive();
    await onStatusChanged();
  };

  const handleCallAction = async (id: string, status: WaiterCall["status"]) => {
    await updateAdminWaiterCallStatus(id, status);
    await loadLive();
  };

  if (mode === "kds") {
    const activeOrders = orders.filter(
      (o) => o.status !== "Completed" && o.status !== "Cancelled"
    );
    const filteredOrders = activeOrders.filter((ord) => {
      if (station === "All Stations") return true;
      return ord.items.some((it) => mapCuisineToStation(it.cuisine) === station);
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif-display text-2xl font-semibold text-[#1B3022]">
              <ChefHat className="h-6 w-6 text-[#13808E]" />
              Live Kitchen Display System (KDS)
            </h2>
            <p className="text-xs text-[#1B3022]/70">
              1-tap Send to Kitchen fires live timers and routes dishes across stations.
            </p>
          </div>
          <span className="font-clean rounded-full bg-[#1B3022] px-3.5 py-1.5 text-xs font-bold text-[#C5A059]">
            {activeOrders.length} Active Tickets
          </span>
        </div>

        {/* Station Filter Strip */}
        <div className="flex flex-wrap gap-2">
          {STATIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStation(st)}
              className={`font-clean rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                station === st
                  ? "bg-[#13808E] text-white"
                  : "bg-white text-[#1B3022] hover:bg-[#EFE8D8]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#1B3022]/20 bg-white p-10 text-center text-sm text-[#1B3022]/70">
            No pending or cooking tickets in {station}.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredOrders.map((ord) => {
              const refTime = ord.kitchenStartedAt || ord.createdAt;
              const isCooking = ord.status === "Preparing";
              const isReady = ord.status === "Ready";
              return (
                <div
                  key={ord.id}
                  className={`flex flex-col justify-between rounded-3xl border-2 bg-white p-5 shadow-md ${
                    isReady
                      ? "border-[#13808E]"
                      : isCooking
                      ? "border-[#C5A059]"
                      : "border-[#1B3022]/20"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-[#1B3022]/10 pb-3">
                      <div>
                        <div className="font-clean text-[11px] font-bold uppercase tracking-wider text-[#13808E]">
                          {ord.tableNumber || ord.serviceType} · {ord.orderCode}
                        </div>
                        <div className="font-royal text-xl text-[#1B3022]">
                          {ord.customerName}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 rounded-full bg-[#1B3022] px-3 py-1 font-mono text-xs font-bold text-[#C5A059]">
                        <Clock className="h-3.5 w-3.5" />
                        {formatElapsed(refTime, nowMs)}
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {ord.items
                        .filter(
                          (it) =>
                            station === "All Stations" ||
                            mapCuisineToStation(it.cuisine) === station
                        )
                        .map((it, idx) => (
                          <div
                            key={`${it.menuItemId}-${idx}`}
                            className="flex items-start justify-between gap-2 rounded-xl bg-[#F8F4EA] px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-[#1B3022]">
                                {it.quantity}× {it.name}
                              </span>
                              {it.variantLabel && (
                                <div className="text-[11px] text-[#13808E]">
                                  {it.variantLabel}
                                </div>
                              )}
                            </div>
                            <span className="font-clean shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#8F5E00]">
                              {mapCuisineToStation(it.cuisine)}
                            </span>
                          </div>
                        ))}
                    </div>

                    {ord.notes && (
                      <div className="mt-2.5 rounded-xl bg-[#EFE8D8] px-3 py-2 text-xs font-medium text-[#1B3022]">
                        Note: {ord.notes}
                      </div>
                    )}
                  </div>

                  {/* 1-Tap Staff KDS Action */}
                  <div className="mt-4 flex gap-2 border-t border-[#1B3022]/10 pt-3">
                    {ord.status === "Confirmed" && (
                      <button
                        type="button"
                        onClick={() => handleOrderAction(ord.id, "Preparing")}
                        className="font-clean inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B3022] py-2.5 text-xs font-bold uppercase tracking-wider text-[#C5A059] hover:bg-[#13808E] hover:text-white"
                      >
                        <Flame className="h-4 w-4" />
                        1-Tap Send to Kitchen
                      </button>
                    )}
                    {ord.status === "Preparing" && (
                      <button
                        type="button"
                        onClick={() => handleOrderAction(ord.id, "Ready")}
                        className="font-clean inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#13808E] py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#0f6873]"
                      >
                        <Check className="h-4 w-4" />
                        Mark Ready for Pickup
                      </button>
                    )}
                    {ord.status === "Ready" && (
                      <button
                        type="button"
                        onClick={() => handleOrderAction(ord.id, "Completed")}
                        className="font-clean inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C5A059] py-2.5 text-xs font-bold uppercase tracking-wider text-[#1B3022]"
                      >
                        <Check className="h-4 w-4" />
                        Delivered to Table
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // LIVE FLOOR MAP MODE
  const activeCalls = calls.filter((c) => c.status !== "Resolved");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-serif-display text-2xl font-semibold text-[#1B3022]">
            <LayoutGrid className="h-6 w-6 text-[#13808E]" />
            Live Restaurant Floor Map
          </h2>
          <p className="text-xs text-[#1B3022]/70">
            Real-time view of every table: active kitchen orders, payment status &amp; guest waiter calls.
          </p>
        </div>
        <span className="font-clean rounded-full bg-[#C5A059]/25 px-3.5 py-1.5 text-xs font-bold text-[#8F5E00]">
          {activeCalls.length} Active Service Alerts
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {ALL_TABLES.map((tbl) => {
          const tblOrders = orders.filter(
            (o) =>
              o.tableNumber === tbl &&
              o.status !== "Cancelled" &&
              (o.status !== "Completed" || o.paymentStatus === "Paid")
          );
          const openOrder = tblOrders.find((o) => o.status !== "Completed");
          const tblCalls = activeCalls.filter((c) => c.tableNumber === tbl);
          const needsHelp = tblCalls.length > 0;

          return (
            <div
              key={tbl}
              className={`rounded-3xl border-2 p-4 transition-all ${
                needsHelp
                  ? "border-[#C5A059] bg-[#EFE8D8] shadow-lg"
                  : openOrder
                  ? "border-[#13808E]/50 bg-white shadow-sm"
                  : "border-[#1B3022]/10 bg-white/75"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-royal text-xl text-[#1B3022]">{tbl}</h3>
                {needsHelp ? (
                  <span className="inline-flex animate-pulse items-center gap-1 rounded-full bg-[#8F5E00] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    <BellRing className="h-3 w-3" />
                    Help
                  </span>
                ) : openOrder ? (
                  <span className="rounded-full bg-[#13808E]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#13808E]">
                    {openOrder.status}
                  </span>
                ) : (
                  <span className="rounded-full bg-[#1B3022]/8 px-2.5 py-0.5 text-[10px] font-semibold text-[#1B3022]/55">
                    Open
                  </span>
                )}
              </div>

              {openOrder && (
                <div className="mt-2 rounded-xl bg-[#F8F4EA] px-3 py-2 text-xs">
                  <div className="font-bold text-[#1B3022]">
                    {openOrder.orderCode} · {formatINR(openOrder.totalAmount)}
                  </div>
                  <div className="text-[11px] text-[#13808E]">
                    {openOrder.customerName} ({openOrder.items.length} items)
                  </div>
                </div>
              )}

              {tblCalls.map((wc) => (
                <div
                  key={wc.id}
                  className="mt-2.5 rounded-xl border border-[#C5A059] bg-white p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-[#8F5E00]">
                    <span>{wc.requestType}</span>
                    <span className="font-mono text-[10px]">
                      {formatElapsed(wc.createdAt, nowMs)}
                    </span>
                  </div>
                  {wc.note && <div className="mt-0.5 text-[11px]">{wc.note}</div>}
                  <div className="mt-2 flex gap-1.5">
                    {wc.status === "Active" && (
                      <button
                        type="button"
                        onClick={() => handleCallAction(wc.id, "Acknowledged")}
                        className="flex-1 rounded-lg bg-[#13808E] py-1 text-[10px] font-bold text-white"
                      >
                        On My Way
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCallAction(wc.id, "Resolved")}
                      className="flex-1 rounded-lg bg-[#1B3022] py-1 text-[10px] font-bold text-[#C5A059]"
                    >
                      Resolved
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {reviews.length > 0 && (
        <div className="rounded-3xl border border-[#C5A059]/35 bg-white p-5">
          <div className="font-clean mb-3 text-xs font-bold uppercase tracking-wider text-[#13808E]">
            Recent 1-Tap Guest Reviews
          </div>
          <div className="flex flex-wrap gap-3">
            {reviews.slice(0, 6).map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-[#1B3022]/10 bg-[#F8F4EA] px-3.5 py-2 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span>{rev.tableNumber}</span>
                  <span className="inline-flex items-center text-[#8F5E00]">
                    {rev.rating} <Star className="ml-0.5 h-3 w-3 fill-current" />
                  </span>
                </div>
                {rev.tags.length > 0 && (
                  <div className="mt-0.5 text-[11px] text-[#13808E]">
                    {rev.tags.join(" · ")}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
