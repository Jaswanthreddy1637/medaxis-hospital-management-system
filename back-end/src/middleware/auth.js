import { verifyAuthToken } from "../security.js";

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice(7).trim();
}

export function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  req.user = token ? verifyAuthToken(token) : null;
  next();
}

export function authenticateToken(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ ok: false, error: "Authentication token required." });
  }
  const decoded = verifyAuthToken(token);
  if (!decoded) {
    return res.status(401).json({ ok: false, error: "Invalid or expired session token." });
  }
  req.user = decoded;
  return next();
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ ok: false, error: "Authentication required." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        ok: false,
        error: `Access denied for role "${req.user.role}".`,
      });
    }
    return next();
  };
}
