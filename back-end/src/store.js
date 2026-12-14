import { hashPassword, verifyPassword } from "./security.js";

const DEPT_PREFIX = {
  cardiology: "CARD",
  "general-medicine": "GEN",
  orthopedics: "ORTH",
  pediatrics: "PED",
  dermatology: "DERM",
  diagnostics: "LAB",
};

function nowTimeStamp() {
  const clock = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `2026-12-10 ${clock}`;
}

function nowClock() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizePhone(value = "") {
  const digits = String(value).replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function parseJson(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function appendAudit(db, { category = "Admin Governance", actor, title, summary }) {
  const id = `adm-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const timestamp = nowTimeStamp();
  db.prepare(`
    INSERT INTO admin_audit_log (id, category, actor, title, summary, timestamp)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, category, actor, title, summary, timestamp);
  return { id, category, actor, title, summary, timestamp };
}

export function getDepartments(db) {
  return db
    .prepare("SELECT * FROM departments ORDER BY rowid ASC")
    .all()
    .map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      icon: row.icon,
      wing: row.wing,
      fee: row.fee,
      waitMinutes: row.wait_minutes,
      doctorsCount: row.doctors_count,
      description: row.description,
      commonServices: parseJson(row.common_services_json, []),
    }));
}

export function getStaffRoster(db) {
  return db
    .prepare("SELECT * FROM staff_accounts ORDER BY rowid ASC")
    .all()
    .map((s) => ({
      staffId: s.staff_id,
      email: s.email,
      name: s.name,
      role: s.role,
      department: s.department,
      departmentId: s.department_id || undefined,
      doctorId: s.doctor_id || undefined,
      room: s.room || undefined,
      qualifications: s.qualifications || undefined,
      fee: s.fee || undefined,
      shift: s.shift,
      active: s.active === 1,
    }));
}

export function getSpecialists(db) {
  const depts = new Map(getDepartments(db).map((d) => [d.id, d]));
  const docs = db
    .prepare("SELECT * FROM staff_accounts WHERE role = 'doctor' AND active = 1 ORDER BY rowid ASC")
    .all();
  return docs.map((d) => {
    const dept = depts.get(d.department_id);
    const defaultSlots = parseJson(d.default_slots_json, [
      { time: "10:00 AM", available: true },
      { time: "10:30 AM", available: true },
      { time: "11:00 AM", available: true },
      { time: "11:30 AM", available: true },
    ]);
    return {
      id: d.doctor_id,
      name: d.name,
      imageUrl: d.image_url || "/doctors/dr-rao.jpg",
      qualifications: d.qualifications || "MBBS, MD",
      departmentId: d.department_id || "general-medicine",
      departmentName: dept?.name?.split("&")[0]?.trim() || d.department,
      specialization: d.specialization || "Attending Consultant",
      room: d.room || "Room 109",
      experience: d.experience || "Attending Consultant",
      casesServed: d.cases_served || "Accepting OPD Visits",
      languages: d.languages || "English, Hindi",
      bio: d.bio || `Attending physician (${d.shift}).`,
      fee: Number(d.fee) || dept?.fee || 600,
      slots: defaultSlots,
    };
  });
}

export function getDoctorDelaysMap(db) {
  const rows = db.prepare("SELECT * FROM doctor_delays").all();
  const map = {};
  for (const r of rows) {
    map[r.doctor_id] = {
      status: r.status,
      delayMinutes: r.delay_minutes,
      reason: r.reason,
      updatedAt: r.updated_at,
    };
  }
  return map;
}

export function getSlotMaps(db) {
  const slotOverrides = {};
  for (const row of db.prepare("SELECT * FROM doctor_slot_overrides").all()) {
    if (!slotOverrides[row.doctor_id]) slotOverrides[row.doctor_id] = {};
    slotOverrides[row.doctor_id][row.slot_time] = row.available === 1;
  }
  const customDoctorSlots = {};
  for (const row of db.prepare("SELECT * FROM doctor_custom_slots").all()) {
    if (!customDoctorSlots[row.doctor_id]) customDoctorSlots[row.doctor_id] = [];
    customDoctorSlots[row.doctor_id].push({
      time: row.slot_time,
      available: row.available === 1,
    });
  }
  return { slotOverrides, customDoctorSlots };
}

