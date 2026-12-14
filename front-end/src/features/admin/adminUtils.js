import { DEPARTMENTS, SPECIALISTS } from "../homepage/hospitalData.js";

/**
 * Aggregates live operational metrics across OPD queues, diagnostics lab,
 * pharmacy POS & inventory, staff roster, and hospital-wide revenue.
 */
export function computeHospitalAnalytics({
  patientAccounts = [],
  hospitalQueue = [],
  pharmacyStock = [],
  staffRoster = [],
  specialists = SPECIALISTS,
  leaveRequests = [],
  getDoctorScheduleStatus,
}) {
  const emergencyCount = hospitalQueue.filter(
    (q) => q.priority === "EMERGENCY",
  ).length;
  const awaitingTriage = hospitalQueue.filter(
    (q) => q.triageStatus === "AWAITING_TRIAGE",
  ).length;
  const readyForDoctor = hospitalQueue.filter(
    (q) => q.triageStatus === "READY_FOR_DOCTOR",
  ).length;
  const inConsultation = hospitalQueue.filter(
    (q) => q.triageStatus === "IN_CONSULTATION",
  ).length;

  const allInvoices = patientAccounts.flatMap((acc) =>
    (acc.invoices || []).map((inv) => ({
      ...inv,
      patientName: acc.patient.fullName,
      patientMrn: acc.patient.mrn,
    })),
  );

  const revenueByCategory = {
    CONSULTATION: { collected: 0, unpaid: 0, count: 0 },
    LAB: { collected: 0, unpaid: 0, count: 0 },
    PHARMACY: { collected: 0, unpaid: 0, count: 0 },
  };
  const revenueByMethod = { UPI: 0, Cash: 0, Card: 0 };

  let totalCollected = 0;
  let totalPending = 0;

  for (const inv of allInvoices) {
    const bucket = revenueByCategory[inv.category] || {
      collected: 0,
      unpaid: 0,
      count: 0,
    };
    bucket.count += 1;
    if (inv.status === "PAID") {
      bucket.collected += inv.amount;
      totalCollected += inv.amount;
      if (inv.paidMethod && revenueByMethod[inv.paidMethod] !== undefined) {
        revenueByMethod[inv.paidMethod] += inv.amount;
      }
    } else {
      bucket.unpaid += inv.amount;
      totalPending += inv.amount;
    }
    revenueByCategory[inv.category] = bucket;
  }

  const allLabs = patientAccounts.flatMap((acc) => acc.labOrders || []);
  const labAwaitingPay = allLabs.filter(
    (l) => !l.isPaid || l.status === "AWAITING_PAYMENT",
  ).length;
  const labReadySample = allLabs.filter(
    (l) => l.status === "READY_FOR_SAMPLE",
  ).length;
  const labInAnalysis = allLabs.filter(
    (l) => l.status === "SAMPLE_COLLECTED",
  ).length;
  const labVerified = allLabs.filter((l) => l.status === "REPORT_READY").length;

  const allRx = patientAccounts.flatMap((acc) => acc.prescriptions || []);
  const rxDispensed = allRx.filter(
    (rx) => rx.dispenseStatus === "DISPENSED" || rx.status === "COMPLETED",
  ).length;
  const rxPending = allRx.filter((rx) =>
    [
      "PENDING_DISPENSE",
      "READY_TO_DISPENSE",
      "REFILL_QUEUED",
      "READY_FOR_REFILL",
    ].includes(rx.dispenseStatus),
  ).length;

  const lowStockItems = pharmacyStock.filter(
    (s) => s.stockUnits > 0 && s.stockUnits <= s.reorderLevel,
  );
  const outStockItems = pharmacyStock.filter((s) => s.stockUnits <= 0);

  const activeStaffCount = staffRoster.filter(
    (s) => s.active !== false,
  ).length;
  const onLeaveCount = staffRoster.length - activeStaffCount;

  const clinicalSpecialists = specialists.filter(
    (s) => s.departmentId !== "diagnostics",
  );
  const delayedDoctors = clinicalSpecialists
    .map((doc) => ({
      doc,
      schedule: getDoctorScheduleStatus ? getDoctorScheduleStatus(doc.id) : { delayMinutes: 0 },
    }))
    .filter((d) => d.schedule.delayMinutes > 0);

  const bottlenecks = [];
  if (emergencyCount > 0) {
    bottlenecks.push({
      id: "alert-emergency",
      severity: "EMERGENCY",
      module: "Triage & OPD",
      title: `${emergencyCount} Emergency Priority Case(s) Active`,
      detail: "Priority clinical suites notified for rapid intervention.",
      targetPath: "/admin/departments",
    });
  }
  for (const delayed of delayedDoctors) {
    bottlenecks.push({
      id: `alert-delay-${delayed.doc.id}`,
      severity: "URGENT",
      module: "OPD Room Schedule",
      title: `${delayed.doc.name} (${delayed.doc.room}) Running +${delayed.schedule.delayMinutes}m Late`,
      detail: delayed.schedule.reason || "Consultation overrun impacting queue wait times.",
      targetPath: "/admin/departments",
    });
  }
  if (outStockItems.length > 0) {
    bottlenecks.push({
      id: "alert-out-stock",
      severity: "EMERGENCY",
      module: "Hospital Pharmacy",
      title: `${outStockItems.length} Formulary Medicine Out of Stock`,
      detail: outStockItems.map((m) => `${m.name} (${m.code})`).join(", "),
      targetPath: "/admin/audit",
    });
  }
  if (lowStockItems.length > 0) {
    bottlenecks.push({
      id: "alert-low-stock",
      severity: "URGENT",
      module: "Hospital Pharmacy",
      title: `${lowStockItems.length} Low-Stock Formulation Alert(s)`,
      detail: lowStockItems
        .map((m) => `${m.name} (${m.stockUnits} left)`)
        .join(", "),
      targetPath: "/admin/revenue",
    });
  }
  if (labAwaitingPay > 0) {
    bottlenecks.push({
      id: "alert-lab-unpaid",
      severity: "STANDARD",
      module: "Reception & Lab Gate",
      title: `${labAwaitingPay} Lab Test(s) Locked Pending Reception Payment`,
      detail: "Clear fee at Front Desk Reception to unlock sample collection.",
      targetPath: "/admin/revenue",
    });
  }

  const pendingLeaveCount = leaveRequests.filter(
    (req) => req.status === "PENDING",
  ).length;
  if (pendingLeaveCount > 0) {
    bottlenecks.push({
      id: "alert-pending-leaves",
      severity: "URGENT",
      module: "Staff & Shift Governance",
      title: `${pendingLeaveCount} Pending Staff Leave Request(s)`,
      detail: "Review requests in Staff & Shifts Directory -> Leave Requests.",
      targetPath: "/admin/staff?tab=leaves",
    });
  }

  return {
    totalQueue: hospitalQueue.length,
    emergencyCount,
    awaitingTriage,
    readyForDoctor,
    inConsultation,
    allInvoices,
    revenueByCategory,
    revenueByMethod,
    totalCollected,
    totalPending,
    labAwaitingPay,
    labReadySample,
    labInAnalysis,
    labVerified,
    rxDispensed,
    rxPending,
    lowStockCount: lowStockItems.length,
    outStockCount: outStockItems.length,
    activeStaffCount,
    onLeaveCount,
    pendingLeaveCount,
    delayedDoctorsCount: delayedDoctors.length,
    bottlenecks,
  };
}

