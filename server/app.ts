import crypto from "node:crypto";
import express from "express";
import {
  clearAdminSessionCookie,
  getAuthenticatedAdmin,
  getGuestScopedIds,
  grantGuestReceiptAccess,
  isAdminAuthConfigured,
  issueAdminSessionCookie,
  requireAdmin,
  verifyAdminCredentials,
} from "./auth.js";
import {
  buildSignedSnapshot,
  createDailyBackup,
  listDailyBackups,
} from "./backup.js";
import {
  apiRateLimiter,
  checkLoginRateLimit,
  checkPhoneOrderBurstLimit,
  clearLoginFailures,
  createSecurityHeadersMiddleware,
  ensureHttpsMiddleware,
  isBotHoneypotTriggered,
  isSafePublicHttpsUrl,
  recordLoginFailure,
  writeRateLimiter,
} from "./security.js";
import {
  addBanquetBooking,
  addContactInquiry,
  addGuestReview,
  addRestaurantOrder,
  addWaiterCall,
  deleteMenuItem,
  getPublicSiteContent,
  isSlotUnavailable,
  readDb,
  resetDbToSeed,
  settleGuestOrders,
  toggleBlockedSlot,
  updateBookingStatus,
  updateOrderStatus,
  updateSiteContent,
  updateWaiterCallStatus,
  upsertMenuItem,
  upsertTableGame,
} from "./store.js";
import {
  AdminMenuItemSchema,
  AdminSiteContentSchema,
  BanquetBookingSchema,
  BookingStatusSchema,
  ContactInquirySchema,
  GuestReviewSchema,
  LoginSchema,
  OrderSchema,
  OrderStatusSchema,
  PaymentSettleSchema,
  SlotQuerySchema,
  TableGameActionSchema,
  ToggleSlotSchema,
  WaiterCallSchema,
  WaiterCallStatusSchema,
} from "./validation.js";
import type {
  BanquetBooking,
  MenuItem,
  OrderedMenuEntry,
  RestaurantOrder,
} from "../shared/types";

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

