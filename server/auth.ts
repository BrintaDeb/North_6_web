import crypto from "node:crypto";
import type express from "express";

const ADMIN_SESSION_COOKIE = "n6_admin_session";
const GUEST_RECEIPT_COOKIE = "n6_guest_receipts";
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const GUEST_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Lazily resolved secret: from env, or ephemeral CSPRNG secret (tokens reset on restart if unset)
let cachedEphemeralSecret: string | null = null;
function getSigningSecret(): string {
  const envSecret = process.env.NORTH6_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }
  if (!cachedEphemeralSecret) {
    cachedEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return cachedEphemeralSecret;
}

// Cache optional plain-env hash in memory once so plaintext is never compared directly
let runtimeHashedPasswordCache: { source: string; hash: string } | null = null;
function getConfiguredAdminCredentials(): { username: string; passwordHash: string } | null {
  const username = (process.env.NORTH6_ADMIN_USER || "north6_admin").trim();
  const envHash = process.env.NORTH6_ADMIN_PASSWORD_HASH?.trim();
  if (envHash && envHash.startsWith("scrypt$")) {
    return { username, passwordHash: envHash };
  }
  const envPlain = process.env.NORTH6_ADMIN_PASSWORD?.trim();
  if (envPlain && envPlain.length >= 8) {
    if (!runtimeHashedPasswordCache || runtimeHashedPasswordCache.source !== envPlain) {
      runtimeHashedPasswordCache = {
        source: envPlain,
        hash: hashPassword(envPlain),
      };
    }
    return { username, passwordHash: runtimeHashedPasswordCache.hash };
  }
  return null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  try {
    const expected = Buffer.from(hexKey, "hex");
    const actual = crypto.scryptSync(password, salt, expected.length, { N: 16384, r: 8, p: 1 });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function isAdminAuthConfigured(): boolean {
  return getConfiguredAdminCredentials() !== null;
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const creds = getConfiguredAdminCredentials();
  if (!creds) return false;
  const uBuf = Buffer.from(username.trim(), "utf-8");
  const eBuf = Buffer.from(creds.username, "utf-8");
  // Fixed dummy check if username lengths differ so timing remains uniform
  const paddedLen = Math.max(uBuf.length, eBuf.length, 1);
  const uPad = Buffer.alloc(paddedLen);
  const ePad = Buffer.alloc(paddedLen);
  uBuf.copy(uPad);
  eBuf.copy(ePad);
  const userMatches = uBuf.length === eBuf.length && crypto.timingSafeEqual(uPad, ePad);
  const passMatches = verifyPassword(password, creds.passwordHash);
  return userMatches && passMatches;
}

function signPayload(payloadObj: object): string {
  const body = Buffer.from(JSON.stringify(payloadObj), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

function verifySignedPayload<T>(token: string | undefined): T | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const body = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(body)
    .digest("base64url");
  const a = Buffer.from(providedSig, "utf-8");
  const b = Buffer.from(expectedSig, "utf-8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf-8")) as T;
  } catch {
    return null;
  }
}

export function parseCookies(req: express.Request): Record<string, string> {
  const raw = req.header("cookie");
  if (!raw) return {};
  const result: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = decodeURIComponent(part.slice(eq + 1).trim());
    result[key] = val;
  }
  return result;
}

export function isHttpsRequest(req: express.Request): boolean {
  return (
    req.secure ||
    req.header("x-forwarded-proto") === "https" ||
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === "production"
  );
}

function buildCookieString(
  name: string,
  value: string,
  maxAgeSec: number,
  secure: boolean
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function appendSetCookie(res: express.Response, cookieLine: string) {
  const prev = res.getHeader("Set-Cookie");
  if (!prev) {
    res.setHeader("Set-Cookie", cookieLine);
  } else if (Array.isArray(prev)) {
    res.setHeader("Set-Cookie", [...prev, cookieLine]);
  } else {
    res.setHeader("Set-Cookie", [String(prev), cookieLine]);
  }
}

interface AdminSessionData {
  sub: string;
  role: "admin";
  exp: number;
  jti: string;
}

export function issueAdminSessionCookie(
  req: express.Request,
  res: express.Response,
  username: string
): void {
  const payload: AdminSessionData = {
    sub: username,
    role: "admin",
    exp: Date.now() + ADMIN_SESSION_TTL_MS,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const token = signPayload(payload);
  appendSetCookie(
    res,
    buildCookieString(
      ADMIN_SESSION_COOKIE,
      token,
      Math.floor(ADMIN_SESSION_TTL_MS / 1000),
      isHttpsRequest(req)
    )
  );
}

export function clearAdminSessionCookie(req: express.Request, res: express.Response): void {
  appendSetCookie(
    res,
    buildCookieString(ADMIN_SESSION_COOKIE, "", 0, isHttpsRequest(req))
  );
}

export function getAuthenticatedAdmin(req: express.Request): AdminSessionData | null {
  const cookies = parseCookies(req);
  const data = verifySignedPayload<AdminSessionData>(cookies[ADMIN_SESSION_COOKIE]);
  if (!data || data.role !== "admin" || typeof data.exp !== "number") return null;
  if (Date.now() > data.exp) return null;
  return data;
}

export function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const session = getAuthenticatedAdmin(req);
  if (!session) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  // CSRF check on mutating requests: ensure same-origin or explicit non-simple header
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.header("origin");
    const host = req.header("host");
    const xrw = req.header("x-requested-with");
    const originMatches =
      origin && host
        ? origin === `https://${host}` || origin === `http://${host}`
        : false;
    if (!originMatches && xrw !== "fetch") {
      res.status(403).json({ error: "Request origin verification failed." });
      return;
    }
  }

  next();
}

interface GuestReceiptsPayload {
  orderIds: string[];
  bookingIds: string[];
  exp: number;
}

export function getGuestScopedIds(req: express.Request): {
  orderIds: string[];
  bookingIds: string[];
} {
  const cookies = parseCookies(req);
  const data = verifySignedPayload<GuestReceiptsPayload>(cookies[GUEST_RECEIPT_COOKIE]);
  if (!data || Date.now() > data.exp) {
    return { orderIds: [], bookingIds: [] };
  }
  return {
    orderIds: Array.isArray(data.orderIds) ? data.orderIds.slice(0, 30) : [],
    bookingIds: Array.isArray(data.bookingIds) ? data.bookingIds.slice(0, 30) : [],
  };
}

export function grantGuestReceiptAccess(
  req: express.Request,
  res: express.Response,
  grant: { orderId?: string; bookingId?: string }
): void {
  const current = getGuestScopedIds(req);
  const orderIds = grant.orderId
    ? [grant.orderId, ...current.orderIds.filter((x) => x !== grant.orderId)].slice(0, 25)
    : current.orderIds;
  const bookingIds = grant.bookingId
    ? [grant.bookingId, ...current.bookingIds.filter((x) => x !== grant.bookingId)].slice(0, 25)
    : current.bookingIds;

  const token = signPayload({
    orderIds,
    bookingIds,
    exp: Date.now() + GUEST_COOKIE_TTL_MS,
  } satisfies GuestReceiptsPayload);

  appendSetCookie(
    res,
    buildCookieString(
      GUEST_RECEIPT_COOKIE,
      token,
      Math.floor(GUEST_COOKIE_TTL_MS / 1000),
      isHttpsRequest(req)
    )
  );
}
