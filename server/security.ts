import helmet from "helmet";
import type express from "express";
import net from "node:net";

interface RateBucket {
  count: number;
  resetAt: number;
}

const apiBuckets = new Map<string, RateBucket>();
const writeBuckets = new Map<string, RateBucket>();
const loginBuckets = new Map<string, { failures: number; lockedUntil: number; resetAt: number }>();

export function getClientIp(req: express.Request): string {
  const forwarded = req.header("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.ip || "unknown";
}

function checkBucket(
  map: Map<string, RateBucket>,
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = map.get(key);
  if (!entry || now > entry.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function apiRateLimiter(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const ip = getClientIp(req);
  const status = checkBucket(apiBuckets, ip, 180, 60 * 1000);
  if (!status.allowed) {
    res.setHeader("Retry-After", String(status.retryAfterSec));
    res.status(429).json({ error: "Too many requests. Please slow down." });
    return;
  }
  next();
}

export function writeRateLimiter(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const ip = getClientIp(req);
  const status = checkBucket(writeBuckets, ip, 25, 10 * 60 * 1000);
  if (!status.allowed) {
    res.setHeader("Retry-After", String(status.retryAfterSec));
    res.status(429).json({ error: "Too many submissions from this network. Please wait a few minutes." });
    return;
  }
  next();
}

export function checkLoginRateLimit(
  req: express.Request,
  username: string
): { allowed: boolean; retryAfterSec: number; failuresSoFar: number } {
  const now = Date.now();
  const key = `${getClientIp(req)}::${username.toLowerCase()}`;
  const entry = loginBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0, failuresSoFar: 0 };
  }
  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
      failuresSoFar: entry.failures,
    };
  }
  return { allowed: true, retryAfterSec: 0, failuresSoFar: entry.failures };
}

export function recordLoginFailure(req: express.Request, username: string): void {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const key = `${getClientIp(req)}::${username.toLowerCase()}`;
  const existing = loginBuckets.get(key);
  if (!existing || now > existing.resetAt) {
    loginBuckets.set(key, { failures: 1, lockedUntil: 0, resetAt: now + windowMs });
    return;
  }
  existing.failures += 1;
  // Lock out after 5 consecutive failures for 15 minutes to stop credential stuffing & bots
  if (existing.failures >= 5) {
    existing.lockedUntil = now + windowMs;
  }
}

export function clearLoginFailures(req: express.Request, username: string): void {
  const key = `${getClientIp(req)}::${username.toLowerCase()}`;
  loginBuckets.delete(key);
}

export function resetAllRateLimitersForTest(): void {
  apiBuckets.clear();
  writeBuckets.clear();
  loginBuckets.clear();
}

export function isBotHoneypotTriggered(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const record = body as Record<string, unknown>;
  const hp = record._hp ?? record.website ?? record.companyFax;
  return typeof hp === "string" && hp.trim().length > 0;
}

export function isSafePublicHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "::1"
    ) {
      return false;
    }
    if (net.isIPv4(host)) {
      const parts = host.split(".").map(Number);
      if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return false;
      if (parts[0] === 169 && parts[1] === 254) return false;
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return false;
      if (parts[0] === 192 && parts[1] === 168) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function ensureHttpsMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const isProdLike = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const proto = req.header("x-forwarded-proto");
  if (isProdLike && proto === "http" && req.header("host")) {
    res.redirect(301, `https://${req.header("host")}${req.originalUrl}`);
    return;
  }
  next();
}

export function createSecurityHeadersMiddleware(): express.RequestHandler {
  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: isProd ? ["'self'"] : ["'self'", "ws:", "wss:"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        ...(isProd ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: isProd
      ? { maxAge: 63072000, includeSubDomains: true, preload: true }
      : false,
    crossOriginEmbedderPolicy: false,
  });
}
