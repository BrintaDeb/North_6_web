import express from "express";
import {
  addBanquetBooking,
  addRestaurantOrder,
  deleteMenuItem,
  isSlotUnavailable,
  readDb,
  resetDbToSeed,
  toggleBlockedSlot,
  updateBookingStatus,
  updateOrderStatus,
  updateSiteContent,
  upsertMenuItem,
} from "./store.js";
import type {
  BanquetBooking,
  MenuItem,
  OrderedMenuEntry,
  RestaurantOrder,
} from "../shared/types";

const ADMIN_PASSCODE = process.env.NORTH6_ADMIN_PASSCODE || "north6admin";

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = req.header("x-admin-passcode");
  if (token !== ADMIN_PASSCODE) {
    res.status(401).json({ error: "Invalid admin passcode." });
    return;
  }
  next();
}

function formatWhatsAppKitchenTicket(
  order: Omit<RestaurantOrder, "whatsappMessage" | "whatsappUrl">
): string {
  const lines: string[] = [
    `*NORTH 6 · KITCHEN ORDER TICKET*`,
    `Order Ref: *${order.orderCode}*`,
    `Service: *${order.serviceType}*${order.tableNumber ? ` (${order.tableNumber})` : ""}`,
    `Timing: ${order.date} · ${order.slotWindow}`,
    order.tableGuests ? `Guests: ${order.tableGuests}` : "",
    `Guest: ${order.customerName} (${order.customerPhone})`,
    `--------------------------------`,
    ...order.items.map(
      (it) =>
        `• ${it.quantity}× ${it.name}${it.variantLabel ? ` [${it.variantLabel}]` : ""} — ₹${
          it.unitPrice * it.quantity
        }`
    ),
    `--------------------------------`,
    `*Total Payable: ₹${order.totalAmount}*`,
    order.notes ? `Notes: ${order.notes}` : "",
    `_Akhaura Rd, Agartala · Sent via NORTH 6 Dine-In System_`,
  ];
  return lines.filter(Boolean).join("\n");
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: "3mb" }));

  // Public bootstrap payload
  app.get("/api/bootstrap", (_req, res) => {
    const db = readDb();
    res.json({
      siteContent: db.siteContent,
      menuItems: db.menuItems,
      banquetHalls: db.banquetHalls,
      banquetPackages: db.banquetPackages,
      banquetSlots: db.banquetSlots,
      diningSlots: db.diningSlots,
    });
  });

  // Check slot availability for a given hall and date
  app.get("/api/slots/availability", (req, res) => {
    const hallId = String(req.query.hallId || "");
    const date = String(req.query.date || "");
    if (!hallId || !date) {
      res.status(400).json({ error: "hallId and date are required" });
      return;
    }
    const db = readDb();
    const availability = db.banquetSlots.map((slot) => {
      const status = isSlotUnavailable(db, hallId, date, slot.id);
      return {
        ...slot,
        available: !status.unavailable,
        reason: status.reason || null,
      };
    });
    res.json({ hallId, date, slots: availability });
  });

  // Create Banquet Hall Booking with Time Slot + Ordered Banquet Menu
  app.post("/api/banquet-bookings", (req, res) => {
    const db = readDb();
    const {
      hallId,
      packageId,
      eventType,
      date,
      slotId,
      guestCount,
      customerName,
      customerPhone,
      customerEmail,
      notes,
      orderedMenu,
    } = req.body as {
      hallId: string;
      packageId: string;
      eventType: string;
      date: string;
      slotId: string;
      guestCount: number;
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      notes?: string;
      orderedMenu: { menuItemId: string; quantity: number; variantLabel?: string }[];
    };

    const hall = db.banquetHalls.find((h) => h.id === hallId);
    const pkg = db.banquetPackages.find((p) => p.id === packageId);
    const slot = db.banquetSlots.find((s) => s.id === slotId);

    if (!hall || !pkg || !slot) {
      res.status(400).json({ error: "Invalid hall, package, or time slot selected." });
      return;
    }
    if (!date || !customerName?.trim() || !customerPhone?.trim()) {
      res.status(400).json({ error: "Date, full name, and phone number are required." });
      return;
    }
    const guests = Math.max(1, Number(guestCount) || hall.capacityMin);
    if (guests > hall.capacityMax) {
      res.status(400).json({
        error: `${hall.name} accommodates up to ${hall.capacityMax} guests.`,
      });
      return;
    }

    const slotCheck = isSlotUnavailable(db, hall.id, date, slot.id);
    if (slotCheck.unavailable) {
      res.status(409).json({
        error: `Selected slot is unavailable: ${slotCheck.reason}`,
      });
      return;
    }

    const resolvedMenu: OrderedMenuEntry[] = [];
    for (const entry of orderedMenu || []) {
      const dish = db.menuItems.find((m) => m.id === entry.menuItemId);
      if (!dish || !dish.availableBanquet) continue;
      const qty = Math.max(1, Number(entry.quantity) || guests);
      const variant = entry.variantLabel
        ? dish.variants?.find((v) => v.label === entry.variantLabel)
        : undefined;
      const unitPrice = variant
        ? variant.banquetPrice ?? Math.max(70, Math.round(variant.price * 0.78))
        : dish.banquetPricePerPlate;
      resolvedMenu.push({
        menuItemId: dish.id,
        name: dish.name,
        cuisine: dish.cuisine,
        category: dish.category,
        variantLabel: entry.variantLabel,
        unitPrice,
        quantity: qty,
        image: dish.image,
      });
    }

    const hallTotal = Math.round(hall.baseHallFee * (slot.multiplier || 1) + pkg.perksFee);
    const cateringTotal = resolvedMenu.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const grandTotal = hallTotal + cateringTotal;

    const booking: BanquetBooking = {
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      referenceCode: `N6-BNQ-${Math.floor(1000 + Math.random() * 9000)}`,
      hallId: hall.id,
      hallName: hall.name,
      packageId: pkg.id,
      packageName: pkg.name,
      eventType: eventType || pkg.name,
      date,
      slotId: slot.id,
      slotLabel: slot.label,
      slotWindow: slot.window,
      guestCount: guests,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: (customerEmail || "").trim(),
      notes: (notes || "").trim(),
      orderedMenu: resolvedMenu,
      hallTotal,
      cateringTotal,
      grandTotal,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };

    const saved = addBanquetBooking(booking);
    res.status(201).json(saved);
  });

  // Create Restaurant / Dine-In Table / WhatsApp Automated Order
  app.post("/api/orders", async (req, res) => {
    const db = readDb();
    const {
      serviceType,
      tableNumber,
      date,
      slotWindow,
      tableGuests,
      customerName,
      customerPhone,
      customerEmail,
      notes,
      items,
    } = req.body as {
      serviceType: RestaurantOrder["serviceType"];
      tableNumber?: string;
      date: string;
      slotWindow: string;
      tableGuests?: number;
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      notes?: string;
      items: { menuItemId: string; quantity: number; variantLabel?: string }[];
    };

    if (!customerName?.trim() || !customerPhone?.trim() || !date || !slotWindow) {
      res.status(400).json({ error: "Name, phone, date, and timing slot are required." });
      return;
    }

    if (serviceType === "Dine-In Table" && !tableNumber?.trim()) {
      res.status(400).json({ error: "Please select your dine-in table number." });
      return;
    }

    const resolvedItems: OrderedMenuEntry[] = [];
    for (const entry of items || []) {
      const dish = db.menuItems.find((m) => m.id === entry.menuItemId);
      if (!dish || !dish.availableRestaurant) continue;
      const qty = Math.max(1, Number(entry.quantity) || 1);
      const baseVariantName = entry.variantLabel?.split(" · ")[0];
      const matchedVariant = baseVariantName
        ? dish.variants?.find(
            (v) => v.label === baseVariantName || v.label === entry.variantLabel
          )
        : undefined;
      const unitPrice = matchedVariant ? matchedVariant.price : dish.price;

      resolvedItems.push({
        menuItemId: dish.id,
        name: dish.name,
        cuisine: dish.cuisine,
        category: dish.category,
        variantLabel: entry.variantLabel,
        unitPrice,
        quantity: qty,
        image: dish.image,
      });
    }

    if (resolvedItems.length === 0) {
      res.status(400).json({ error: "Please select at least one available menu item." });
      return;
    }

    const totalAmount = resolvedItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );

    const baseOrder: Omit<RestaurantOrder, "whatsappMessage" | "whatsappUrl"> = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderCode: `N6-KOT-${Math.floor(1000 + Math.random() * 9000)}`,
      serviceType: serviceType || "Dine-In Table",
      tableNumber: tableNumber?.trim(),
      date,
      slotWindow,
      tableGuests: tableGuests ? Number(tableGuests) : undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: (customerEmail || "").trim(),
      notes: (notes || "").trim(),
      items: resolvedItems,
      totalAmount,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };

    const whatsappMessage = formatWhatsAppKitchenTicket(baseOrder);
    const waDigits = (db.siteContent.whatsappNumber || "918777845949").replace(/\D/g, "");
    const whatsappUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
      whatsappMessage
    )}`;

    let whatsappAutoDispatched = false;
    const webhook = db.siteContent.whatsappWebhookUrl?.trim();
    if (webhook && /^https?:\/\//i.test(webhook)) {
      try {
        const hookRes = await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "north6.dinein.order.created",
            to: waDigits,
            order: baseOrder,
            whatsappMessage,
          }),
          signal: AbortSignal.timeout(4000),
        });
        whatsappAutoDispatched = hookRes.ok;
      } catch {
        whatsappAutoDispatched = false;
      }
    }

    const order: RestaurantOrder = {
      ...baseOrder,
      whatsappMessage,
      whatsappUrl,
      whatsappAutoDispatched,
    };

    const saved = addRestaurantOrder(order);
    res.status(201).json(saved);
  });

  // Admin auth verify
  app.post("/api/admin/verify", (req, res) => {
    const { passcode } = req.body as { passcode?: string };
    if (passcode === ADMIN_PASSCODE) {
      res.json({ ok: true });
      return;
    }
    res.status(401).json({ ok: false, error: "Incorrect admin passcode." });
  });

  // Admin dashboard data
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const db = readDb();
    res.json(db);
  });

  // Admin create or update (rewrite) menu item
  app.post("/api/admin/menu", requireAdmin, (req, res) => {
    const item = req.body as MenuItem;
    if (!item?.name?.trim()) {
      res.status(400).json({ error: "Dish name is required." });
      return;
    }
    const cleanItem: MenuItem = {
      id: item.id || `dish-${Date.now()}`,
      name: item.name.trim(),
      cuisine: item.cuisine || "Artisanal Cafe & Tripura Heritage",
      category: item.category || "Starters",
      ingredients: (item.ingredients || "").trim(),
      description: (item.description || "").trim(),
      price: Math.max(0, Number(item.price) || 0),
      banquetPricePerPlate: Math.max(0, Number(item.banquetPricePerPlate) || 0),
      variants: item.variants,
      sauceChoices: item.sauceChoices,
      badge: item.badge?.trim() || undefined,
      dietary: item.dietary || "Veg",
      spicyLevel: item.spicyLevel || 0,
      image: item.image || "/media/dish-sourdough-toast.png",
      availableRestaurant: Boolean(item.availableRestaurant),
      availableBanquet: Boolean(item.availableBanquet),
      featured: Boolean(item.featured),
      sortOrder: Number(item.sortOrder) || 999,
    };
    const menuItems = upsertMenuItem(cleanItem);
    res.json({ menuItems, item: cleanItem });
  });

  app.put("/api/admin/menu/:id", requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const item = { ...req.body, id } as MenuItem;
    const menuItems = upsertMenuItem(item);
    res.json({ menuItems, item });
  });

  app.delete("/api/admin/menu/:id", requireAdmin, (req, res) => {
    const menuItems = deleteMenuItem(String(req.params.id));
    res.json({ menuItems });
  });

  // Admin rewrite site content / narrative / WhatsApp webhook
  app.put("/api/admin/content", requireAdmin, (req, res) => {
    const siteContent = updateSiteContent(req.body);
    res.json({ siteContent });
  });

  // Admin update banquet booking status
  app.patch("/api/admin/banquet-bookings/:id", requireAdmin, (req, res) => {
    const updated = updateBookingStatus(String(req.params.id), req.body.status);
    if (!updated) {
      res.status(404).json({ error: "Booking not found" });
      return;
    }
    res.json(updated);
  });

  // Admin update restaurant order status
  app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
    const updated = updateOrderStatus(String(req.params.id), req.body.status);
    if (!updated) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json(updated);
  });

  // Admin toggle slot block
  app.post("/api/admin/slots/toggle-block", requireAdmin, (req, res) => {
    const { hallId, date, slotId, reason } = req.body as {
      hallId: string;
      date: string;
      slotId: string;
      reason?: string;
    };
    if (!hallId || !date || !slotId) {
      res.status(400).json({ error: "hallId, date, and slotId are required." });
      return;
    }
    const blockedSlots = toggleBlockedSlot({
      hallId,
      date,
      slotId,
      reason: reason || "Reserved by Venue Management",
    });
    res.json({ blockedSlots });
  });

  // Admin reset seed database
  app.post("/api/admin/reset", requireAdmin, (_req, res) => {
    const db = resetDbToSeed();
    res.json(db);
  });

  return app;
}
