import { LAB_TEST_CATALOG } from "../shared/hospitalSessionHelpers.js";

const PRIORITY_RANK = {
  EMERGENCY: 0,
  URGENT: 1,
  STANDARD: 2,
  FOLLOW_UP: 3,
  PENDING: 4,
};

const LAB_STATUS_LABELS = {
  AWAITING_PAYMENT: "Awaiting Payment",
  READY_FOR_SAMPLE: "Ready for Sample",
  SAMPLE_COLLECTED: "Sample Collected",
  REPORT_READY: "Report Verified",
};

const SAMPLE_TYPE_BY_CODE = new Map(
  LAB_TEST_CATALOG.map((item) => [item.code, item.sampleType]),
);

export const REJECTION_REASONS = [
  "Hemolyzed / Clotted Specimen",
  "Insufficient Sample Volume",
  "Patient Not Fasting",
  "Contaminated / Mislabeled Tube",
];

const BENCH_BY_CODE = {
  "CBC-01": "Hematology 5-Part Counter",
  "LIP-04": "Biochemistry AutoAnalyzer",
  "CMP-02": "Biochemistry AutoAnalyzer",
  "TROP-I": "STAT Chem-Immunoassay Bench",
  "TSH-01": "Endocrine Immunoassay Bench",
  "ECG-12": "12-Lead Digital ECG Console",
  "XRY-01": "Digital DR Radiology Console",
};

export const LAB_IMPRESSION_PRESETS = [
  {
    label: "Normal Limits",
    text: "All evaluated diagnostic parameters are within normal clinical reference limits.",
  },
  {
    label: "Borderline Review",
    text: "Mild borderline deviation noted; recommend routine physician review during consultation.",
  },
  {
    label: "Critical Flag Alert",
    text: "Significant out-of-range diagnostic marker flagged for immediate attending physician review.",
  },
  {
    label: "Clinical Correlation",
    text: "Interpret quantitative findings alongside presenting symptoms, vital signs, and medication history.",
  },
];

export function getLabBenchName(testCode) {
  return BENCH_BY_CODE[testCode] || "Central Diagnostic Bench";
}

export function formatLabStatusLabel(status) {
  return LAB_STATUS_LABELS[status] || status || "Pending";
}

export function getLabSampleType(testCode) {
  return SAMPLE_TYPE_BY_CODE.get(testCode) || "Clinical Specimen";
}

export function buildSpecimenLabelDoc({ patient, lab, sampleType }) {
  return {
    type: "specimen_label",
    title: `Specimen Barcode Label — ${lab.testCode}`,
    patient,
    payload: {
      sampleBarcode: lab.sampleBarcode,
      testCode: lab.testCode,
      testName: lab.testName,
      sampleType: sampleType || getLabSampleType(lab.testCode),
      orderedBy: lab.orderedBy,
      orderedDate: lab.orderedDate,
      sampleCollectedBy: lab.sampleCollectedBy,
      sampleCollectedAt: lab.sampleCollectedAt,
    },
  };
}

/**
 * Flattens all patient diagnostic test orders into a sorted worklist
 * enriched with patient demographics, sampleType, and active OPD queue context.
 */
export function buildLabWorklist(patientAccounts = [], hospitalQueue = []) {
  const queueByMrn = new Map();
  for (const q of hospitalQueue) {
    if (!queueByMrn.has(q.patientMrn)) {
      queueByMrn.set(q.patientMrn, q);
    }
  }

  const rows = [];
  for (const acc of patientAccounts) {
    const queueEntry = queueByMrn.get(acc.patient.mrn) || acc.liveQueue || null;
    const priority = queueEntry?.priority || "STANDARD";
    const priorityRank = PRIORITY_RANK[priority] ?? 5;

    for (const lab of acc.labOrders || []) {
      const hasAbnormalFlag =
        Array.isArray(lab.findings) &&
        lab.findings.some((f) => f.flag === "High" || f.flag === "Low");

      rows.push({
        key: `${acc.patient.mrn}::${lab.id}`,
        acc,
        patient: acc.patient,
        lab,
        sampleType: getLabSampleType(lab.testCode),
        queueEntry,
        priority,
        priorityRank,
        hasAbnormalFlag,
      });
    }
  }

  return rows.sort((a, b) => {
    if (a.priorityRank !== b.priorityRank) {
      return a.priorityRank - b.priorityRank;
    }
    return String(b.lab.orderedDate || "").localeCompare(
      String(a.lab.orderedDate || ""),
    );
  });
}

export function matchesLabSearch(item, query) {
  const clean = String(query || "").trim().toLowerCase();
  if (!clean) return true;
  const { patient, lab, sampleType } = item;
  return [
    patient.fullName,
    patient.mrn,
    lab.testCode,
    lab.testName,
    sampleType,
    lab.orderedBy,
    lab.sampleBarcode,
    lab.id,
  ]
    .filter(Boolean)
    .some((val) => String(val).toLowerCase().includes(clean));
}
