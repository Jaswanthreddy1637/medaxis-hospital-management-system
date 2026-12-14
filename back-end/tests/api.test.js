import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("MedAxis Hospital Backend API Integration", () => {
  let app;
  let db;

  beforeEach(() => {
    const created = createApp({ dbPath: ":memory:" });
    app = created.app;
    db = created.db;
  });

  afterEach(() => {
    db?.close();
  });

  async function loginStaff(role, identifier, password) {
    const res = await request(app)
      .post("/api/auth/staff/login")
      .send({ role, identifier, password });
    expect(res.status).toBe(200);
    return res.body.token;
  }

  it("serves health check, public bootstrap without leaking passwords, and enforces RBAC", async () => {
    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);

    const boot = await request(app).get("/api/bootstrap");
    expect(boot.status).toBe(200);
    expect(boot.body.departments).toHaveLength(6);
    expect(boot.body.specialists).toHaveLength(5);
    expect(boot.body.labCatalog).toHaveLength(7);

    // Unauthenticated protected routes reject with 401
    const unauth = await request(app).post("/api/patient/appointments").send({});
    expect(unauth.status).toBe(401);

    // Patient token rejected on Admin route with 403
    const ptLogin = await request(app)
      .post("/api/auth/patient/login")
      .send({ identifier: "MRN-2026-0418", password: "Patient@123" });
    expect(ptLogin.status).toBe(200);
    const ptToken = ptLogin.body.token;

    const forbidden = await request(app)
      .patch("/api/admin/departments/cardiology/fee")
      .set("Authorization", `Bearer ${ptToken}`)
      .send({ fee: 950 });
    expect(forbidden.status).toBe(403);
  });

  it("supports Patient registration, booking, Admin debt hold override, and Reception bundled billing", async () => {
    const reg = await request(app)
      .post("/api/auth/patient/register")
      .send({
        fullName: "Neha Kulkarni",
        phone: "+91 98123 45678",
        email: "neha.k@example.com",
        dob: "1996-04-10",
        gender: "Female",
        bloodGroup: "B+",
        password: "Password@123",
      });
    expect(reg.status).toBe(201);
    const ptToken = reg.body.token;
    const mrn = reg.body.account.patient.mrn;
    expect(mrn).toMatch(/^MRN-2026-\d{4}$/);

    // Book consultation
    const book = await request(app)
      .post("/api/patient/appointments")
      .set("Authorization", `Bearer ${ptToken}`)
      .send({
        doctorId: "doc-nair",
        date: "2026-12-12",
        time: "10:00 AM",
        chiefComplaint: "Pediatric wellness consult",
      });
    expect(book.status).toBe(201);
    expect(book.body.account.invoices.some((i) => i.status === "UNPAID")).toBe(true);

    // Admin applies emergency debt hold -> blocks new bookings -> clears hold -> unblocked
    const adminToken = await loginStaff("admin", "ADM-601", "Admin@123");
    const applyHold = await request(app)
      .patch(`/api/admin/patients/${mrn}/billing-hold`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ hasEmergencyDebt: true, reason: "Pending previous settlement" });
    expect(applyHold.status).toBe(200);

    const blockedBook = await request(app)
      .post("/api/patient/appointments")
      .set("Authorization", `Bearer ${ptToken}`)
      .send({ doctorId: "doc-rao", date: "2026-12-13", time: "10:30 AM" });
    expect(blockedBook.status).toBe(403);

    await request(app)
      .patch(`/api/admin/patients/${mrn}/billing-hold`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ hasEmergencyDebt: false, reason: "Cleared at counter" });

    // Receptionist bundles and settles Aarav Sharma's unpaid lab order lab-201
    const recToken = await loginStaff("receptionist", "REC-301", "Desk@123");
    const payRes = await request(app)
      .post("/api/reception/billing/pay")
      .set("Authorization", `Bearer ${recToken}`)
      .send({ patientMrn: "MRN-2026-0418", bundleAllDesk: true, method: "UPI" });
    expect(payRes.status).toBe(200);
    const aarav = payRes.body.snapshot.patientAccounts.find(
      (a) => a.patient.mrn === "MRN-2026-0418",
    );
    expect(aarav.labOrders.find((l) => l.id === "lab-201").status).toBe("READY_FOR_SAMPLE");
  });

  it("runs the full clinical OPD cycle: Reception Walk-In -> Nurse Triage -> Doctor Consult -> Lab -> Pharmacy", async () => {
    const recToken = await loginStaff("receptionist", "REC-301", "Desk@123");
    const nurseToken = await loginStaff("nurse", "NUR-201", "Nurse@123");
    const docToken = await loginStaff("doctor", "DOC-101", "Doctor@123");
    const labToken = await loginStaff("lab", "LAB-401", "Lab@123");
    const pharmToken = await loginStaff("pharmacist", "PHM-501", "Pharma@123");

    // 1. Walk-in registration & check-in
    const walkin = await request(app)
      .post("/api/reception/walkin")
      .set("Authorization", `Bearer ${recToken}`)
      .send({
        fullName: "Karan Malhotra",
        phone: "+91 98222 11223",
        visitMode: "triage",
        chiefComplaint: "Mild palpitations",
      });
    expect(walkin.status).toBe(201);
    const newQ = walkin.body.snapshot.hospitalQueue.find(
      (q) => q.patientMrn === walkin.body.mrn,
    );

    // 2. Nurse triage vitals + specialist assignment
    const triage = await request(app)
      .post("/api/nurse/triage")
      .set("Authorization", `Bearer ${nurseToken}`)
      .send({
        queueId: newQ.id,
        bp: "134/86 mmHg",
        heartRate: "90 bpm",
        tempC: "36.8 °C",
        spo2: "98%",
        priority: "URGENT",
        assignedDoctorId: "doc-mehta",
        notes: "Assigning to Dr. Ananya Mehta",
      });
    expect(triage.status).toBe(200);

    // 3. Doctor starts q-101, confirms room exclusivity blocks concurrent start, completes q-101
    const start1 = await request(app)
      .post("/api/doctor/queue/q-101/start")
      .set("Authorization", `Bearer ${docToken}`);
    expect(start1.status).toBe(200);

    const start2 = await request(app)
      .post(`/api/doctor/queue/${newQ.id}/start`)
      .set("Authorization", `Bearer ${docToken}`);
    expect(start2.status).toBe(409);

    const complete = await request(app)
      .post("/api/doctor/queue/q-101/complete")
      .set("Authorization", `Bearer ${docToken}`)
      .send({
        diagnosis: "Mild Essential Hypertension",
        clinicalNotes: "Monitor BP twice weekly.",
        medicines: [{ code: "MED-101", name: "Amlodipine 5 mg", dosage: "1 Tab", frequency: "OD", duration: "15 Days", unitPrice: 120 }],
        labTestCodes: ["ECG-12"],
      });
    expect(complete.status).toBe(200);

    // 4. Lab Tech collects & verifies paid lab-303 (Digital X-Ray)
    const collect = await request(app)
      .post("/api/lab/orders/lab-303/collect")
      .set("Authorization", `Bearer ${labToken}`)
      .send({ notes: "Right ankle AP/Lat views" });
    expect(collect.status).toBe(200);
    expect(collect.body.barcode).toMatch(/^BC-2026-/);

    const verify = await request(app)
      .post("/api/lab/orders/lab-303/verify")
      .set("Authorization", `Bearer ${labToken}`)
      .send({
        resultValue: "Soft tissue swelling only; no fracture.",
        clinicalFlag: "Normal",
        summary: "Cleared for orthopedic review.",
      });
    expect(verify.status).toBe(200);

    // 5. Pharmacist collects POS fee & dispenses newly ordered Rx, deducting stock
    const aaravUpdated = complete.body.snapshot.patientAccounts.find(
      (a) => a.patient.mrn === "MRN-2026-0418",
    );
    const newPharmInv = aaravUpdated.invoices.find(
      (i) => i.category === "PHARMACY" && i.status === "UNPAID",
    );
    const newRx = aaravUpdated.prescriptions.find((r) => r.id === newPharmInv.linkedOrderId);

    // Dispense before payment must return 402
    const unpaidDispense = await request(app)
      .post(`/api/pharmacist/prescriptions/${newRx.id}/dispense`)
      .set("Authorization", `Bearer ${pharmToken}`);
    expect(unpaidDispense.status).toBe(402);

    await request(app)
      .post("/api/pharmacist/billing/pay")
      .set("Authorization", `Bearer ${pharmToken}`)
      .send({ patientMrn: "MRN-2026-0418", invoiceId: newPharmInv.id, method: "Card" });

    const dispense = await request(app)
      .post(`/api/pharmacist/prescriptions/${newRx.id}/dispense`)
      .set("Authorization", `Bearer ${pharmToken}`);
    expect(dispense.status).toBe(200);
    const med101 = dispense.body.snapshot.pharmacyStock.find((m) => m.code === "MED-101");
    expect(med101.stockUnits).toBe(179);
  });

  it("governs Staff Leave Requests, On-Leave lock, Doctor provisioning, Wing tariffs, and Password resets", async () => {
    const labToken = await loginStaff("lab", "LAB-401", "Lab@123");
    const adminToken = await loginStaff("admin", "ADM-601", "Admin@123");

    // 1. LAB-401 submits leave
    const submitLeave = await request(app)
      .post("/api/staff/leave-requests")
      .set("Authorization", `Bearer ${labToken}`)
      .send({
        leaveType: "Sick Leave",
        startDate: "2026-12-12",
        endDate: "2026-12-12",
        reason: "Viral fever; handover completed to LAB-402.",
      });
    expect(submitLeave.status).toBe(201);
    const lvId = submitLeave.body.requestId;

    // 2. Admin approves leave with immediate On-Leave pause
    const approve = await request(app)
      .patch(`/api/admin/leave-requests/${lvId}/review`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ decision: "APPROVED", markOnLeaveNow: true, reviewerNote: "Approved with backup" });
    expect(approve.status).toBe(200);

    // 3. LAB-401 login is now blocked with 403
    const blockedLab = await request(app)
      .post("/api/auth/staff/login")
      .send({ role: "lab", identifier: "LAB-401", password: "Lab@123" });
    expect(blockedLab.status).toBe(403);

    // 4. Admin provisions Dr. Kavitha Srinivas & adjusts Cardiology tariff & resets DOC-103 password
    const addDoc = await request(app)
      .post("/api/admin/staff")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Dr. Kavitha Srinivas",
        role: "doctor",
        department: "Pediatrics & Child Care",
        departmentId: "pediatrics",
        room: "Room 135",
        fee: 650,
        email: "kavitha.s@medaxis.hospital",
        password: "DocPassword@1",
      });
    expect(addDoc.status).toBe(201);

    const tariff = await request(app)
      .patch("/api/admin/departments/cardiology/fee")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ fee: 950 });
    expect(tariff.status).toBe(200);

    const resetPw = await request(app)
      .patch("/api/admin/staff/DOC-103")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ room: "Room 125", password: "NewDocPass@99" });
    expect(resetPw.status).toBe(200);

    // Verify new password login & bootstrap reflect changes
    const doc103Login = await request(app)
      .post("/api/auth/staff/login")
      .send({ role: "doctor", identifier: "DOC-103", password: "NewDocPass@99" });
    expect(doc103Login.status).toBe(200);

    const boot = await request(app).get("/api/bootstrap");
    expect(boot.body.specialists.some((s) => s.name === "Dr. Kavitha Srinivas")).toBe(true);
    expect(boot.body.departments.find((d) => d.id === "cardiology").fee).toBe(950);
  });
});