export function getDoctorSlots(db, doctorId) {
  const spec = getSpecialists(db).find((s) => s.id === doctorId);
  if (!spec) return [];
  const { slotOverrides, customDoctorSlots } = getSlotMaps(db);
  const overrides = slotOverrides[doctorId] || {};
  const merged = [...spec.slots, ...(customDoctorSlots[doctorId] || [])];
  const seen = new Set();
  return merged
    .filter((slot) => {
      if (seen.has(slot.time)) return false;
      seen.add(slot.time);
      return true;
    })
    .map((slot) => ({
      time: slot.time,
      available:
        overrides[slot.time] !== undefined ? overrides[slot.time] : slot.available,
    }));
}

function mapQueueRow(row, delaysMap = {}) {
  const delay = row.doctor_id ? delaysMap[row.doctor_id] : null;
  const delayMins = delay?.delayMinutes || 0;
  return {
    id: row.id,
    appointmentId: row.appointment_id,
    token: row.token,
    patientMrn: row.patient_mrn,
    patientName: row.patient_name,
    ageGender: row.age_gender,
    bloodGroup: row.blood_group,
    departmentId: row.department_id,
    departmentName: row.department_name,
    doctorId: row.doctor_id,
    doctorName: row.doctor_name,
    room: row.room,
    priority: row.priority,
    triageStatus: row.triage_status,
    stage: row.stage,
    needsDoctorAssignment: row.needs_doctor_assignment === 1,
    visitType: row.visit_type,
    chiefComplaint: row.chief_complaint,
    allergies: row.allergies,
    checkedInAt: row.checked_in_at,
    waitMinutes: (row.wait_minutes || 10) + delayMins,
    doctorDelayMinutes: delayMins,
    doctorDelayReason: delay?.reason || "",
    doctorStatus: delay?.status || "ON_TIME",
    latestVitals: parseJson(row.latest_vitals_json, null),
    transferNote: row.transfer_note || undefined,
  };
}

export function getHospitalQueue(db) {
  const delays = getDoctorDelaysMap(db);
  return db
    .prepare("SELECT * FROM hospital_queue ORDER BY rowid ASC")
    .all()
    .map((row) => mapQueueRow(row, delays));
}

