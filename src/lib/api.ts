import type {
  BanquetBooking,
  BanquetHall,
  BanquetPackage,
  MenuItem,
  North6Database,
  RestaurantOrder,
  SiteContent,
  TimeSlotDefinition,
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

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  const res = await fetch("/api/bootstrap");
  if (!res.ok) throw new Error("Failed to load NORTH 6 data");
  return res.json();
}

export async function fetchSlotAvailability(
  hallId: string,
  date: string
): Promise<{ hallId: string; date: string; slots: SlotAvailability[] }> {
  const res = await fetch(
    `/api/slots/availability?hallId=${encodeURIComponent(hallId)}&date=${encodeURIComponent(date)}`
  );
  if (!res.ok) throw new Error("Failed to check slot availability");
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
  orderedMenu: { menuItemId: string; quantity: number; variantLabel?: string }[];
}): Promise<BanquetBooking> {
  const res = await fetch("/api/banquet-bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not complete banquet booking");
  return data;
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
  items: { menuItemId: string; quantity: number; variantLabel?: string }[];
}): Promise<RestaurantOrder> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not place order");
  return data;
}

export async function verifyAdminPasscode(passcode: string): Promise<boolean> {
  const res = await fetch("/api/admin/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passcode }),
  });
  return res.ok;
}

export async function fetchAdminOverview(passcode: string): Promise<North6Database> {
  const res = await fetch("/api/admin/overview", {
    headers: { "x-admin-passcode": passcode },
  });
  if (!res.ok) throw new Error("Unauthorized");
  return res.json();
}

export async function saveAdminMenuItem(
  passcode: string,
  item: MenuItem
): Promise<{ menuItems: MenuItem[]; item: MenuItem }> {
  const res = await fetch("/api/admin/menu", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify(item),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to save dish");
  return data;
}

export async function deleteAdminMenuItem(
  passcode: string,
  id: string
): Promise<{ menuItems: MenuItem[] }> {
  const res = await fetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "x-admin-passcode": passcode },
  });
  if (!res.ok) throw new Error("Failed to delete dish");
  return res.json();
}

export async function updateAdminSiteContent(
  passcode: string,
  content: Partial<SiteContent>
): Promise<{ siteContent: SiteContent }> {
  const res = await fetch("/api/admin/content", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify(content),
  });
  if (!res.ok) throw new Error("Failed to update site copy");
  return res.json();
}

export async function updateAdminBookingStatus(
  passcode: string,
  id: string,
  status: BanquetBooking["status"]
): Promise<BanquetBooking> {
  const res = await fetch(`/api/admin/banquet-bookings/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update booking");
  return res.json();
}

export async function updateAdminOrderStatus(
  passcode: string,
  id: string,
  status: RestaurantOrder["status"]
): Promise<RestaurantOrder> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update order");
  return res.json();
}

export async function toggleAdminBlockedSlot(
  passcode: string,
  payload: { hallId: string; date: string; slotId: string; reason?: string }
) {
  const res = await fetch("/api/admin/slots/toggle-block", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to toggle slot block");
  return res.json();
}

export async function resetAdminDatabase(passcode: string): Promise<North6Database> {
  const res = await fetch("/api/admin/reset", {
    method: "POST",
    headers: { "x-admin-passcode": passcode },
  });
  if (!res.ok) throw new Error("Failed to reset data");
  return res.json();
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