function timingSafeBearerMatch(authHeader: string | undefined, secret: string | undefined): boolean {
  if (!authHeader || !secret || secret.length < 16) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader, "utf-8");
  const b = Buffer.from(expected, "utf-8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(ensureHttpsMiddleware);
  app.use(createSecurityHeadersMiddleware());
  app.use("/api", apiRateLimiter);
  app.use(express.json({ limit: "1mb" }));

  // Public bootstrap payload (CDN cache-friendly for 400+ concurrent QR scans)
  app.get("/api/bootstrap", (_req, res) => {
    const db = readDb();
    res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    res.json({
      siteContent: getPublicSiteContent(db),
      menuItems: db.menuItems,
      banquetHalls: db.banquetHalls,
      banquetPackages: db.banquetPackages,
      banquetSlots: db.banquetSlots,
      diningSlots: db.diningSlots,
    });
  });

  // Check slot availability for a given hall and date (never exposes customer details)
  app.get("/api/slots/availability", (req, res) => {
    const parsed = SlotQuerySchema.safeParse({
      hallId: req.query.hallId,
      date: req.query.date,
    });
    if (!parsed.success) {
      res.status(400).json({ error: "Valid hallId and YYYY-MM-DD date are required." });
      return;
    }
    const { hallId, date } = parsed.data;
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

  // Scoped guest reservation history: strictly returns ONLY records signed for this browser session
  app.get("/api/my-reservations", (req, res) => {
    const scoped = getGuestScopedIds(req);
    if (scoped.orderIds.length === 0 && scoped.bookingIds.length === 0) {
      res.json({ orders: [], bookings: [] });
      return;
    }
    const db = readDb();
    const orders = db.restaurantOrders.filter((o) => scoped.orderIds.includes(o.id));
    const bookings = db.banquetBookings.filter((b) => scoped.bookingIds.includes(b.id));
    res.json({ orders, bookings });
  });

  // Public concierge contact submission with honeypot, rate limiting & strict validation
  app.post("/api/contact", writeRateLimiter, (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const parsed = ContactInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Please check your contact form inputs." });
      return;
    }
    const { name, phone, message } = parsed.data;
    const saved = addContactInquiry({
      id: `inq-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      name,
      phone,
      message,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true, id: saved.id });
  });

  // Create Banquet Hall Booking with Time Slot + Ordered Banquet Menu
  app.post("/api/banquet-bookings", writeRateLimiter, (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const parsed = BanquetBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Please check your reservation inputs." });
      return;
    }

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
    } = parsed.data;

    const today = new Date().toISOString().slice(0, 10);
    if (date < today) {
      res.status(400).json({ error: "Please select today or an upcoming date." });
      return;
    }

    const hall = db.banquetHalls.find((h) => h.id === hallId);
    const pkg = db.banquetPackages.find((p) => p.id === packageId);
    const slot = db.banquetSlots.find((s) => s.id === slotId);

    if (!hall || !pkg || !slot) {
      res.status(400).json({ error: "Invalid hall, package, or time slot selected." });
      return;
    }
    if (guestCount > hall.capacityMax) {
      res.status(400).json({
        error: `${hall.name} accommodates up to ${hall.capacityMax} guests.`,
      });
      return;
    }

    const slotCheck = isSlotUnavailable(db, hall.id, date, slot.id);
    if (slotCheck.unavailable) {
      res.status(409).json({
        error: `Selected slot is currently unavailable (${slotCheck.reason}).`,
      });
      return;
    }

    const resolvedMenu: OrderedMenuEntry[] = [];
    for (const entry of orderedMenu) {
      const dish = db.menuItems.find((m) => m.id === entry.menuItemId);
      if (!dish || !dish.availableBanquet) continue;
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
        variantLabel: variant?.label,
        unitPrice,
        quantity: entry.quantity,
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
      id: `bk-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      referenceCode: `N6-BNQ-${crypto.randomInt(1000, 9999)}`,
      hallId: hall.id,
      hallName: hall.name,
      packageId: pkg.id,
      packageName: pkg.name,
      eventType: eventType || pkg.name,
      date,
      slotId: slot.id,
      slotLabel: slot.label,
      slotWindow: slot.window,
      guestCount,
      customerName,
      customerPhone,
      customerEmail,
      notes,
      orderedMenu: resolvedMenu,
      hallTotal,
      cateringTotal,
      grandTotal,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };

    const saved = addBanquetBooking(booking);
    grantGuestReceiptAccess(req, res, { bookingId: saved.id });
    res.status(201).json(saved);
  });

  // Create Restaurant / Dine-In Table / WhatsApp Automated Order
  app.post("/api/orders", writeRateLimiter, async (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const parsed = OrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Please check your order inputs." });
      return;
    }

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
    } = parsed.data;

    if (serviceType === "Dine-In Table" && !tableNumber?.trim()) {
      res.status(400).json({ error: "Please select your dine-in table number." });
      return;
    }

    const phoneBurst = checkPhoneOrderBurstLimit(customerPhone);
    if (!phoneBurst.allowed) {
      res.setHeader("Retry-After", String(phoneBurst.retryAfterSec));
      res.status(429).json({ error: "Too many recent orders for this phone number. Please wait a moment." });
      return;
    }

    const menuIndex = new Map<string, MenuItem>();
    for (const m of db.menuItems) menuIndex.set(m.id, m);

    const resolvedItems: OrderedMenuEntry[] = [];
    for (const entry of items) {
      const dish = menuIndex.get(entry.menuItemId);
      if (!dish || !dish.availableRestaurant) continue;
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
        quantity: entry.quantity,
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
      id: `ord-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      orderCode: `N6-KOT-${crypto.randomInt(1000, 9999)}`,
      serviceType,
      tableNumber: tableNumber?.trim(),
      date,
      slotWindow,
      tableGuests,
      customerName,
      customerPhone,
      customerEmail,
      notes,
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

    const webhook = db.siteContent.whatsappWebhookUrl?.trim();
    const webhookValid = Boolean(webhook && isSafePublicHttpsUrl(webhook));
    if (webhookValid && webhook) {
      // Non-blocking dispatch so 400+ simultaneous diners receive instant <20ms confirmation
      void fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "north6.dinein.order.created",
          to: waDigits,
          order: baseOrder,
          whatsappMessage,
        }),
        signal: AbortSignal.timeout(2500),
      }).catch(() => {});
    }

    const order: RestaurantOrder = {
      ...baseOrder,
      whatsappMessage,
      whatsappUrl,
      whatsappAutoDispatched: webhookValid,
    };

    const saved = addRestaurantOrder(order);
    grantGuestReceiptAccess(req, res, { orderId: saved.id });
    res.status(201).json(saved);
  });

  // One-Tap Guest Waiter Call -> appears live on Staff Floor Map
  app.post("/api/waiter-calls", writeRateLimiter, (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const parsed = WaiterCallSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid service request." });
      return;
    }
    const call = addWaiterCall({
      id: `wc-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      tableNumber: parsed.data.tableNumber,
      requestType: parsed.data.requestType,
      note: parsed.data.note || undefined,
      status: "Active",
      createdAt: new Date().toISOString(),
    });
    res.status(201).json(call);
  });

  // Cross-Table & Same-Table Multiplayer Games (Tic-Tac-Toe + Trivia Leaderboard)
  app.get("/api/table-lounge/games", (_req, res) => {
    const db = readDb();
    res.json({ games: db.tableGames || [] });
  });

  app.post("/api/table-lounge/games", writeRateLimiter, (req, res) => {
    const parsed = TableGameActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid game action." });
      return;
    }
    const db = readDb();
    const games = db.tableGames || [];
    const { action, matchId, tableNumber, cellIndex, scoreDelta } = parsed.data;

    if (action === "create_ttt") {
      const created = upsertTableGame({
        id: `gm-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
        gameType: "tictactoe",
        hostTable: tableNumber,
        status: "Waiting",
        board: Array(9).fill(null),
        turn: "X",
        scores: { [tableNumber]: 0 },
        updatedAt: new Date().toISOString(),
      });
      res.status(201).json({ match: created, games: readDb().tableGames || [] });
      return;
    }

    if (action === "join_ttt" && matchId) {
      const target = games.find((g) => g.id === matchId && g.gameType === "tictactoe");
      if (!target) {
        res.status(404).json({ error: "Match not found." });
        return;
      }
      const joined = upsertTableGame({
        ...target,
        guestTable: target.guestTable || tableNumber,
        status: "Active",
        scores: { ...target.scores, [tableNumber]: target.scores[tableNumber] || 0 },
        updatedAt: new Date().toISOString(),
      });
      res.json({ match: joined, games: readDb().tableGames || [] });
      return;
    }

    if (action === "move_ttt" && matchId && typeof cellIndex === "number") {
      const target = games.find((g) => g.id === matchId && g.gameType === "tictactoe");
      if (!target || !target.board || target.status === "Finished") {
        res.status(400).json({ error: "Match is not active." });
        return;
      }
      if (target.board[cellIndex] !== null) {
        res.status(400).json({ error: "Cell already taken." });
        return;
      }
      const nextBoard = [...target.board];
      const mark = target.turn || "X";
      nextBoard[cellIndex] = mark;
      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6],
      ];
      let winner: string | undefined;
      for (const [a, b, c] of lines) {
        if (nextBoard[a] && nextBoard[a] === nextBoard[b] && nextBoard[a] === nextBoard[c]) {
          winner = nextBoard[a] === "X" ? target.hostTable : target.guestTable || "Partner";
          break;
        }
      }
      const full = !winner && nextBoard.every((cell) => cell !== null);
      const updated = upsertTableGame({
        ...target,
        board: nextBoard,
        turn: mark === "X" ? "O" : "X",
        status: winner || full ? "Finished" : "Active",
        winner: winner || (full ? "Draw" : undefined),
        updatedAt: new Date().toISOString(),
      });
      res.json({ match: updated, games: readDb().tableGames || [] });
      return;
    }

    if (action === "trivia_score") {
      let boardMatch = games.find((g) => g.gameType === "trivia");
      if (!boardMatch) {
        boardMatch = {
          id: "gm-trivia-live",
          gameType: "trivia",
          hostTable: tableNumber,
          status: "Active",
          scores: {},
          updatedAt: new Date().toISOString(),
        };
      }
      const nextScores = {
        ...boardMatch.scores,
        [tableNumber]: (boardMatch.scores[tableNumber] || 0) + (scoreDelta || 10),
      };
      const updated = upsertTableGame({
        ...boardMatch,
        scores: nextScores,
        updatedAt: new Date().toISOString(),
      });
      res.json({ match: updated, games: readDb().tableGames || [] });
      return;
    }

    res.status(400).json({ error: "Invalid game request." });
  });

  // Table Checkout: Split Bill, Tip, Multi-Method Pay & Instant Email Receipt (Scoped to Guest Session)
  app.post("/api/payments/settle", writeRateLimiter, (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const parsed = PaymentSettleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Please check payment fields." });
      return;
    }
    const scoped = getGuestScopedIds(req);
    const allowedSet = new Set(scoped.orderIds);
    const requested = parsed.data.orderIds.filter((id) => allowedSet.has(id));
    if (requested.length === 0) {
      res.status(403).json({ error: "No eligible session orders found to settle." });
      return;
    }

    const receiptId = `N6-RCP-${crypto.randomInt(100000, 999999)}`;
    const settled = settleGuestOrders(requested, {
      paymentMethod: parsed.data.paymentMethod,
      tipAmount: parsed.data.tipAmount,
      splitCount: parsed.data.splitCount,
      receiptEmail: parsed.data.receiptEmail,
      receiptId,
    });
    const subtotal = settled.reduce((s, o) => s + o.totalAmount, 0);
    const grandTotal = subtotal + parsed.data.tipAmount;
    const perPerson = Math.ceil(grandTotal / parsed.data.splitCount);
    const pointsEarned = settled.reduce((s, o) => s + (o.rewardPointsEarned || 0), 0);

    res.json({
      ok: true,
      receiptId,
      subtotal,
      tipAmount: parsed.data.tipAmount,
      grandTotal,
      splitCount: parsed.data.splitCount,
      perPersonAmount: perPerson,
      paymentMethod: parsed.data.paymentMethod,
      receiptEmail: parsed.data.receiptEmail,
      pointsEarned,
      settledAt: new Date().toISOString(),
      orders: settled,
    });
  });

  // 1-Tap Guest Review
  app.post("/api/reviews", writeRateLimiter, (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    const parsed = GuestReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please select a rating from 1 to 5 stars." });
      return;
    }
    const saved = addGuestReview({
      id: `rev-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      tableNumber: parsed.data.tableNumber,
      rating: parsed.data.rating as 1 | 2 | 3 | 4 | 5,
      tags: parsed.data.tags,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true, review: saved, bonusPoints: 25 });
  });

  // Admin session check
  app.get("/api/admin/session", (req, res) => {
    const session = getAuthenticatedAdmin(req);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, username: session.sub });
  });

  // Proper Admin Login with Scrypt Hashing, Rate Limiting, Lockout & Honeypot
  app.post("/api/admin/login", async (req, res) => {
    if (isBotHoneypotTriggered(req.body)) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }
    if (!isAdminAuthConfigured()) {
      res.status(503).json({ error: "Admin authentication is not configured on the server." });
      return;
    }
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid username or password format." });
      return;
    }
    const { username, password } = parsed.data;
    const rate = checkLoginRateLimit(req, username);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSec));
      res.status(429).json({
        error: "Too many failed sign-in attempts. Please try again later.",
      });
      return;
    }

    // Progressive delay against automated brute-force guessing
    if (rate.failuresSoFar > 0) {
      await new Promise((r) => setTimeout(r, Math.min(1500, rate.failuresSoFar * 300)));
    }

    if (!verifyAdminCredentials(username, password)) {
      recordLoginFailure(req, username);
      res.status(401).json({ error: "Invalid username or password." });
      return;
    }

    clearLoginFailures(req, username);
    issueAdminSessionCookie(req, res, username);
    res.json({ ok: true, username });
  });

  app.post("/api/admin/logout", (req, res) => {
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Admin dashboard data (requires verified HttpOnly admin session cookie)
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({
      ...db,
      backups: listDailyBackups(),
    });
  });

  // Admin create or update (rewrite) menu item
  app.post("/api/admin/menu", requireAdmin, (req, res) => {
    const parsed = AdminMenuItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid menu item fields." });
      return;
    }
    const data = parsed.data;
    const cleanItem: MenuItem = {
      id: data.id || `dish-${Date.now()}`,
      name: data.name,
      cuisine: data.cuisine,
      category: data.category,
      ingredients: data.ingredients,
      description: data.description,
      price: data.price,
      banquetPricePerPlate: data.banquetPricePerPlate,
      variants: data.variants,
      sauceChoices: data.sauceChoices,
      badge: data.badge,
      dietary: data.dietary,
      spicyLevel: data.spicyLevel ?? 0,
      image: data.image,
      availableRestaurant: data.availableRestaurant,
      availableBanquet: data.availableBanquet,
      featured: data.featured,
      sortOrder: data.sortOrder,
    };
    const menuItems = upsertMenuItem(cleanItem);
    res.json({ menuItems, item: cleanItem });
  });

  app.put("/api/admin/menu/:id", requireAdmin, (req, res) => {
    const parsed = AdminMenuItemSchema.safeParse({ ...req.body, id: req.params.id });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid menu item fields." });
      return;
    }
    const item = { ...parsed.data, id: String(req.params.id) } as MenuItem;
    const menuItems = upsertMenuItem(item);
    res.json({ menuItems, item });
  });

  app.delete("/api/admin/menu/:id", requireAdmin, (req, res) => {
    const id = String(req.params.id || "").trim();
    if (!id || id.length > 100) {
      res.status(400).json({ error: "Invalid menu item identifier." });
      return;
    }
    const menuItems = deleteMenuItem(id);
    res.json({ menuItems });
  });

  // Admin rewrite site content / social links / HTTPS WhatsApp webhook
  app.put("/api/admin/content", requireAdmin, (req, res) => {
    const parsed = AdminSiteContentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid configuration fields." });
      return;
    }
    const current = readDb().siteContent;
    const nextSocials = parsed.data.socialLinks
      ? { ...(current.socialLinks || {}), ...parsed.data.socialLinks }
      : current.socialLinks;
    const siteContent = updateSiteContent({
      ...parsed.data,
      socialLinks: nextSocials,
    });
    res.json({ siteContent });
  });

  // Admin update banquet booking status
  app.patch("/api/admin/banquet-bookings/:id", requireAdmin, (req, res) => {
    const parsed = BookingStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid booking status." });
      return;
    }
    const updated = updateBookingStatus(String(req.params.id), parsed.data.status);
    if (!updated) {
      res.status(404).json({ error: "Booking not found." });
      return;
    }
    res.json(updated);
  });

  // Admin update restaurant order status
  app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
    const parsed = OrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid order status." });
      return;
    }
    const updated = updateOrderStatus(String(req.params.id), parsed.data.status);
    if (!updated) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    res.json(updated);
  });

  // Admin toggle slot block
  app.post("/api/admin/slots/toggle-block", requireAdmin, (req, res) => {
    const parsed = ToggleSlotSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Valid hallId, YYYY-MM-DD date, and slotId are required." });
      return;
    }
    const blockedSlots = toggleBlockedSlot(parsed.data);
    res.json({ blockedSlots });
  });

  // Admin Live Floor Map + Active Waiter Calls + KDS Feed
  app.get("/api/admin/floor-status", requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({
      orders: db.restaurantOrders.slice(0, 80),
      waiterCalls: db.waiterCalls || [],
      guestReviews: (db.guestReviews || []).slice(0, 25),
    });
  });

  app.patch("/api/admin/waiter-calls/:id", requireAdmin, (req, res) => {
    const parsed = WaiterCallStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid status." });
      return;
    }
    const updated = updateWaiterCallStatus(String(req.params.id), parsed.data.status);
    if (!updated) {
      res.status(404).json({ error: "Waiter call not found." });
      return;
    }
    res.json(updated);
  });

  // Admin trigger manual backup & list backups
  app.post("/api/admin/backups/run", requireAdmin, (_req, res) => {
    const backup = createDailyBackup(true);
    res.json({ backup, backups: listDailyBackups() });
  });

  // Admin download verified snapshot directly
  app.get("/api/admin/backups/download", requireAdmin, (_req, res) => {
    const snapshot = buildSignedSnapshot(readDb());
    const fname = `north6-backup-${snapshot.backupDate}.json`;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.send(JSON.stringify(snapshot, null, 2));
  });

  // Admin reset seed database (automatically snapshots before reset)
  app.post("/api/admin/reset", requireAdmin, (_req, res) => {
    createDailyBackup(true);
    const db = resetDbToSeed();
    res.json({ ...db, backups: listDailyBackups() });
  });

  // Daily Vercel Cron Backup endpoint protected by CRON_SECRET
  app.all("/api/cron/daily-backup", (req, res) => {
    if (!timingSafeBearerMatch(req.header("authorization"), process.env.CRON_SECRET)) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const backup = createDailyBackup(false);
    res.json({ ok: true, backup });
  });

  // Sanitized API 404 for unknown endpoints
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Endpoint not found." });
  });

  // Global Express Error Handler — NEVER expose stack traces, paths, or internal errors to users
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const isSyntax =
        err instanceof SyntaxError &&
        "status" in err &&
        (err as { status?: unknown }).status === 400;
      if (isSyntax) {
        res.status(400).json({ error: "Invalid request payload." });
        return;
      }
      console.error("[NORTH6 Error]", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  );

  return app;
}
