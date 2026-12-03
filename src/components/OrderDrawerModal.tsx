import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { RestaurantOrder, TimeSlotDefinition } from "../../shared/types";
import { createRestaurantOrder, fetchMyReservations, formatINR } from "../lib/api";
import type { CartSelection } from "../lib/menuHelpers";
import { North6Logo } from "./North6Logo";

interface OrderDrawerModalProps {
  open: boolean;
  onClose: () => void;
  diningSlots: TimeSlotDefinition[];
  cartEntries: Record<string, CartSelection>;
  tableNumber: string;
  onChangeTableNumber: (tbl: string) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onClearCart: () => void;
}

const TABLES = [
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

export const OrderDrawerModal: React.FC<OrderDrawerModalProps> = ({
  open,
  onClose,
  diningSlots,
  cartEntries,
  tableNumber,
  onChangeTableNumber,
  onUpdateQty,
  onClearCart,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [serviceType, setServiceType] =
    useState<RestaurantOrder["serviceType"]>("Dine-In Table");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotWindow, setSlotWindow] = useState(
    diningSlots[0]?.window || "Serving Now (Dine-In)"
  );
  const [tableGuests, setTableGuests] = useState(2);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [autoOpenWhatsApp, setAutoOpenWhatsApp] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [myPastOrders, setMyPastOrders] = useState<RestaurantOrder[]>([]);
  const [confirmedOrder, setConfirmedOrder] = useState<RestaurantOrder | null>(null);

  useEffect(() => {
    if (open) {
      fetchMyReservations()
        .then((res) => setMyPastOrders(res.orders || []))
        .catch(() => {});
    }
  }, [open, confirmedOrder]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    const handleClick = (e: MouseEvent) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const inside =
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom;
      if (!inside) onClose();
    };
    dialog.addEventListener("click", handleClick);
    return () => dialog.removeEventListener("click", handleClick);
  }, [onClose]);

  const cartList = Object.entries(cartEntries).map(([key, entry]) => ({
    key,
    ...entry,
  }));

  const subtotal = cartList.reduce(
    (sum, entry) => sum + entry.unitPrice * entry.qty,
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartList.length === 0) {
      setError("Please add at least one dish to your tray.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const order = await createRestaurantOrder({
        serviceType,
        tableNumber: serviceType === "Dine-In Table" ? tableNumber : undefined,
        date,
        slotWindow:
          serviceType === "Dine-In Table" ? "Serving Now (Dine-In)" : slotWindow,
        tableGuests: serviceType !== "Takeaway Pickup" ? tableGuests : undefined,
        customerName,
        customerPhone,
        customerEmail,
        notes,
        _hp: honeypot,
        items: cartList.map((entry) => ({
          menuItemId: entry.item.id,
          quantity: entry.qty,
          variantLabel: entry.variantLabel,
        })),
      });
      setConfirmedOrder(order);
      onClearCart();
      if (autoOpenWhatsApp && order.whatsappUrl) {
        window.open(order.whatsappUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit order.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyTicket = async () => {
    if (!confirmedOrder?.whatsappMessage) return;
    await navigator.clipboard.writeText(confirmedOrder.whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const resetAndClose = () => {
    setConfirmedOrder(null);
    setError("");
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="order-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        resetAndClose();
      }}
      className="m-auto w-[calc(100%-1.25rem)] max-w-2xl overflow-hidden rounded-3xl border border-[#C5A059]/60 bg-[#F8F4EA] p-0 text-[#1B3022] shadow-2xl sm:w-full"
    >
      <div className="flex items-center justify-between border-b border-[#C5A059]/30 bg-[#1B3022] px-6 py-4 text-[#F8F4EA]">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C5A059]">
            WhatsApp Dine-In KOT
          </span>
          <h1 id="order-dialog-title" className="font-royal text-3xl text-[#F8F4EA]">
            {confirmedOrder ? "Kitchen Ticket Dispatched" : "Table Tray"}
          </h1>
        </div>
        <button
          type="button"
          onClick={resetAndClose}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
          aria-label="Close Order Tray"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="max-h-[82vh] overflow-y-auto p-6">
        {confirmedOrder ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#13808E]/30 bg-[#13808E]/10 p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8 text-[#13808E]" />
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#13808E]">
                      KOT Reference {confirmedOrder.orderCode}
                    </div>
                    <div className="font-serif-display text-xl font-semibold text-[#1B3022]">
                      {confirmedOrder.serviceType}
                      {confirmedOrder.tableNumber ? ` · ${confirmedOrder.tableNumber}` : ""}
                    </div>
                  </div>
                </div>
                <North6Logo variant="brand" size="sm" showWordmark={false} />
              </div>

              <div className="mt-4 grid gap-2 text-sm text-[#1B3022]/85 sm:grid-cols-2">
                <div>
                  <strong>Date:</strong> {confirmedOrder.date}
                </div>
                <div>
                  <strong>Timing:</strong> {confirmedOrder.slotWindow}
                </div>
                <div>
                  <strong>Guest:</strong> {confirmedOrder.customerName}
                </div>
                <div>
                  <strong>Total Payable:</strong> {formatINR(confirmedOrder.totalAmount)}
                </div>
              </div>

              {confirmedOrder.whatsappAutoDispatched && (
                <div className="mt-3 rounded-xl bg-[#13808E] px-3 py-2 text-xs font-semibold text-white">
                  Automated WhatsApp webhook payload dispatched to kitchen server.
                </div>
              )}
            </div>

            {confirmedOrder.whatsappMessage && (
              <div className="rounded-2xl border border-[#1B3022]/15 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8F5E00]">
                    Automated WhatsApp Kitchen Ticket
                  </span>
                  <button
                    type="button"
                    onClick={copyTicket}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E9E5DF] px-2.5 py-1 text-xs font-semibold text-[#1B3022] hover:bg-[#d8d3cb]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? "Copied!" : "Copy KOT"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-[#F9F7F2] p-3 font-mono text-xs text-[#1B3022]/90">
                  {confirmedOrder.whatsappMessage}
                </pre>

                {confirmedOrder.whatsappUrl && (
                  <a
                    href={confirmedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#0b2917] shadow-md hover:bg-[#20bd5a]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Send / Open in WhatsApp Kitchen Desk
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={resetAndClose}
              className="w-full rounded-xl bg-[#1B3022] py-3.5 text-xs font-bold uppercase tracking-widest text-[#C5A059]"
            >
              Done &amp; Return to Menu
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {cartList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#1B3022]/25 bg-white/70 p-8 text-center">
                <p className="font-serif-display text-xl text-[#1B3022]">
                  Your order tray is empty
                </p>
                <p className="mt-2 text-sm text-[#1B3022]/70">
                  Add dishes from any of the 5 cuisines to send an automated Dine-In WhatsApp Kitchen Order or book a dining slot.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {cartList.map(({ key, item, variantLabel, unitPrice, qty }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#1B3022]/10 bg-white p-3 shadow-xs"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-serif-display text-base font-semibold">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#13808E] font-medium">
                          {variantLabel ? `${variantLabel} · ` : ""}
                          {formatINR(unitPrice)} each
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(key, -1)}
                          className="rounded-lg border border-[#1B3022]/15 p-1.5 hover:bg-[#E9E5DF]"
                          aria-label={`Decrease ${item.name}`}
                        >
                          {qty === 1 ? (
                            <Trash2 className="h-3.5 w-3.5 text-[#8F5E00]" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span className="w-7 text-center text-sm font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(key, 1)}
                          className="rounded-lg border border-[#1B3022]/15 p-1.5 hover:bg-[#E9E5DF]"
                          aria-label={`Increase ${item.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <fieldset className="space-y-3 rounded-2xl border border-[#1B3022]/10 bg-white p-4">
                  <legend className="px-2 text-xs font-bold uppercase tracking-widest text-[#8F5E00]">
                    Service Mode · Table &amp; Timing
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(["Dine-In Table", "Dine-In Slot", "Takeaway Pickup"] as const).map(
                      (mode) => (
                        <label
                          key={mode}
                          className={`flex cursor-pointer items-center justify-center rounded-xl border px-2 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider transition-all ${
                            serviceType === mode
                              ? "border-[#1B3022] bg-[#1B3022] text-[#C5A059]"
                              : "border-[#1B3022]/15 bg-[#F9F7F2] text-[#1B3022]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="serviceType"
                            value={mode}
                            checked={serviceType === mode}
                            onChange={() => setServiceType(mode)}
                            className="visually-hidden"
                          />
                          {mode}
                        </label>
                      )
                    )}
                  </div>

                  {serviceType === "Dine-In Table" ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="order-table-no"
                          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                        >
                          Table Number *
                        </label>
                        <select
                          id="order-table-no"
                          value={tableNumber}
                          onChange={(e) => onChangeTableNumber(e.target.value)}
                          className="w-full rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] px-3 py-2.5 text-sm font-semibold"
                        >
                          {TABLES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="order-guests"
                          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                        >
                          Guests at Table
                        </label>
                        <input
                          id="order-guests"
                          type="number"
                          min={1}
                          max={24}
                          value={tableGuests}
                          onChange={(e) => setTableGuests(Number(e.target.value) || 1)}
                          className="w-full rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] px-3 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="order-date"
                          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                        >
                          Date *
                        </label>
                        <input
                          id="order-date"
                          type="date"
                          required
                          min={new Date().toISOString().slice(0, 10)}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] px-3 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="order-slot"
                          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#C5A059]" />
                            Time Slot *
                          </span>
                        </label>
                        <select
                          id="order-slot"
                          value={slotWindow}
                          onChange={(e) => setSlotWindow(e.target.value)}
                          className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-[#F9F7F2] px-3 py-2.5 text-sm"
                        >
                          {diningSlots.map((slot) => (
                            <option key={slot.id} value={slot.window}>
                              {slot.label} ({slot.window})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </fieldset>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="order-name"
                      className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      Guest Name *
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-phone"
                      className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                    >
                      WhatsApp / Phone Number *
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 87778..."
                      className="n6-input w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="order-notes"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#1B3022]/80"
                  >
                    Kitchen / Spice Instructions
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
                    id="order-notes"
                    rows={2}
                    maxLength={400}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra butter naan, medium spicy, serve starters first..."
                    className="w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-xl border border-[#25D366]/35 bg-[#25D366]/10 px-4 py-2.5 text-xs font-semibold text-[#1B3022]">
                  <input
                    type="checkbox"
                    checked={autoOpenWhatsApp}
                    onChange={(e) => setAutoOpenWhatsApp(e.target.checked)}
                    className="accent-[#13808E]"
                  />
                  Automatically launch WhatsApp Kitchen Ticket (+91 87778 45949) upon confirmation
                </label>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#8F5E00]/35 bg-[#8F5E00]/10 px-4 py-2.5 text-sm font-medium text-[#8F5E00]"
                  >
                    {error}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1B3022]/10 pt-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#1B3022]/60">
                      Order Total
                    </div>
                    <div className="font-serif-display text-2xl font-bold text-[#1B3022]">
                      {formatINR(subtotal)}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B3022] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#C5A059] shadow-lg transition-all hover:bg-[#284632] disabled:opacity-60"
                  >
                    <MessageCircle className="h-4 w-4 text-[#25D366]" />
                    {submitting
                      ? "Dispatching KOT..."
                      : `Send Table Order · ${formatINR(subtotal)}`}
                  </button>
                </div>
              </>
            )}

            {myPastOrders.length > 0 && (
              <div className="mt-6 border-t border-[#1B3022]/15 pt-4">
                <div className="font-clean mb-2 text-[11px] font-bold uppercase tracking-wider text-[#13808E]">
                  Your Session Kitchen Tickets ({myPastOrders.length})
                </div>
                <div className="space-y-2">
                  {myPastOrders.slice(0, 4).map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between rounded-xl border border-[#1B3022]/10 bg-white px-3.5 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#1B3022]">{ord.orderCode}</span>
                        <span className="ml-2 text-[#13808E]">{ord.status}</span>
                      </div>
                      <span className="font-clean tabular-nums font-bold">
                        {formatINR(ord.totalAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </dialog>
  );
};
