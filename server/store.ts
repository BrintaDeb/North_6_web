import fs from "node:fs";
import path from "node:path";
import type {
  BanquetBooking,
  BlockedSlot,
  MenuItem,
  North6Database,
  RestaurantOrder,
  SiteContent,
} from "../shared/types";
import { CURRENT_SCHEMA_VERSION, INITIAL_DB } from "./seedData.js";

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const LOCAL_DATA_DIR = path.resolve(process.cwd(), "data");
const LOCAL_DB_PATH = path.join(LOCAL_DATA_DIR, "north6-db.json");
const DATA_DIR = IS_VERCEL ? path.join("/tmp", "north6-data") : LOCAL_DATA_DIR;
const DB_PATH = path.join(DATA_DIR, "north6-db.json");

export function getBackupDirectory(): string {
  return path.join(DATA_DIR, "backups");
}

function readInitialDiskOrSeed(): North6Database {
  const sourcePath = fs.existsSync(DB_PATH)
    ? DB_PATH
    : fs.existsSync(LOCAL_DB_PATH)
    ? LOCAL_DB_PATH
    : null;
  if (!sourcePath) return structuredClone(INITIAL_DB);
  const raw = fs.readFileSync(sourcePath, "utf-8");
  return JSON.parse(raw) as North6Database;
}

function safeWriteDbFile(payload: North6Database): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), {
      encoding: "utf-8",
      mode: 0o600,
    });
    fs.renameSync(tmpPath, DB_PATH);
    try {
      fs.chmodSync(DB_PATH, 0o600);
    } catch {
      // Ignore NTFS mode limitations
    }
  } catch {
    // Keep dbCache valid in memory if ephemeral FS rejects write
  }
}

function ensureDbFile(): North6Database {
  try {
    if (!fs.existsSync(DB_PATH) && !fs.existsSync(LOCAL_DB_PATH)) {
      const seeded = structuredClone(INITIAL_DB);
      safeWriteDbFile(seeded);
      return seeded;
    }
    const parsed = readInitialDiskOrSeed();
    if (parsed.siteContent && !parsed.siteContent.socialLinks) {
      parsed.siteContent.socialLinks = structuredClone(INITIAL_DB.siteContent.socialLinks);
    }
    if (!parsed.schemaVersion || parsed.schemaVersion < CURRENT_SCHEMA_VERSION) {
      const upgraded: North6Database = {
        ...structuredClone(INITIAL_DB),
        banquetBookings: parsed.banquetBookings?.length
          ? parsed.banquetBookings
          : INITIAL_DB.banquetBookings,
        blockedSlots: parsed.blockedSlots || [],
      };
      safeWriteDbFile(upgraded);
      return upgraded;
    }
    return parsed;
  } catch {
    const fallback = structuredClone(INITIAL_DB);
    safeWriteDbFile(fallback);
    return fallback;
  }
}

let dbCache: North6Database | null = null;

export function readDb(): North6Database {
  if (!dbCache) {
    dbCache = ensureDbFile();
  }
  return dbCache;
}

export function writeDb(next: North6Database): North6Database {
  dbCache = next;
  safeWriteDbFile(next);
  return dbCache;
}

export function resetDbToSeed(): North6Database {
  return writeDb(structuredClone(INITIAL_DB));
}

export function isSlotUnavailable(
  db: North6Database,
  hallId: string,
  date: string,
  slotId: string
): { unavailable: boolean; reason?: string } {
  const blocked = db.blockedSlots.find(
    (b) =>
      b.hallId === hallId &&
      b.date === date &&
      (b.slotId === slotId || b.slotId === "slot-fullday" || slotId === "slot-fullday")
  );
  if (blocked) {
    return { unavailable: true, reason: blocked.reason || "Blocked by Venue Administration" };
  }

  const activeBookings = db.banquetBookings.filter(
    (b) => b.hallId === hallId && b.date === date && b.status !== "Cancelled"
  );

  for (const b of activeBookings) {
    if (b.slotId === slotId) {
      return { unavailable: true, reason: "Slot Reserved" };
    }
    if (b.slotId === "slot-fullday" || slotId === "slot-fullday") {
      return { unavailable: true, reason: "Unavailable (full-day reservation)" };
    }
  }
  return { unavailable: false };
}

export function getPublicSiteContent(db: North6Database): SiteContent {
  const { whatsappWebhookUrl: _hiddenWebhook, ...publicFields } = db.siteContent;
  return publicFields;
}

export function addContactInquiry(inquiry: {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}) {
  const db = readDb();
  const prev = db.contactInquiries || [];
  writeDb({ ...db, contactInquiries: [inquiry, ...prev].slice(0, 200) });
  return inquiry;
}

export function upsertMenuItem(item: MenuItem): MenuItem[] {
  const db = readDb();
  const idx = db.menuItems.findIndex((m) => m.id === item.id);
  const nextItems = [...db.menuItems];
  if (idx >= 0) {
    nextItems[idx] = item;
  } else {
    nextItems.push(item);
  }
  nextItems.sort((a, b) => a.sortOrder - b.sortOrder);
  writeDb({ ...db, menuItems: nextItems });
  return nextItems;
}

export function deleteMenuItem(id: string): MenuItem[] {
  const db = readDb();
  const nextItems = db.menuItems.filter((m) => m.id !== id);
  writeDb({ ...db, menuItems: nextItems });
  return nextItems;
}

export function updateSiteContent(partial: Partial<SiteContent>): SiteContent {
  const db = readDb();
  const nextContent = { ...db.siteContent, ...partial };
  writeDb({ ...db, siteContent: nextContent });
  return nextContent;
}

export function addBanquetBooking(booking: BanquetBooking): BanquetBooking {
  const db = readDb();
  writeDb({ ...db, banquetBookings: [booking, ...db.banquetBookings] });
  return booking;
}

export function updateBookingStatus(
  id: string,
  status: BanquetBooking["status"]
): BanquetBooking | null {
  const db = readDb();
  const idx = db.banquetBookings.findIndex((b) => b.id === id);
  if (idx < 0) return null;
  const next = [...db.banquetBookings];
  next[idx] = { ...next[idx], status };
  writeDb({ ...db, banquetBookings: next });
  return next[idx];
}

export function addRestaurantOrder(order: RestaurantOrder): RestaurantOrder {
  const db = readDb();
  writeDb({
    ...db,
    restaurantOrders: [order, ...db.restaurantOrders].slice(0, 2500),
  });
  return order;
}

export function updateOrderStatus(
  id: string,
  status: RestaurantOrder["status"]
): RestaurantOrder | null {
  const db = readDb();
  const idx = db.restaurantOrders.findIndex((o) => o.id === id);
  if (idx < 0) return null;
  const next = [...db.restaurantOrders];
  next[idx] = { ...next[idx], status };
  writeDb({ ...db, restaurantOrders: next });
  return next[idx];
}

export function toggleBlockedSlot(block: Omit<BlockedSlot, "id">): BlockedSlot[] {
  const db = readDb();
  const existing = db.blockedSlots.find(
    (b) => b.hallId === block.hallId && b.date === block.date && b.slotId === block.slotId
  );
  let next: BlockedSlot[];
  if (existing) {
    next = db.blockedSlots.filter((b) => b.id !== existing.id);
  } else {
    next = [
      ...db.blockedSlots,
      {
        id: `blk-${Date.now()}`,
        ...block,
      },
    ];
  }
  writeDb({ ...db, blockedSlots: next });
  return next;
}