export function getPatientAccountByMrn(db, mrn) {
  const p = db.prepare("SELECT * FROM patients WHERE mrn = ?").get(mrn);
  if (!p) return null;

  const appointments = db
    .prepare("SELECT * FROM appointments WHERE patient_mrn = ? ORDER BY date DESC, rowid DESC")
    .all(mrn)
    .map((a) => ({
      id: a.id,
      doctorId: a.doctor_id,
      doctorName: a.doctor_name,
      departmentId: a.department_id,
      departmentName: a.department_name,
      room: a.room,
      date: a.date,
      time: a.time,
      visitType: a.visit_type,
      status: a.status,
      token: a.token,
      chiefComplaint: a.chief_complaint,
      needsDoctorAssignment: a.needs_doctor_assignment === 1,
      fee: a.fee,
      consultationPaid: a.consultation_paid === 1,
      vitalsSummary: parseJson(a.vitals_summary_json, null),
      doctorNotes: a.doctor_notes || undefined,
      recommendations: parseJson(a.recommendations_json, []),
      followUpNote: a.follow_up_note || undefined,
    }));

  const queueRow = db.prepare("SELECT * FROM hospital_queue WHERE patient_mrn = ? ORDER BY rowid DESC LIMIT 1").get(mrn);
  const delays = getDoctorDelaysMap(db);
  const mappedQueue = queueRow ? mapQueueRow(queueRow, delays) : null;

  const vitalsHistory = db
    .prepare("SELECT * FROM patient_vitals WHERE patient_mrn = ? ORDER BY rowid DESC")
    .all(mrn)
    .map((v) => ({
      id: v.id,
      recordedAt: v.recorded_at,
      recordedBy: v.recorded_by,
      bp: v.bp,
      heartRate: v.heart_rate,
      tempC: v.temp_c,
      spo2: v.spo2,
      weightKg: v.weight_kg,
      painScore: v.pain_score,
      notes: v.notes,
    }));

  const labOrders = db
    .prepare("SELECT * FROM lab_orders WHERE patient_mrn = ? ORDER BY rowid DESC")
    .all(mrn)
    .map((l) => ({
      id: l.id,
      appointmentId: l.appointment_id,
      testName: l.test_name,
      testCode: l.test_code,
      orderedBy: l.ordered_by,
      orderedDate: l.ordered_date,
      department: l.department,
      fee: l.fee,
      isPaid: l.is_paid === 1,
      status: l.status,
      sampleBarcode: l.sample_barcode,
      sampleNotes: l.sample_notes,
      collectedBy: l.collected_by,
      collectedAt: l.collected_at,
      rejectionReason: l.rejection_reason,
      resultValue: l.result_value,
      referenceRange: l.reference_range,
      clinicalFlag: l.clinical_flag,
      verifiedBy: l.verified_by,
      verifiedAt: l.verified_at,
      summary: l.summary,
    }));

  const prescriptions = db
    .prepare("SELECT * FROM prescriptions WHERE patient_mrn = ? ORDER BY rowid DESC")
    .all(mrn)
    .map((rx) => ({
      id: rx.id,
      appointmentId: rx.appointment_id,
      doctorId: rx.doctor_id,
      doctorName: rx.doctor_name,
      department: rx.department,
      issuedDate: rx.issued_date,
      diagnosis: rx.diagnosis,
      status: rx.status,
      dispenseStatus: rx.dispense_status,
      dispenseFee: rx.dispense_fee,
      isDispensePaid: rx.is_dispense_paid === 1,
      dispensedBy: rx.dispensed_by,
      dispensedAt: rx.dispensed_at,
      refillsRemaining: rx.refills_remaining,
      refillStatus: rx.refill_status,
      items: parseJson(rx.items_json, []),
      notes: rx.notes,
    }));

  const invoices = db
    .prepare("SELECT * FROM invoices WHERE patient_mrn = ? ORDER BY rowid DESC")
    .all(mrn)
    .map((inv) => ({
      id: inv.id,
      date: inv.date,
      category: inv.category,
      description: inv.description,
      counter: inv.counter,
      amount: inv.amount,
      status: inv.status,
      paidMethod: inv.paid_method,
      paidDate: inv.paid_date,
      linkedOrderId: inv.linked_order_id,
    }));

  return {
    patient: {
      mrn: p.mrn,
      fullName: p.full_name,
      phone: p.phone,
      email: p.email,
      dob: p.dob,
      gender: p.gender,
      bloodGroup: p.blood_group,
      allergies: p.allergies,
      emergencyContact: p.emergency_contact,
      hasEmergencyDebt: p.has_emergency_debt === 1,
    },
    appointments,
    liveQueue: mappedQueue
      ? {
          token: mappedQueue.token,
          departmentName: mappedQueue.departmentName,
          doctorName: mappedQueue.doctorName,
          room: mappedQueue.room,
          priority: mappedQueue.priority,
          stage: mappedQueue.stage,
          patientsAhead: 1,
          estimatedWaitMinutes: mappedQueue.waitMinutes,
          checkedInAt: mappedQueue.checkedInAt,
          doctorDelayMinutes: mappedQueue.doctorDelayMinutes,
          doctorDelayReason: mappedQueue.doctorDelayReason,
          doctorStatus: mappedQueue.doctorStatus,
        }
      : null,
    vitalsHistory,
    labOrders,
    prescriptions,
    invoices,
  };
}

export function getPublicBootstrap(db) {
  const { slotOverrides, customDoctorSlots } = getSlotMaps(db);
  const queue = getHospitalQueue(db);
  return {
    departments: getDepartments(db),
    specialists: getSpecialists(db),
    doctorDelays: getDoctorDelaysMap(db),
    slotOverrides,
    customDoctorSlots,
    publicQueue: queue.map((q) => ({
      token: q.token,
      departmentId: q.departmentId,
      departmentName: q.departmentName,
      priority: q.priority,
      stage: q.stage,
      waitMinutes: q.waitMinutes,
      statusLabel:
        q.triageStatus === "IN_CONSULTATION"
          ? "In Consultation"
          : q.triageStatus === "READY_FOR_DOCTOR"
            ? "Ready for Doctor"
            : "Vitals Check",
    })),
    labCatalog: db.prepare("SELECT * FROM lab_catalog ORDER BY rowid ASC").all(),
  };
}

