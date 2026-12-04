import type {
  BackupMetadata,
  BanquetBooking,
  BanquetHall,
  BanquetPackage,
  GuestReview,
  MenuItem,
  North6Database,
  RestaurantOrder,
  SiteContent,
  TableGameMatch,
  TimeSlotDefinition,
  WaiterCall,
} from "../../shared/types";

export interface BootstrapPayload {
  siteContent: SiteContent;
  menuItems: MenuItem[];
  banquetHalls: BanquetHall[];
  banquetPackages: BanquetPackage[];
  banquetSlots: TimeSlotDefinition[];
  diningSlots: TimeSlotDefinition[];
}

export interface SlotAvailability extends TimeSlotDefinition {
  available: boolean;
  reason: string | null;
}

export interface AdminOverviewPayload extends North6Database {
  backups?: BackupMetadata[];
}

const ADMIN_MUTATION_HEADERS = {
  "Content-Type": "application/json",
  "X-Requested-With": "fetch",
};

async function readSafeError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return typeof data.error === "string" && data.error.length > 0 ? data.error : fallback;
  } catch {
    return fallback;
  }
}

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  const res = await fetch("/api/bootstrap");
  if (!res.ok) throw new Error("Unable to load menu and venue data right now.");
  return res.json();
}

export async function fetchSlotAvailability(
  hallId: string,
  date: string
): Promise<{ hallId: string; date: string; slots: SlotAvailability[] }> {
  const res = await fetch(
    `/api/slots/availability?hallId=${encodeURIComponent(hallId)}&date=${encodeURIComponent(date)}`
  );
  if (!res.ok) throw new Error(await readSafeError(res, "Could not check slot availability."));
  return res.json();
}

export async function fetchMyReservations(): Promise<{
  orders: RestaurantOrder[];
  bookings: BanquetBooking[];
}> {
  const res = await fetch("/api/my-reservations", { credentials: "same-origin" });
  if (!res.ok) return { orders: [], bookings: [] };
  return res.json();
}

export async function submitContactInquiry(payload: {
  name: string;
  phone: string;
  message: string;
  _hp?: string;
}): Promise<{ ok: boolean }> {
  const res = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readSafeError(res, "Could not send message. Please check your details."));
  }
  return res.json();
}

export async function createBanquetBooking(payload: {
  hallId: string;
  packageId: string;
  eventType: string;
  date: string;
  slotId: string;
  guestCount: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  _hp?: string;
  orderedMenu: { menuItemId: string; quantity: number; variantLabel?: string }[];
}): Promise<BanquetBooking> {
  const res = await fetch("/api/banquet-bookings", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readSafeError(res, "Could not complete banquet booking."));
  }
  return res.json();
}

export async function createRestaurantOrder(payload: {
  serviceType: RestaurantOrder["serviceType"];
  tableNumber?: string;
  date: string;
  slotWindow: string;
  tableGuests?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes: string;
  _hp?: string;
  items: { menuItemId: string; quantity: number; variantLabel?: string }[];
}): Promise<RestaurantOrder> {
  const res = await fetch("/api/orders", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readSafeError(res, "Could not submit order. Please check your details."));
  }
  return res.json();
}

export async function checkAdminSession(): Promise<{
  authenticated: boolean;
  username?: string;
}> {
  const res = await fetch("/api/admin/session", { credentials: "same-origin" });
  if (!res.ok) return { authenticated: false };
  return res.json();
}

export async function loginAdmin(payload: {
  username: string;
  password: string;
  _hp?: string;
}): Promise<{ ok: boolean; username?: string; error?: string }> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    return {
      ok: false,
      error: await readSafeError(res, "Sign-in failed. Please verify your credentials."),
    };
  }
  return res.json();
}

export async function logoutAdmin(): Promise<void> {
  await fetch("/api/admin/logout", {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-Requested-With": "fetch" },
  });
}

