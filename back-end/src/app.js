import cors from "cors";
import express from "express";
import { ALLOWED_ORIGINS, DB_PATH } from "./config.js";
import { initDatabase } from "./db.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createHospitalRouter } from "./routes/hospitalRoutes.js";
import { createAuthRateLimiter, securityHeaders } from "./middleware/security.js";
import { seedDatabase } from "./seed.js";

export function createApp({ dbPath = DB_PATH } = {}) {
  const db = initDatabase(dbPath);
  seedDatabase(db);

  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use(
    cors({
      origin: ALLOWED_ORIGINS,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "medaxis-hospital-backend",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", createAuthRateLimiter(), createAuthRouter(db));
  app.use("/api", createHospitalRouter(db));

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: "API route not found." });
  });

  app.use((err, _req, res, _next) => {
    console.error("[MedAxis Backend Error]", err);
    const status = Number(err.status || err.statusCode) || 500;
    const message = status >= 500 ? "Internal server error." : err.message;
    res.status(status).json({ ok: false, error: message });
  });

  return { app, db };
}
