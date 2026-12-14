import { Router } from "express";
import { optionalAuth, requireRoles } from "../middleware/auth.js";
import { hashPassword } from "../security.js";
import {
  appendAudit,
  createPatientAppointment,
  generateTokenForDept,
  getDepartments,
  getDoctorSlots,
  getPatientAccountByMrn,
  getPublicBootstrap,
  getSpecialists,
  getStaffPortalSnapshot,
  reviewLeaveRequestInDb,
} from "../store.js";

function nowStamp() {
  const clock = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `2026-12-10 ${clock}`;
}

export function createHospitalRouter(db) {
  const router = Router();
  router.use(optionalAuth);

  // Public bootstrap (optionally includes authenticated patient/staff snapshot)
  router.get("/bootstrap", (req, res) => {
    const publicData = getPublicBootstrap(db);
    if (!req.user) {
      return res.json({ ok: true, authenticated: false, ...publicData });
    }
    if (req.user.role === "patient") {
      const account = getPatientAccountByMrn(db, req.user.mrn);
      return res.json({
        ok: true,
        authenticated: Boolean(account),
        role: "patient",
        account,
        ...publicData,
      });
    }
    const snapshot = getStaffPortalSnapshot(db, req.user.staffId);
    return res.json({
      ok: true,
      authenticated: Boolean(snapshot),
      role: req.user.role,
      ...snapshot,
    });
  });

  // ───────────────────────────── PATIENT PORTAL ─────────────────────────────
  router.post("/patient/appointments", requireRoles("patient"), (req, res) => {
    const result = createPatientAppointment(db, req.user.mrn, req.body || {});
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.status(201).json(result);
  });

  router.patch("/patient/appointments/:id/cancel", requireRoles("patient", "receptionist"), (req, res) => {
    const mrn = req.user.role === "receptionist" ? req.body?.patientMrn : req.user.mrn;
    const apt = db
      .prepare("SELECT * FROM appointments WHERE id = ? AND patient_mrn = ?")
      .get(req.params.id, mrn);
    if (!apt) return res.status(404).json({ ok: false, error: "Appointment not found." });

    db.prepare("UPDATE appointments SET status = 'CANCELLED' WHERE id = ?").run(apt.id);
    if (apt.doctor_id && apt.time) {
      db.prepare(`
        INSERT INTO doctor_slot_overrides (doctor_id, slot_time, available)
        VALUES (?, ?, 1)
        ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = 1
      `).run(apt.doctor_id, apt.time);
    }
    return res.json({ ok: true, account: getPatientAccountByMrn(db, mrn) });
  });

  router.patch("/patient/appointments/:id/reschedule", requireRoles("patient", "receptionist"), (req, res) => {
    const mrn = req.user.role === "receptionist" ? req.body?.patientMrn : req.user.mrn;
    const apt = db
      .prepare("SELECT * FROM appointments WHERE id = ? AND patient_mrn = ?")
      .get(req.params.id, mrn);
    if (!apt) return res.status(404).json({ ok: false, error: "Appointment not found." });

    const nextDate = req.body?.date || apt.date;
    const nextTime = req.body?.time || apt.time;
    db.prepare("UPDATE appointments SET date = ?, time = ? WHERE id = ?").run(nextDate, nextTime, apt.id);
    return res.json({ ok: true, account: getPatientAccountByMrn(db, mrn) });
  });

  router.patch("/patient/profile", requireRoles("patient"), (req, res) => {
    const { phone, allergies, emergencyContact } = req.body || {};
    db.prepare(`
      UPDATE patients
      SET phone = COALESCE(NULLIF(?, ''), phone),
          allergies = COALESCE(NULLIF(?, ''), allergies),
          emergency_contact = COALESCE(?, emergency_contact)
      WHERE mrn = ?
    `).run(
      String(phone || "").trim(),
      String(allergies || "").trim(),
      emergencyContact !== undefined ? String(emergencyContact).trim() : null,
      req.user.mrn,
    );
    return res.json({ ok: true, account: getPatientAccountByMrn(db, req.user.mrn) });
  });

  router.post("/patient/prescriptions/:id/refill", requireRoles("patient"), (req, res) => {
    const rx = db
      .prepare("SELECT * FROM prescriptions WHERE id = ? AND patient_mrn = ?")
      .get(req.params.id, req.user.mrn);
    if (!rx) return res.status(404).json({ ok: false, error: "Prescription not found." });
    if (rx.refills_remaining <= 0) {
      return res.status(400).json({ ok: false, error: "No refills remaining on this prescription." });
    }

    const fee = rx.dispense_fee > 0 ? rx.dispense_fee : 180;
    db.exec("BEGIN");
    try {
      db.prepare(`
        UPDATE prescriptions
        SET refills_remaining = refills_remaining - 1,
            refill_status = 'REFILL_QUEUED',
            dispense_status = 'REFILL_QUEUED',
            is_dispense_paid = 0
        WHERE id = ?
      `).run(rx.id);
      db.prepare(`
        INSERT INTO invoices (id, patient_mrn, date, category, description, counter, amount, status, linked_order_id)
        VALUES (?, ?, '2026-12-10', 'PHARMACY', ?, 'Hospital Pharmacy POS', ?, 'UNPAID', ?)
      `).run(`INV-RF-${Date.now() % 100000}`, req.user.mrn, `Pharmacy Direct Refill — ${rx.diagnosis}`, fee, rx.id);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
    return res.json({ ok: true, account: getPatientAccountByMrn(db, req.user.mrn) });
  });

  // ───────────────────────────── RECEPTIONIST DESK ─────────────────────────────
  router.post("/reception/checkin", requireRoles("receptionist"), (req, res) => {
    const { patientMrn, appointmentId } = req.body || {};
    const apt = db
      .prepare("SELECT * FROM appointments WHERE id = ? AND patient_mrn = ?")
      .get(appointmentId, patientMrn);
    const patient = db.prepare("SELECT * FROM patients WHERE mrn = ?").get(patientMrn);
    if (!apt || !patient) {
      return res.status(404).json({ ok: false, error: "Appointment or patient not found." });
    }

    const token = apt.token || generateTokenForDept(db, apt.department_id);
    const queueId = `q-${Date.now() % 100000}`;
    const clock = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    db.exec("BEGIN");
    try {
      db.prepare("UPDATE appointments SET status = 'CHECKED_IN', token = ? WHERE id = ?").run(token, apt.id);
      db.prepare(`
        INSERT INTO hospital_queue (id, appointment_id, token, patient_mrn, patient_name, age_gender, blood_group, department_id, department_name, doctor_id, doctor_name, room, priority, triage_status, stage, needs_doctor_assignment, visit_type, chief_complaint, allergies, checked_in_at, wait_minutes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'AWAITING_TRIAGE', 'Waiting at Nurse Triage Desk', ?, ?, ?, ?, ?, 12)
      `).run(
        queueId,
        apt.id,
        token,
        patient.mrn,
        patient.full_name,
        `Adult • ${patient.gender}`,
        patient.blood_group,
        apt.department_id,
        apt.department_name,
        apt.doctor_id,
        apt.doctor_name,
        apt.room,
        apt.needs_doctor_assignment,
        apt.visit_type,
        apt.chief_complaint,
        patient.allergies,
        clock,
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return res.json({
      ok: true,
      token,
      queueId,
      snapshot: getStaffPortalSnapshot(db, req.user.staffId),
    });
  });

  router.post("/reception/walkin", requireRoles("receptionist"), (req, res) => {
    const {
      existingMrn,
      fullName,
      phone,
      email,
      dob,
      gender,
      bloodGroup,
      doctorId,
      visitMode,
      chiefComplaint,
    } = req.body || {};

    let mrn = existingMrn;
    if (!mrn) {
      if (!fullName || !phone) {
        return res.status(400).json({ ok: false, error: "Full name and phone are required for new walk-in MRN." });
      }
      mrn = `MRN-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      db.prepare(`
        INSERT INTO patients (mrn, full_name, phone, email, password_hash, dob, gender, blood_group, allergies, emergency_contact, has_emergency_debt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'None listed', '', 0)
      `).run(
        mrn,
        String(fullName).trim(),
        String(phone).trim(),
        String(email || `${mrn.toLowerCase()}@walkin.medaxis`).trim(),
        hashPassword("Patient@123"),
        dob || "1995-01-01",
        gender || "Female",
        bloodGroup || "O+",
      );
    }

    const patient = db.prepare("SELECT * FROM patients WHERE mrn = ?").get(mrn);
    if (!patient) return res.status(404).json({ ok: false, error: "Patient not found." });

    const isTriage = visitMode === "triage" || !doctorId;
    const spec = isTriage ? null : getSpecialists(db).find((s) => s.id === doctorId);
    const token = generateTokenForDept(db, spec?.departmentId);
    const aptId = `apt-${Date.now() % 100000}`;
    const qId = `q-${Date.now() % 100000}`;
    const fee = isTriage ? 500 : spec?.fee || 600;
    const clock = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    db.exec("BEGIN");
    try {
      db.prepare(`
        INSERT INTO appointments (id, patient_mrn, doctor_id, doctor_name, department_id, department_name, room, date, time, visit_type, status, token, chief_complaint, needs_doctor_assignment, fee, consultation_paid)
        VALUES (?, ?, ?, ?, ?, ?, ?, '2026-12-10', ?, 'WALK_IN', 'CHECKED_IN', ?, ?, ?, ?, 0)
      `).run(
        aptId,
        mrn,
        spec?.id || null,
        spec?.name || "Triage Nurse Will Assign",
        spec?.departmentId || null,
        spec?.departmentName || "General Symptom Triage",
        spec?.room || "Triage Desk A",
        clock,
        token,
        chiefComplaint || "Walk-in OPD Visit",
        isTriage ? 1 : 0,
        fee,
      );
      db.prepare(`
        INSERT INTO hospital_queue (id, appointment_id, token, patient_mrn, patient_name, age_gender, blood_group, department_id, department_name, doctor_id, doctor_name, room, priority, triage_status, stage, needs_doctor_assignment, visit_type, chief_complaint, allergies, checked_in_at, wait_minutes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'AWAITING_TRIAGE', 'Waiting at Nurse Triage Desk', ?, 'WALK_IN', ?, ?, ?, 10)
      `).run(
        qId,
        aptId,
        token,
        mrn,
        patient.full_name,
        `Adult • ${patient.gender}`,
        patient.blood_group,
        spec?.departmentId || null,
        spec?.departmentName || "General Symptom Triage",
        spec?.id || null,
        spec?.name || "Pending Nurse Assignment",
        spec?.room || "Triage Desk A",
        isTriage ? 1 : 0,
        chiefComplaint || "Walk-in OPD Visit",
        patient.allergies,
        clock,
      );
      db.prepare(`
        INSERT INTO invoices (id, patient_mrn, date, category, description, counter, amount, status, linked_order_id)
        VALUES (?, ?, '2026-12-10', 'CONSULTATION', ?, 'Front Desk Reception', ?, 'UNPAID', ?)
      `).run(`INV-WI-${Date.now() % 100000}`, mrn, `Walk-In OPD — ${spec?.name || "General Triage"}`, fee, aptId);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return res.status(201).json({
      ok: true,
      mrn,
      token,
      snapshot: getStaffPortalSnapshot(db, req.user.staffId),
    });
  });

  router.post("/reception/billing/pay", requireRoles("receptionist"), (req, res) => {
    const { patientMrn, invoiceId, method = "UPI", bundleAllDesk = false } = req.body || {};
    const targetInvoices = bundleAllDesk
      ? db
          .prepare("SELECT * FROM invoices WHERE patient_mrn = ? AND status = 'UNPAID' AND category IN ('CONSULTATION', 'LAB')")
          .all(patientMrn)
      : db
          .prepare("SELECT * FROM invoices WHERE id = ? AND patient_mrn = ? AND status = 'UNPAID'")
          .all(invoiceId, patientMrn);

    if (targetInvoices.length === 0) {
      return res.status(404).json({ ok: false, error: "No matching unpaid reception bills found." });
    }

    db.exec("BEGIN");
    try {
      for (const inv of targetInvoices) {
        db.prepare("UPDATE invoices SET status = 'PAID', paid_method = ?, paid_date = '2026-12-10' WHERE id = ?").run(method, inv.id);
        if (inv.category === "LAB" && inv.linked_order_id) {
          db.prepare("UPDATE lab_orders SET is_paid = 1, status = 'READY_FOR_SAMPLE' WHERE id = ? AND status = 'AWAITING_PAYMENT'").run(inv.linked_order_id);
        }
        if (inv.category === "CONSULTATION" && inv.linked_order_id) {
          db.prepare("UPDATE appointments SET consultation_paid = 1 WHERE id = ?").run(inv.linked_order_id);
        }
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return res.json({
      ok: true,
      paidCount: targetInvoices.length,
      snapshot: getStaffPortalSnapshot(db, req.user.staffId),
    });
  });

  router.patch("/reception/patients/:mrn", requireRoles("receptionist"), (req, res) => {
    const { fullName, phone, allergies, emergencyContact } = req.body || {};
    db.prepare(`
      UPDATE patients
      SET full_name = COALESCE(NULLIF(?, ''), full_name),
          phone = COALESCE(NULLIF(?, ''), phone),
          allergies = COALESCE(NULLIF(?, ''), allergies),
          emergency_contact = COALESCE(?, emergency_contact)
      WHERE mrn = ?
    `).run(
      String(fullName || "").trim(),
      String(phone || "").trim(),
      String(allergies || "").trim(),
      emergencyContact !== undefined ? String(emergencyContact).trim() : null,
      req.params.mrn,
    );
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  // ───────────────────────────── TRIAGE NURSE ─────────────────────────────
  router.post("/nurse/triage", requireRoles("nurse"), (req, res) => {
    const { queueId, bp, heartRate, tempC, spo2, weightKg, painScore, allergies, notes, priority, assignedDoctorId } = req.body || {};
    const entry = db.prepare("SELECT * FROM hospital_queue WHERE id = ?").get(queueId);
    if (!entry) return res.status(404).json({ ok: false, error: "Queue entry not found." });

    const doc = assignedDoctorId
      ? getSpecialists(db).find((s) => s.id === assignedDoctorId)
      : entry.doctor_id
        ? getSpecialists(db).find((s) => s.id === entry.doctor_id)
        : null;
    if (!doc) return res.status(400).json({ ok: false, error: "Assign a Specialist Doctor before saving vitals." });

    const staffRow = db.prepare("SELECT name FROM staff_accounts WHERE staff_id = ?").get(req.user.staffId);
    const nurseName = staffRow?.name || "Triage Nurse";
    const stamp = nowStamp();
    const vitalsObj = { bp, heartRate, tempC, spo2, weightKg, painScore };
    const nextPriority = priority || "STANDARD";
    const nextStage = `Triage Cleared • Ready for ${doc.name}`;

    db.exec("BEGIN");
    try {
      db.prepare(`
        UPDATE hospital_queue
        SET triage_status = 'READY_FOR_DOCTOR',
            priority = ?,
            doctor_id = ?,
            doctor_name = ?,
            department_id = ?,
            department_name = ?,
            room = ?,
            needs_doctor_assignment = 0,
            allergies = COALESCE(NULLIF(?, ''), allergies),
            stage = ?,
            latest_vitals_json = ?
        WHERE id = ?
      `).run(
        nextPriority,
        doc.id,
        doc.name,
        doc.departmentId,
        doc.departmentName,
        doc.room,
        String(allergies || "").trim(),
        nextStage,
        JSON.stringify(vitalsObj),
        queueId,
      );

      if (entry.appointment_id) {
        db.prepare(`
          UPDATE appointments
          SET doctor_id = ?, doctor_name = ?, department_id = ?, department_name = ?, room = ?, needs_doctor_assignment = 0
          WHERE id = ?
        `).run(doc.id, doc.name, doc.departmentId, doc.departmentName, doc.room, entry.appointment_id);
      }

      db.prepare(`
        INSERT INTO patient_vitals (id, patient_mrn, recorded_at, recorded_by, bp, heart_rate, temp_c, spo2, weight_kg, pain_score, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `vit-${Date.now() % 100000}`,
        entry.patient_mrn,
        stamp,
        nurseName,
        bp,
        heartRate,
        tempC,
        spo2,
        weightKg || "70 kg",
        painScore || "2 / 10",
        notes || "",
      );

      db.prepare(`
        INSERT INTO triage_log (id, patient_mrn, patient_name, token, department_name, doctor_name, priority, allergies, recorded_at, nurse_name, bp, heart_rate, temp_c, spo2, weight_kg, pain_score, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `tlog-${Date.now() % 100000}`,
        entry.patient_mrn,
        entry.patient_name,
        entry.token,
        doc.departmentName,
        doc.name,
        nextPriority,
        allergies || entry.allergies,
        stamp,
        nurseName,
        bp,
        heartRate,
        tempC,
        spo2,
        weightKg || "70 kg",
        painScore || "2 / 10",
        notes || "",
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/nurse/queue/:id/routing", requireRoles("nurse", "receptionist"), (req, res) => {
    const entry = db.prepare("SELECT * FROM hospital_queue WHERE id = ?").get(req.params.id);
    if (!entry) return res.status(404).json({ ok: false, error: "Queue entry not found." });

    const { priority, stage, doctorId } = req.body || {};
    const doc = doctorId ? getSpecialists(db).find((s) => s.id === doctorId) : null;

    db.prepare(`
      UPDATE hospital_queue
      SET priority = COALESCE(?, priority),
          stage = COALESCE(?, stage),
          doctor_id = COALESCE(?, doctor_id),
          doctor_name = COALESCE(?, doctor_name),
          department_id = COALESCE(?, department_id),
          department_name = COALESCE(?, department_name),
          room = COALESCE(?, room)
      WHERE id = ?
    `).run(
      priority || null,
      stage || (doc ? `Reassigned to ${doc.name}` : null),
      doc?.id || null,
      doc?.name || null,
      doc?.departmentId || null,
      doc?.departmentName || null,
      doc?.room || null,
      entry.id,
    );

    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.post("/nurse/post-lab-return", requireRoles("nurse"), (req, res) => {
    const { patientMrn, doctorId, notes } = req.body || {};
    const patient = db.prepare("SELECT * FROM patients WHERE mrn = ?").get(patientMrn);
    const doc = getSpecialists(db).find((s) => s.id === doctorId);
    if (!patient || !doc) return res.status(404).json({ ok: false, error: "Patient or doctor not found." });

    const token = generateTokenForDept(db, doc.departmentId);
    const qId = `q-ret-${Date.now() % 100000}`;
    const clock = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    db.prepare(`
      INSERT INTO hospital_queue (id, appointment_id, token, patient_mrn, patient_name, age_gender, blood_group, department_id, department_name, doctor_id, doctor_name, room, priority, triage_status, stage, needs_doctor_assignment, visit_type, chief_complaint, allergies, checked_in_at, wait_minutes)
      VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'FOLLOW_UP', 'READY_FOR_DOCTOR', ?, 0, 'POST_LAB_RETURN', ?, ?, ?, 4)
    `).run(
      qId,
      token,
      patient.mrn,
      patient.full_name,
      `Adult • ${patient.gender}`,
      patient.blood_group,
      doc.departmentId,
      doc.departmentName,
      doc.id,
      doc.name,
      doc.room,
      `Post-Lab Review • Ready for ${doc.name}`,
      notes || "Post-lab report review (no extra consultation fee)",
      patient.allergies,
      clock,
    );

    return res.status(201).json({ ok: true, token, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  // ───────────────────────────── DOCTOR WORKSPACE ─────────────────────────────
  router.post("/doctor/queue/:id/start", requireRoles("doctor"), (req, res) => {
    const entry = db.prepare("SELECT * FROM hospital_queue WHERE id = ?").get(req.params.id);
    if (!entry) return res.status(404).json({ ok: false, error: "Queue entry not found." });
    if (entry.triage_status === "AWAITING_TRIAGE") {
      return res.status(400).json({ ok: false, error: "Triage Nurse vitals must be cleared first." });
    }
    const busy = db
      .prepare("SELECT * FROM hospital_queue WHERE doctor_id = ? AND triage_status = 'IN_CONSULTATION' AND id != ?")
      .get(entry.doctor_id, entry.id);
    if (busy) {
      return res.status(409).json({
        ok: false,
        error: `${busy.patient_name} (${busy.token}) is already in consultation in ${busy.room}.`,
      });
    }

    db.prepare("UPDATE hospital_queue SET triage_status = 'IN_CONSULTATION', stage = ? WHERE id = ?").run(
      `In Consultation • ${entry.room}`,
      entry.id,
    );
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.post("/doctor/queue/:id/complete", requireRoles("doctor"), (req, res) => {
    const entry = db.prepare("SELECT * FROM hospital_queue WHERE id = ?").get(req.params.id);
    if (!entry) return res.status(404).json({ ok: false, error: "Queue entry not found." });

    const { diagnosis, clinicalNotes, recommendations = [], followUpNote = "", medicines = [], labTestCodes = [] } = req.body || {};
    if (!String(diagnosis || "").trim()) {
      return res.status(400).json({ ok: false, error: "Primary diagnosis is required." });
    }

    const stamp = nowStamp();
    const consultId = `cons-${Date.now() % 100000}`;

    db.exec("BEGIN");
    try {
      db.prepare(`
        INSERT INTO doctor_consultations (id, appointment_id, token, patient_mrn, patient_name, doctor_id, doctor_name, department_name, room, completed_at, diagnosis, clinical_notes, recommendations_json, follow_up_note, medicines_json, ordered_labs_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        consultId,
        entry.appointment_id,
        entry.token,
        entry.patient_mrn,
        entry.patient_name,
        entry.doctor_id,
        entry.doctor_name,
        entry.department_name,
        entry.room,
        stamp,
        diagnosis,
        clinicalNotes || "",
        JSON.stringify(recommendations),
        followUpNote,
        JSON.stringify(medicines),
        JSON.stringify(labTestCodes),
      );

      if (medicines.length > 0) {
        const rxId = `rx-${Date.now() % 100000}`;
        const dispenseFee = medicines.reduce((sum, m) => sum + (Number(m.unitPrice) || 100), 0);
        db.prepare(`
          INSERT INTO prescriptions (id, patient_mrn, appointment_id, doctor_id, doctor_name, department, issued_date, diagnosis, status, dispense_status, dispense_fee, is_dispense_paid, refills_remaining, refill_status, items_json, notes)
          VALUES (?, ?, ?, ?, ?, ?, '2026-12-10', ?, 'ACTIVE', 'PENDING_DISPENSE', ?, 0, 2, 'AVAILABLE', ?, ?)
        `).run(
          rxId,
          entry.patient_mrn,
          entry.appointment_id,
          entry.doctor_id,
          entry.doctor_name,
          entry.department_name,
          diagnosis,
          dispenseFee,
          JSON.stringify(medicines),
          clinicalNotes || "",
        );
        db.prepare(`
          INSERT INTO invoices (id, patient_mrn, date, category, description, counter, amount, status, linked_order_id)
          VALUES (?, ?, '2026-12-10', 'PHARMACY', ?, 'Hospital Pharmacy POS', ?, 'UNPAID', ?)
        `).run(`INV-RX-${Date.now() % 100000}`, entry.patient_mrn, `Pharmacy POS — ${diagnosis}`, dispenseFee, rxId);
      }

      for (const code of labTestCodes) {
        const test = db.prepare("SELECT * FROM lab_catalog WHERE code = ?").get(code);
        if (!test) continue;
        const labId = `lab-${Date.now() % 100000}-${Math.floor(Math.random() * 100)}`;
        db.prepare(`
          INSERT INTO lab_orders (id, patient_mrn, appointment_id, test_name, test_code, ordered_by, ordered_date, department, fee, is_paid, status, reference_range, summary)
          VALUES (?, ?, ?, ?, ?, ?, '2026-12-10', ?, ?, 0, 'AWAITING_PAYMENT', ?, 'Ordered during consultation; settle at Reception counter.')
        `).run(
          labId,
          entry.patient_mrn,
          entry.appointment_id,
          test.name,
          test.code,
          entry.doctor_name,
          test.department,
          test.fee,
          test.reference_range,
        );
        db.prepare(`
          INSERT INTO invoices (id, patient_mrn, date, category, description, counter, amount, status, linked_order_id)
          VALUES (?, ?, '2026-12-10', 'LAB', ?, 'Front Desk Reception', ?, 'UNPAID', ?)
        `).run(`INV-LAB-${Date.now() % 100000}`, entry.patient_mrn, `${test.name} (${test.code})`, test.fee, labId);
      }

      if (entry.appointment_id) {
        db.prepare(`
          UPDATE appointments
          SET status = 'COMPLETED', doctor_notes = ?, recommendations_json = ?, follow_up_note = ?
          WHERE id = ?
        `).run(clinicalNotes || "", JSON.stringify(recommendations), followUpNote, entry.appointment_id);
      }

      db.prepare("DELETE FROM hospital_queue WHERE id = ?").run(entry.id);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return res.json({ ok: true, consultId, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/doctor/schedule/delay", requireRoles("doctor", "admin"), (req, res) => {
    const { doctorId, delayMinutes = 0, reason = "" } = req.body || {};
    const status = Number(delayMinutes) > 0 ? "DELAYED" : "ON_TIME";
    db.prepare(`
      INSERT INTO doctor_delays (doctor_id, status, delay_minutes, reason, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(doctor_id) DO UPDATE SET status = ?, delay_minutes = ?, reason = ?, updated_at = ?
    `).run(doctorId, status, Number(delayMinutes), reason, nowStamp(), status, Number(delayMinutes), reason, nowStamp());

    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/doctor/schedule/slots", requireRoles("doctor", "admin"), (req, res) => {
    const { doctorId, action, time } = req.body || {};
    if (action === "toggle" && time) {
      const current = getDoctorSlots(db, doctorId).find((s) => s.time === time);
      const nextAvail = current ? !current.available : false;
      db.prepare(`
        INSERT INTO doctor_slot_overrides (doctor_id, slot_time, available)
        VALUES (?, ?, ?)
        ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = ?
      `).run(doctorId, time, nextAvail ? 1 : 0, nextAvail ? 1 : 0);
    } else if (action === "hold_all") {
      for (const s of getDoctorSlots(db, doctorId)) {
        db.prepare(`
          INSERT INTO doctor_slot_overrides (doctor_id, slot_time, available)
          VALUES (?, ?, 0)
          ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = 0
        `).run(doctorId, s.time);
      }
    } else if (action === "release_all") {
      for (const s of getDoctorSlots(db, doctorId)) {
        db.prepare(`
          INSERT INTO doctor_slot_overrides (doctor_id, slot_time, available)
          VALUES (?, ?, 1)
          ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = 1
        `).run(doctorId, s.time);
      }
    } else if (action === "add_overflow" && time) {
      db.prepare(`
        INSERT INTO doctor_custom_slots (doctor_id, slot_time, available)
        VALUES (?, ?, 1)
        ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = 1
      `).run(doctorId, time);
    }
    return res.json({ ok: true, slots: getDoctorSlots(db, doctorId), snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  // ───────────────────────────── DIAGNOSTIC LAB TECH ─────────────────────────────
  router.post("/lab/orders/:id/collect", requireRoles("lab"), (req, res) => {
    const order = db.prepare("SELECT * FROM lab_orders WHERE id = ?").get(req.params.id);
    if (!order) return res.status(404).json({ ok: false, error: "Lab order not found." });
    if (order.is_paid !== 1) {
      return res.status(402).json({ ok: false, error: "Sample collection locked until Reception Desk payment is settled." });
    }
    const staffRow = db.prepare("SELECT name FROM staff_accounts WHERE staff_id = ?").get(req.user.staffId);
    const barcode = `BC-2026-${Math.floor(10000 + Math.random() * 89999)}`;
    db.prepare(`
      UPDATE lab_orders
      SET status = 'SAMPLE_COLLECTED', sample_barcode = ?, sample_notes = ?, collected_by = ?, collected_at = ?, rejection_reason = NULL
      WHERE id = ?
    `).run(barcode, req.body?.notes || "", staffRow?.name || "Lab Tech", nowStamp(), order.id);

    return res.json({ ok: true, barcode, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.post("/lab/orders/:id/reject", requireRoles("lab"), (req, res) => {
    const order = db.prepare("SELECT * FROM lab_orders WHERE id = ?").get(req.params.id);
    if (!order) return res.status(404).json({ ok: false, error: "Lab order not found." });
    db.prepare(`
      UPDATE lab_orders
      SET status = 'READY_FOR_SAMPLE', sample_barcode = NULL, rejection_reason = ?
      WHERE id = ?
    `).run(req.body?.reason || "Sample compromised; free re-collection required.", order.id);
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.post("/lab/orders/:id/verify", requireRoles("lab"), (req, res) => {
    const order = db.prepare("SELECT * FROM lab_orders WHERE id = ?").get(req.params.id);
    if (!order) return res.status(404).json({ ok: false, error: "Lab order not found." });
    const staffRow = db.prepare("SELECT name FROM staff_accounts WHERE staff_id = ?").get(req.user.staffId);
    const { resultValue, referenceRange, clinicalFlag = "Normal", summary } = req.body || {};
    db.prepare(`
      UPDATE lab_orders
      SET status = 'REPORT_READY',
          result_value = ?,
          reference_range = COALESCE(NULLIF(?, ''), reference_range),
          clinical_flag = ?,
          verified_by = ?,
          verified_at = ?,
          summary = ?
      WHERE id = ?
    `).run(
      resultValue || "Within normal limits",
      referenceRange || "",
      clinicalFlag,
      staffRow?.name || "Lab Tech",
      nowStamp(),
      summary || "Verified diagnostic report ready.",
      order.id,
    );
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  // ───────────────────────────── HOSPITAL PHARMACY ─────────────────────────────
  router.post("/pharmacist/billing/pay", requireRoles("pharmacist"), (req, res) => {
    const { patientMrn, invoiceId, method = "UPI" } = req.body || {};
    const inv = db
      .prepare("SELECT * FROM invoices WHERE id = ? AND patient_mrn = ? AND category = 'PHARMACY' AND status = 'UNPAID'")
      .get(invoiceId, patientMrn);
    if (!inv) return res.status(404).json({ ok: false, error: "Unpaid Pharmacy POS invoice not found." });

    db.exec("BEGIN");
    try {
      db.prepare("UPDATE invoices SET status = 'PAID', paid_method = ?, paid_date = '2026-12-10' WHERE id = ?").run(method, inv.id);
      if (inv.linked_order_id) {
        db.prepare(`
          UPDATE prescriptions
          SET is_dispense_paid = 1,
              dispense_status = CASE WHEN dispense_status = 'REFILL_QUEUED' THEN 'READY_FOR_REFILL' ELSE 'READY_TO_DISPENSE' END
          WHERE id = ?
        `).run(inv.linked_order_id);
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.post("/pharmacist/prescriptions/:id/dispense", requireRoles("pharmacist"), (req, res) => {
    const rx = db.prepare("SELECT * FROM prescriptions WHERE id = ?").get(req.params.id);
    if (!rx) return res.status(404).json({ ok: false, error: "Prescription not found." });
    if (rx.is_dispense_paid !== 1) {
      return res.status(402).json({ ok: false, error: "Settle Pharmacy POS bill before dispensing medicines." });
    }
    const staffRow = db.prepare("SELECT name FROM staff_accounts WHERE staff_id = ?").get(req.user.staffId);
    const items = JSON.parse(rx.items_json || "[]");

    db.exec("BEGIN");
    try {
      for (const item of items) {
        if (item.code) {
          db.prepare("UPDATE pharmacy_stock SET stock_units = MAX(0, stock_units - 1) WHERE code = ?").run(item.code);
        }
      }
      db.prepare(`
        UPDATE prescriptions
        SET dispense_status = 'DISPENSED',
            refill_status = 'DISPENSED',
            dispensed_by = ?,
            dispensed_at = ?
        WHERE id = ?
      `).run(staffRow?.name || "Hospital Pharmacist", nowStamp(), rx.id);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.post("/pharmacist/stock/:code/restock", requireRoles("pharmacist"), (req, res) => {
    const addUnits = Math.max(1, Number(req.body?.units) || 50);
    db.prepare("UPDATE pharmacy_stock SET stock_units = stock_units + ? WHERE code = ?").run(addUnits, req.params.code);
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  // ───────────────────────────── SHARED STAFF LEAVE ─────────────────────────────
  router.post("/staff/leave-requests", requireRoles("doctor", "nurse", "receptionist", "lab", "pharmacist"), (req, res) => {
    const { leaveType, startDate, endDate, reason } = req.body || {};
    if (!startDate || !endDate || String(reason || "").trim().length < 5) {
      return res.status(400).json({ ok: false, error: "Start/end dates and a leave reason (5+ chars) are required." });
    }
    const staff = db.prepare("SELECT * FROM staff_accounts WHERE staff_id = ?").get(req.user.staffId);
    const id = `lv-${Date.now() % 100000}`;
    db.prepare(`
      INSERT INTO leave_requests (id, staff_id, staff_name, role, department, leave_type, start_date, end_date, reason, status, requested_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
    `).run(id, staff.staff_id, staff.name, staff.role, staff.department, leaveType || "Casual / Personal Leave", startDate, endDate, reason.trim(), nowStamp());

    return res.status(201).json({
      ok: true,
      requestId: id,
      snapshot: getStaffPortalSnapshot(db, req.user.staffId),
    });
  });

  // ───────────────────────────── HOSPITAL ADMIN ─────────────────────────────
  router.post("/admin/staff", requireRoles("admin"), (req, res) => {
    const { name, role, department, departmentId, shift, email, password, room, qualifications, fee } = req.body || {};
    if (!name || !role || !email || String(password || "").length < 6) {
      return res.status(400).json({ ok: false, error: "Name, role, email, and 6+ char password are required." });
    }
    const prefixMap = { doctor: "DOC", nurse: "NUR", receptionist: "REC", lab: "LAB", pharmacist: "PHM", admin: "ADM" };
    const prefix = prefixMap[role];
    if (!prefix) return res.status(400).json({ ok: false, error: "Invalid portal role." });

    const existing = db.prepare("SELECT staff_id FROM staff_accounts WHERE LOWER(email) = ?").get(email.toLowerCase());
    if (existing) return res.status(409).json({ ok: false, error: "Staff email already exists." });

    const countRow = db.prepare("SELECT COUNT(*) AS count FROM staff_accounts WHERE staff_id LIKE ?").get(`${prefix}-%`);
    const staffId = `${prefix}-${({ DOC: 100, NUR: 200, REC: 300, LAB: 400, PHM: 500, ADM: 600 }[prefix]) + (countRow?.count || 0) + 1}`;
    const doctorId = role === "doctor" ? `doc-${staffId.toLowerCase()}` : null;

    db.prepare(`
      INSERT INTO staff_accounts (staff_id, email, password_hash, name, role, department, department_id, doctor_id, room, qualifications, fee, shift, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      staffId,
      email.toLowerCase().trim(),
      hashPassword(password),
      name.trim(),
      role,
      department || "Hospital Operations",
      role === "doctor" ? departmentId || "general-medicine" : null,
      doctorId,
      role === "doctor" ? room || "Room 109" : null,
      role === "doctor" ? qualifications || "MBBS, MD" : null,
      role === "doctor" ? Number(fee) || 600 : null,
      shift || "Day Shift • 08:00 AM – 04:00 PM",
    );

    appendAudit(db, {
      actor: req.user.name,
      title: `Onboarded ${name.trim()} (${staffId})`,
      summary: `Provisioned ${role.toUpperCase()} account in ${department || "Hospital Operations"}.`,
    });

    return res.status(201).json({ ok: true, staffId, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/admin/staff/:staffId", requireRoles("admin"), (req, res) => {
    const target = db.prepare("SELECT * FROM staff_accounts WHERE staff_id = ?").get(req.params.staffId);
    if (!target) return res.status(404).json({ ok: false, error: "Staff member not found." });

    const { active, shift, room, fee, password } = req.body || {};
    if (target.staff_id === req.user.staffId && active === false) {
      return res.status(400).json({ ok: false, error: "Cannot mark your own active Admin account On Leave." });
    }
    if (password && String(password).trim().length < 6) {
      return res.status(400).json({ ok: false, error: "Reset password must be at least 6 characters." });
    }

    db.prepare(`
      UPDATE staff_accounts
      SET active = COALESCE(?, active),
          shift = COALESCE(NULLIF(?, ''), shift),
          room = COALESCE(NULLIF(?, ''), room),
          fee = COALESCE(?, fee),
          password_hash = COALESCE(?, password_hash)
      WHERE staff_id = ?
    `).run(
      typeof active === "boolean" ? (active ? 1 : 0) : null,
      shift ? String(shift).trim() : "",
      room ? String(room).trim() : "",
      fee ? Number(fee) : null,
      password ? hashPassword(String(password).trim()) : null,
      target.staff_id,
    );

    appendAudit(db, {
      actor: req.user.name,
      title: `Updated Roster — ${target.name} (${target.staff_id})`,
      summary: `Updated shift/duty/governance controls${password ? " (password reset applied)" : ""}.`,
    });

    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/admin/leave-requests/:id/review", requireRoles("admin"), (req, res) => {
    const result = reviewLeaveRequestInDb(db, {
      requestId: req.params.id,
      decision: req.body?.decision,
      reviewerName: req.user.name,
      reviewerNote: req.body?.reviewerNote,
      markOnLeaveNow: Boolean(req.body?.markOnLeaveNow),
      holdDoctorSlotsNow: Boolean(req.body?.holdDoctorSlotsNow),
    });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json({ ok: true, request: result.request, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/admin/departments/:id/fee", requireRoles("admin"), (req, res) => {
    const dept = getDepartments(db).find((d) => d.id === req.params.id);
    if (!dept) return res.status(404).json({ ok: false, error: "Department not found." });
    const fee = Math.round(Number(req.body?.fee));
    if (!Number.isFinite(fee) || fee < 100 || fee > 25000) {
      return res.status(400).json({ ok: false, error: "Fee must be between ₹100 and ₹25,000." });
    }
    db.prepare("UPDATE departments SET fee = ? WHERE id = ?").run(fee, dept.id);
    appendAudit(db, {
      actor: req.user.name,
      title: `Updated Wing Tariff — ${dept.name}`,
      summary: `Adjusted standard wing fee to ₹${fee}.`,
    });
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  router.patch("/admin/patients/:mrn/billing-hold", requireRoles("admin"), (req, res) => {
    const patient = db.prepare("SELECT * FROM patients WHERE mrn = ?").get(req.params.mrn);
    if (!patient) return res.status(404).json({ ok: false, error: "Patient MRN not found." });
    const hold = Boolean(req.body?.hasEmergencyDebt);
    db.prepare("UPDATE patients SET has_emergency_debt = ? WHERE mrn = ?").run(hold ? 1 : 0, patient.mrn);
    appendAudit(db, {
      actor: req.user.name,
      title: `${hold ? "Applied" : "Cleared"} Billing Hold — ${patient.full_name} (${patient.mrn})`,
      summary: String(req.body?.reason || "").trim() || "Administrative billing status update.",
    });
    return res.json({ ok: true, snapshot: getStaffPortalSnapshot(db, req.user.staffId) });
  });

  return router;
}