export async function fetchAdminOverview(): Promise<AdminOverviewPayload> {
  const res = await fetch("/api/admin/overview", {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Session expired. Please sign in again."));
  return res.json();
}

export async function saveAdminMenuItem(
  item: MenuItem
): Promise<{ menuItems: MenuItem[]; item: MenuItem }> {
  const res = await fetch("/api/admin/menu", {
    method: "POST",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify(item),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to save dish."));
  return res.json();
}

export async function deleteAdminMenuItem(
  id: string
): Promise<{ menuItems: MenuItem[] }> {
  const res = await fetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "X-Requested-With": "fetch" },
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to remove dish."));
  return res.json();
}

export async function updateAdminSiteContent(
  content: Partial<SiteContent>
): Promise<{ siteContent: SiteContent }> {
  const res = await fetch("/api/admin/content", {
    method: "PUT",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify(content),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to update settings."));
  return res.json();
}

export async function updateAdminBookingStatus(
  id: string,
  status: BanquetBooking["status"]
): Promise<BanquetBooking> {
  const res = await fetch(`/api/admin/banquet-bookings/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to update booking status."));
  return res.json();
}

export async function updateAdminOrderStatus(
  id: string,
  status: RestaurantOrder["status"]
): Promise<RestaurantOrder> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to update order status."));
  return res.json();
}

export async function toggleAdminBlockedSlot(payload: {
  hallId: string;
  date: string;
  slotId: string;
  reason?: string;
}) {
  const res = await fetch("/api/admin/slots/toggle-block", {
    method: "POST",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to toggle venue slot."));
  return res.json();
}

export async function runAdminBackup(): Promise<{
  backup: BackupMetadata;
  backups: BackupMetadata[];
}> {
  const res = await fetch("/api/admin/backups/run", {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-Requested-With": "fetch" },
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not create database backup."));
  return res.json();
}

export async function resetAdminDatabase(): Promise<AdminOverviewPayload> {
  const res = await fetch("/api/admin/reset", {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-Requested-With": "fetch" },
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Failed to restore dataset."));
  return res.json();
}

export interface SettledPaymentReceipt {
  ok: boolean;
  receiptId: string;
  subtotal: number;
  tipAmount: number;
  grandTotal: number;
  splitCount: number;
  perPersonAmount: number;
  paymentMethod: string;
  receiptEmail: string;
  pointsEarned: number;
  settledAt: string;
  orders: RestaurantOrder[];
}

export async function callWaiter(payload: {
  tableNumber: string;
  requestType: WaiterCall["requestType"];
  note?: string;
  _hp?: string;
}): Promise<WaiterCall> {
  const res = await fetch("/api/waiter-calls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not notify staff."));
  return res.json();
}

export async function fetchTableGames(): Promise<{ games: TableGameMatch[] }> {
  const res = await fetch("/api/table-lounge/games");
  if (!res.ok) return { games: [] };
  return res.json();
}

export async function sendTableGameAction(payload: {
  action: "create_ttt" | "join_ttt" | "move_ttt" | "trivia_score";
  matchId?: string;
  tableNumber: string;
  cellIndex?: number;
  scoreDelta?: number;
}): Promise<{ match: TableGameMatch; games: TableGameMatch[] }> {
  const res = await fetch("/api/table-lounge/games", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not update game."));
  return res.json();
}

export async function settleTableBill(payload: {
  orderIds: string[];
  paymentMethod: "UPI / Google Pay" | "Apple Pay" | "Card" | "Bank Transfer" | "Cash";
  tipAmount: number;
  splitCount: number;
  receiptEmail: string;
  _hp?: string;
}): Promise<SettledPaymentReceipt> {
  const res = await fetch("/api/payments/settle", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not complete payment."));
  return res.json();
}

export async function submitGuestReview(payload: {
  tableNumber: string;
  rating: number;
  tags: string[];
  _hp?: string;
}): Promise<{ ok: boolean; bonusPoints: number }> {
  const res = await fetch("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not submit review."));
  return res.json();
}

export async function fetchAdminFloorStatus(): Promise<{
  orders: RestaurantOrder[];
  waiterCalls: WaiterCall[];
  guestReviews: GuestReview[];
}> {
  const res = await fetch("/api/admin/floor-status", { credentials: "same-origin" });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not load floor map."));
  return res.json();
}

export async function updateAdminWaiterCallStatus(
  id: string,
  status: WaiterCall["status"]
): Promise<WaiterCall> {
  const res = await fetch(`/api/admin/waiter-calls/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: ADMIN_MUTATION_HEADERS,
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await readSafeError(res, "Could not update waiter request."));
  return res.json();
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
