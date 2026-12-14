import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const PORT = Number(process.env.PORT) || 4000;
export const JWT_SECRET =
  process.env.JWT_SECRET || "medaxis-hospital-dev-secret-change-in-production";
export const DB_PATH =
  process.env.DB_PATH || path.resolve(__dirname, "../data/medaxis.sqlite");
export const ALLOWED_ORIGINS = (
  process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
