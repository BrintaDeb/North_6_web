import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { BackupMetadata, North6Database } from "../shared/types";
import { getBackupDirectory, readDb } from "./store.js";

const MAX_BACKUPS_TO_KEEP = 14;
let backupIntervalStarted = false;

interface BackupEnvelope {
  backupDate: string;
  createdAt: string;
  checksumSha256: string;
  schemaVersion: number;
  counts: {
    menuItems: number;
    banquetBookings: number;
    restaurantOrders: number;
    blockedSlots: number;
    contactInquiries: number;
  };
  data: North6Database;
}

function ensureBackupDir(): string {
  const dir = getBackupDirectory();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  return dir;
}

export function buildSignedSnapshot(db: North6Database): BackupEnvelope {
  const createdAt = new Date().toISOString();
  const backupDate = createdAt.slice(0, 10);
  const serialized = JSON.stringify(db);
  const checksumSha256 = crypto.createHash("sha256").update(serialized).digest("hex");
  return {
    backupDate,
    createdAt,
    checksumSha256,
    schemaVersion: db.schemaVersion,
    counts: {
      menuItems: db.menuItems.length,
      banquetBookings: db.banquetBookings.length,
      restaurantOrders: db.restaurantOrders.length,
      blockedSlots: db.blockedSlots.length,
      contactInquiries: db.contactInquiries?.length || 0,
    },
    data: db,
  };
}

export function createDailyBackup(forceNew = false): BackupMetadata {
  const db = readDb();
  const snapshot = buildSignedSnapshot(db);
  const dir = ensureBackupDir();
  const filename = forceNew
    ? `north6-backup-${snapshot.backupDate}-${Date.now()}.json`
    : `north6-backup-${snapshot.backupDate}.json`;
  const target = path.join(dir, filename);
  const tmpTarget = `${target}.tmp`;
  const json = JSON.stringify(snapshot, null, 2);

  fs.writeFileSync(tmpTarget, json, { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpTarget, target);
  try {
    fs.chmodSync(target, 0o600);
  } catch {
    // Windows NTFS ignores POSIX mode bits cleanly
  }

  pruneOldBackups(dir);

  return {
    filename,
    createdAt: snapshot.createdAt,
    checksumSha256: snapshot.checksumSha256,
    sizeBytes: Buffer.byteLength(json, "utf-8"),
  };
}

function pruneOldBackups(dir: string): void {
  try {
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith("north6-backup-") && f.endsWith(".json"))
      .sort()
      .reverse();
    for (const stale of files.slice(MAX_BACKUPS_TO_KEEP)) {
      fs.unlinkSync(path.join(dir, stale));
    }
  } catch {
    // Ignore prune issues on read-restricted filesystems
  }
}

export function listDailyBackups(): BackupMetadata[] {
  const dir = ensureBackupDir();
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => f.startsWith("north6-backup-") && f.endsWith(".json"))
      .sort()
      .reverse()
      .map((filename) => {
        const full = path.join(dir, filename);
        const stat = fs.statSync(full);
        const parsed = JSON.parse(fs.readFileSync(full, "utf-8")) as Partial<BackupEnvelope>;
        return {
          filename,
          createdAt: parsed.createdAt || stat.mtime.toISOString(),
          checksumSha256: parsed.checksumSha256 || "",
          sizeBytes: stat.size,
        };
      });
  } catch {
    return [];
  }
}

export function startDailyBackupScheduler(): void {
  if (backupIntervalStarted || process.env.VERCEL) return;
  backupIntervalStarted = true;

  const ensureToday = () => {
    try {
      const todayFile = `north6-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const existing = listDailyBackups();
      if (!existing.some((b) => b.filename === todayFile)) {
        createDailyBackup(false);
      }
    } catch {
      // Do not crash runtime on background backup attempt
    }
  };

  ensureToday();
  // Check once every 24 hours automatically without keeping Node alive during exit
  setInterval(ensureToday, 24 * 60 * 60 * 1000).unref();
}