export function getStaffPortalSnapshot(db, staffId) {
  const staff = getStaffRoster(db).find((s) => s.staffId === staffId);
  if (!staff) return null;
  const patientRows = db.prepare("SELECT mrn FROM patients ORDER BY rowid ASC").all();
  const patientAccounts = patientRows.map((r) => getPatientAccountByMrn(db, r.mrn));
  const pharmacyStock = db
    .prepare("SELECT * FROM pharmacy_stock ORDER BY rowid ASC")
    .all()
    .map((m) => ({
      code: m.code,
      name: m.name,
      category: m.category,
      stockUnits: m.stock_units,
      reorderLevel: m.reorder_level,
      unitPrice: m.unit_price,
      batchNo: m.batch_no,
      expiryDate: m.expiry_date,
    }));
  const triageLog = db
    .prepare("SELECT * FROM triage_log ORDER BY rowid DESC")
    .all()
    .map((t) => ({
      id: t.id,
      patientMrn: t.patient_mrn,
      patientName: t.patient_name,
      token: t.token,
      departmentName: t.department_name,
      doctorName: t.doctor_name,
      priority: t.priority,
      allergies: t.allergies,
      recordedAt: t.recorded_at,
      nurseName: t.nurse_name,
      bp: t.bp,
      heartRate: t.heart_rate,
      tempC: t.temp_c,
      spo2: t.spo2,
      weightKg: t.weight_kg,
      painScore: t.pain_score,
      notes: t.notes,
    }));
  const doctorConsultations = db
    .prepare("SELECT * FROM doctor_consultations ORDER BY rowid DESC")
    .all()
    .map((c) => ({
      id: c.id,
      appointmentId: c.appointment_id,
      token: c.token,
      patientMrn: c.patient_mrn,
      patientName: c.patient_name,
      doctorId: c.doctor_id,
      doctorName: c.doctor_name,
      departmentName: c.department_name,
      room: c.room,
      completedAt: c.completed_at,
      diagnosis: c.diagnosis,
      clinicalNotes: c.clinical_notes,
      recommendations: parseJson(c.recommendations_json, []),
      followUpNote: c.follow_up_note,
      medicines: parseJson(c.medicines_json, []),
      orderedLabs: parseJson(c.ordered_labs_json, []),
    }));
  const leaveRequests = db
    .prepare("SELECT * FROM leave_requests ORDER BY rowid DESC")
    .all()
    .map((lv) => ({
      id: lv.id,
      staffId: lv.staff_id,
      staffName: lv.staff_name,
      role: lv.role,
      department: lv.department,
      leaveType: lv.leave_type,
      startDate: lv.start_date,
      endDate: lv.end_date,
      reason: lv.reason,
      status: lv.status,
      requestedAt: lv.requested_at,
      reviewedBy: lv.reviewed_by,
      reviewedAt: lv.reviewed_at,
      reviewerNote: lv.reviewer_note,
    }));
  const adminAuditLog = db
    .prepare("SELECT * FROM admin_audit_log ORDER BY rowid DESC")
    .all();

  return {
    ...getPublicBootstrap(db),
    staffUser: staff,
    staffRoster: getStaffRoster(db),
    patientAccounts,
    hospitalQueue: getHospitalQueue(db),
    pharmacyStock,
    triageLog,
    doctorConsultations,
    leaveRequests,
    adminAuditLog,
  };
}

export function authenticatePatient(db, { identifier, password }) {
  const cleanId = String(identifier || "").trim().toLowerCase();
  const cleanDigits = normalizePhone(identifier);
  const patients = db.prepare("SELECT * FROM patients").all();
  const match = patients.find(
    (p) =>
      p.email.toLowerCase() === cleanId ||
      p.mrn.toLowerCase() === cleanId ||
      (cleanDigits && normalizePhone(p.phone) === cleanDigits),
  );
  if (!match || !verifyPassword(password, match.password_hash)) {
    return { ok: false, status: 401, error: "Invalid patient credentials." };
  }
  return { ok: true, account: getPatientAccountByMrn(db, match.mrn) };
}

