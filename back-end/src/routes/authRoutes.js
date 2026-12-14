import { Router } from "express";
import { authenticateToken } from "../middleware/auth.js";
import { signAuthToken } from "../security.js";
import {
  authenticatePatient,
  authenticateStaff,
  getPatientAccountByMrn,
  getStaffPortalSnapshot,
  registerNewPatient,
} from "../store.js";

export function createAuthRouter(db) {
  const router = Router();

  router.post("/patient/login", (req, res) => {
    const result = authenticatePatient(db, req.body || {});
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    const token = signAuthToken({
      role: "patient",
      mrn: result.account.patient.mrn,
      name: result.account.patient.fullName,
    });
    return res.json({
      ok: true,
      token,
      role: "patient",
      account: result.account,
    });
  });

  router.post("/patient/register", (req, res) => {
    const result = registerNewPatient(db, req.body || {});
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    const token = signAuthToken({
      role: "patient",
      mrn: result.account.patient.mrn,
      name: result.account.patient.fullName,
    });
    return res.status(201).json({
      ok: true,
      token,
      role: "patient",
      account: result.account,
    });
  });

  router.post("/staff/login", (req, res) => {
    const result = authenticateStaff(db, req.body || {});
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    const token = signAuthToken({
      role: result.staff.role,
      staffId: result.staff.staffId,
      doctorId: result.staff.doctorId || null,
      name: result.staff.name,
    });
    const snapshot = getStaffPortalSnapshot(db, result.staff.staffId);
    return res.json({
      ok: true,
      token,
      role: result.staff.role,
      staffUser: result.staff,
      snapshot,
    });
  });

  router.get("/me", authenticateToken, (req, res) => {
    if (req.user.role === "patient") {
      const account = getPatientAccountByMrn(db, req.user.mrn);
      if (!account) {
        return res.status(404).json({ ok: false, error: "Patient account not found." });
      }
      return res.json({ ok: true, role: "patient", account });
    }
    const snapshot = getStaffPortalSnapshot(db, req.user.staffId);
    if (!snapshot) {
      return res.status(404).json({ ok: false, error: "Staff account not found." });
    }
    return res.json({
      ok: true,
      role: req.user.role,
      staffUser: snapshot.staffUser,
      snapshot,
    });
  });

  return router;
}