export function computeWingMetrics({
  hospitalQueue = [],
  staffRoster = [],
  specialists = SPECIALISTS,
  departments = DEPARTMENTS,
}) {
  return departments.map((dept) => {
    const deptSpecs = specialists.filter((s) => s.departmentId === dept.id);
    const queuedPatients = hospitalQueue.filter(
      (q) => q.departmentId === dept.id,
    ).length;
    const assignedStaff = staffRoster.filter(
      (s) =>
        s.active !== false &&
        (s.departmentId === dept.id ||
          String(s.department || "")
            .toLowerCase()
            .includes(dept.code.toLowerCase()) ||
          String(s.department || "")
            .toLowerCase()
            .includes(dept.name.split(" ")[0].toLowerCase())),
    ).length;
    return {
      ...dept,
      specialists: deptSpecs,
      queuedPatients,
      assignedStaff: Math.max(assignedStaff, deptSpecs.length),
    };
  });
}

export function buildUnifiedHospitalAuditLog({
  triageLog = [],
  doctorConsultations = [],
  patientAccounts = [],
  adminAuditLog = [],
}) {
  const entries = [];

  for (const adm of adminAuditLog) {
    entries.push({
      id: adm.id,
      module: "Admin Governance",
      actor: adm.actor,
      title: adm.title,
      detail: adm.summary,
      timestamp: adm.timestamp,
      tone: "ADMIN",
    });
  }

  for (const log of triageLog) {
    entries.push({
      id: `tri-${log.id}`,
      module: "Nurse Triage",
      actor: log.nurseName || "Triage Nurse",
      title: `${log.patientName} (${log.token}) — ${log.priority}`,
      detail: `${log.departmentName} • Assigned ${log.doctorName} • BP ${log.bp || "--"} • ${log.notes || ""}`,
      timestamp: log.assessedAt || "Today",
      tone: log.priority || "STANDARD",
    });
  }

  for (const con of doctorConsultations) {
    entries.push({
      id: `con-${con.id}`,
      module: "Doctor Consults",
      actor: con.doctorName,
      title: `Completed Consult — ${con.patientName} (${con.patientMrn})`,
      detail: `${con.diagnosis} • ${con.prescribedCount || 0} Rx, ${con.labCount || 0} Lab(s)`,
      timestamp: con.completedAt || "Today",
      tone: "READY_FOR_DOCTOR",
    });
  }

  for (const acc of patientAccounts) {
    for (const lab of acc.labOrders || []) {
      if (lab.status === "REPORT_READY") {
        entries.push({
          id: `lab-${acc.patient.mrn}-${lab.id}`,
          module: "Diagnostics Lab",
          actor: lab.verifiedBy || "Lab Tech",
          title: `Verified ${lab.testCode} — ${acc.patient.fullName}`,
          detail: lab.summary,
          timestamp: lab.verifiedAt || lab.orderedDate,
          tone: "REPORT_READY",
        });
      }
    }
    for (const rx of acc.prescriptions || []) {
      if (rx.dispenseStatus === "DISPENSED") {
        entries.push({
          id: `rx-${acc.patient.mrn}-${rx.id}`,
          module: "Pharmacy",
          actor: rx.dispensedBy || "Hospital Pharmacy",
          title: `Dispensed ${rx.id.toUpperCase()} — ${acc.patient.fullName}`,
          detail: `${rx.diagnosis} (${(rx.items || []).map((i) => i.name).join(", ")})`,
          timestamp: rx.dispensedAt || rx.issuedDate,
          tone: "DISPENSED",
        });
      }
    }
  }

  return entries;
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function buildRevenueCsvContent(invoices = []) {
  const headers = [
    "Invoice ID",
    "Date",
    "Patient Name",
    "MRN",
    "Category",
    "Description",
    "Counter",
    "Payment Method",
    "Amount (INR)",
    "Status",
  ];
  const rows = invoices.map((inv) => [
    inv.id,
    inv.date,
    inv.patientName,
    inv.patientMrn,
    inv.category,
    inv.description,
    inv.counter,
    inv.paidMethod || "",
    inv.amount,
    inv.status,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

export function buildAuditCsvContent(entries = []) {
  const headers = ["Entry ID", "Module", "Actor", "Timestamp", "Title", "Detail"];
  const rows = entries.map((entry) => [
    entry.id,
    entry.module,
    entry.actor,
    entry.timestamp,
    entry.title,
    entry.detail,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

export function downloadCsvFile({ filename, content }) {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return false;
  }
  try {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(url);
    }
    return true;
  } catch {
    return false;
  }
}