export function registerNewPatient(db, payload) {
  const fullName = String(payload.fullName || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const phone = String(payload.phone || "").trim();
  const dob = String(payload.dob || "").trim() || "1995-01-01";
  const gender = String(payload.gender || "Female").trim();
  const bloodGroup = String(payload.bloodGroup || "Unknown").trim();
  const password = String(payload.password || "");

  if (fullName.length < 2 || !email.includes("@") || password.length < 6) {
    return { ok: false, status: 400, error: "Valid name, email, and password (6+ chars) are required." };
  }

  const existing = db.prepare("SELECT mrn FROM patients WHERE LOWER(email) = ?").get(email);
  if (existing) {
    return { ok: false, status: 409, error: "A patient account with this email already exists." };
  }

  const mrn = `MRN-2026-${Math.floor(1000 + Math.random() * 8999)}`;
  db.prepare(`
    INSERT INTO patients (mrn, full_name, phone, email, password_hash, dob, gender, blood_group, allergies, emergency_contact, has_emergency_debt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'None listed', '', 0)
  `).run(mrn, fullName, phone || "+91 90000 00000", email, hashPassword(password), dob, gender, bloodGroup);

  return { ok: true, account: getPatientAccountByMrn(db, mrn) };
}

export function authenticateStaff(db, { role, identifier, password }) {
  const cleanId = String(identifier || "").trim().toLowerCase();
  const staff = db
    .prepare("SELECT * FROM staff_accounts WHERE LOWER(staff_id) = ? OR LOWER(email) = ?")
    .get(cleanId, cleanId);

  if (!staff || (role && staff.role !== role) || !verifyPassword(password, staff.password_hash)) {
    return { ok: false, status: 401, error: "Invalid staff credentials for the selected portal." };
  }
  if (staff.active !== 1) {
    return {
      ok: false,
      status: 403,
      error: `${staff.name} (${staff.staff_id}) is currently marked On Leave / Inactive by Hospital Administration.`,
    };
  }
  return {
    ok: true,
    staff: getStaffRoster(db).find((s) => s.staffId === staff.staff_id),
  };
}

export function generateTokenForDept(db, departmentId) {
  const prefix = DEPT_PREFIX[departmentId] || "TRI";
  const countRow = db
    .prepare("SELECT COUNT(*) AS count FROM hospital_queue WHERE token LIKE ?")
    .get(`${prefix}-%`);
  const num = String((countRow?.count || 0) + 21).padStart(3, "0");
  return `${prefix}-${num}`;
}

export function createPatientAppointment(db, mrn, payload) {
  const acc = getPatientAccountByMrn(db, mrn);
  if (!acc) return { ok: false, status: 404, error: "Patient account not found." };
  if (acc.patient.hasEmergencyDebt) {
    return {
      ok: false,
      status: 403,
      error: "Active Emergency Billing Hold prevents new online bookings. Settle at Front Desk or contact Administration.",
    };
  }

  const activeApts = acc.appointments.filter((a) =>
    ["BOOKED", "CONFIRMED", "CHECKED_IN", "IN_CONSULTATION"].includes(a.status),
  );
  if (activeApts.length >= 3) {
    return { ok: false, status: 400, error: "Maximum of 3 active upcoming appointments reached." };
  }

  const isTriage = payload.visitType === "TRIAGE_WALK_IN" || !payload.doctorId;
  const spec = isTriage
    ? null
    : getSpecialists(db).find((s) => s.id === payload.doctorId);

  if (!isTriage && !spec) {
    return { ok: false, status: 404, error: "Selected specialist not found." };
  }
  if (!isTriage && activeApts.some((a) => a.doctorId === spec.id)) {
    return { ok: false, status: 400, error: `You already have an active booking with ${spec.name}.` };
  }
  if (activeApts.some((a) => a.date === payload.date && a.time === payload.time)) {
    return { ok: false, status: 400, error: `Time conflict: you already have a booking on ${payload.date} at ${payload.time}.` };
  }

  const aptId = `apt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const fee = isTriage ? 500 : spec.fee;
  const deptName = isTriage ? "General Symptom Triage" : spec.departmentName;
  const doctorName = isTriage ? "Triage Nurse Will Assign" : spec.name;
  const room = isTriage ? "Triage Desk A" : spec.room;

  db.exec("BEGIN");
  try {
    db.prepare(`
      INSERT INTO appointments (id, patient_mrn, doctor_id, doctor_name, department_id, department_name, room, date, time, visit_type, status, chief_complaint, needs_doctor_assignment, fee, consultation_paid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'BOOKED', ?, ?, ?, 0)
    `).run(
      aptId,
      mrn,
      spec?.id || null,
      doctorName,
      spec?.departmentId || null,
      deptName,
      room,
      payload.date || "2026-12-09",
      payload.time || "10:30 AM",
      isTriage ? "TRIAGE_WALK_IN" : "SCHEDULED",
      String(payload.chiefComplaint || "OPD Consultation").trim(),
      isTriage ? 1 : 0,
      fee,
    );

    if (spec) {
      db.prepare(`
        INSERT INTO doctor_slot_overrides (doctor_id, slot_time, available)
        VALUES (?, ?, 0)
        ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = 0
      `).run(spec.id, payload.time || "10:30 AM");
    }

    const invId = `INV-${Date.now() % 100000}`;
    db.prepare(`
      INSERT INTO invoices (id, patient_mrn, date, category, description, counter, amount, status, linked_order_id)
      VALUES (?, ?, ?, 'CONSULTATION', ?, 'Front Desk Reception', ?, 'UNPAID', ?)
    `).run(
      invId,
      mrn,
      payload.date || "2026-12-09",
      `OPD Consultation — ${doctorName}`,
      fee,
      aptId,
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { ok: true, appointmentId: aptId, account: getPatientAccountByMrn(db, mrn) };
}

export function reviewLeaveRequestInDb(db, { requestId, decision, reviewerName, reviewerNote, markOnLeaveNow, holdDoctorSlotsNow }) {
  const reqRow = db.prepare("SELECT * FROM leave_requests WHERE id = ?").get(requestId);
  if (!reqRow) return { ok: false, status: 404, error: "Leave request not found." };
  if (reqRow.status !== "PENDING") return { ok: false, status: 400, error: "Leave request already reviewed." };
  if (!["APPROVED", "REJECTED"].includes(decision)) {
    return { ok: false, status: 400, error: "Invalid review decision." };
  }

  const reviewedAt = nowTimeStamp();
  const cleanNote =
    String(reviewerNote || "").trim() ||
    (decision === "APPROVED"
      ? "Approved by Hospital Administration with coverage noted."
      : "Declined due to minimum OPD staffing requirements.");

  db.exec("BEGIN");
  try {
    db.prepare(`
      UPDATE leave_requests
      SET status = ?, reviewed_by = ?, reviewed_at = ?, reviewer_note = ?
      WHERE id = ?
    `).run(decision, reviewerName, reviewedAt, cleanNote, requestId);

    if (decision === "APPROVED" && markOnLeaveNow) {
      db.prepare("UPDATE staff_accounts SET active = 0 WHERE staff_id = ?").run(reqRow.staff_id);
      if (holdDoctorSlotsNow) {
        const staffRow = db.prepare("SELECT doctor_id FROM staff_accounts WHERE staff_id = ?").get(reqRow.staff_id);
        if (staffRow?.doctor_id) {
          for (const slot of getDoctorSlots(db, staffRow.doctor_id)) {
            db.prepare(`
              INSERT INTO doctor_slot_overrides (doctor_id, slot_time, available)
              VALUES (?, ?, 0)
              ON CONFLICT(doctor_id, slot_time) DO UPDATE SET available = 0
            `).run(staffRow.doctor_id, slot.time);
          }
        }
      }
    }

    appendAudit(db, {
      actor: reviewerName,
      title: `${decision === "APPROVED" ? "Approved" : "Rejected"} Leave — ${reqRow.staff_name} (${reqRow.staff_id})`,
      summary: `${reqRow.leave_type} (${reqRow.start_date} to ${reqRow.end_date}) • ${cleanNote}`,
    });

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return {
    ok: true,
    request: db.prepare("SELECT * FROM leave_requests WHERE id = ?").get(requestId),
  };
}
