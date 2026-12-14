const WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 12;

/** Adds a small set of browser security headers without changing API payloads. */
export function securityHeaders(_req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  next();
}

/** Limits repeated credential attempts per client while keeping tests isolated per app. */
export function createAuthRateLimiter({ windowMs = WINDOW_MS, max = MAX_AUTH_ATTEMPTS } = {}) {
  const attempts = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const current = attempts.get(key);
    const entry = !current || now - current.startedAt >= windowMs
      ? { startedAt: now, count: 0 }
      : current;

    entry.count += 1;
    attempts.set(key, entry);

    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((windowMs - (now - entry.startedAt)) / 1000)));
      return res.status(429).json({ ok: false, error: "Too many sign-in attempts. Please try again later." });
    }

    return next();
  };
}
