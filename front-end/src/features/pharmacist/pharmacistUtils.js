import { findAllergyMedConflicts } from "../shared/hospitalSessionHelpers.js";

const STATUS_LABELS = {
  POS_PAYMENT_REFILL: "Refill • POS Unpaid",
  POS_PAYMENT_DUE: "POS Payment Due",
  READY_TO_DISPENSE: "Paid • Ready to Dispense",
  DISPENSED: "Dispensed",
  ACTIVE_STANDING: "Chronic Rx (Valid Refills)",
};

const ORDER_PRIORITY = {
  POS_PAYMENT_REFILL: 0,
  READY_TO_DISPENSE: 1,
  POS_PAYMENT_DUE: 2,
  DISPENSED: 3,
  ACTIVE_STANDING: 4,
};

export function formatPharmacyStatusLabel(status) {
  return STATUS_LABELS[status] || status || "Pending";
}

export function isActionablePharmacyOrder(order) {
  return [
    "POS_PAYMENT_REFILL",
    "POS_PAYMENT_DUE",
    "READY_TO_DISPENSE",
  ].includes(order?.effectiveStatus);
}

export function resolveMedicineStock(medName, pharmacyStock = []) {
  const match = pharmacyStock.find(
    (s) => s.name.toLowerCase() === String(medName || "").toLowerCase(),
  );
  if (!match) {
    return {
      code: null,
      stockUnits: null,
      reorderLevel: null,
      unitPrice: 240,
      batchNo: "EXT-FORM",
      status: "OK",
      label: "Formulary Verified",
    };
  }
  if (match.stockUnits <= 0) {
    return { ...match, status: "OUT", label: "Out of Stock (0)" };
  }
  if (match.stockUnits <= match.reorderLevel) {
    return {
      ...match,
      status: "LOW",
      label: `Low Stock (${match.stockUnits})`,
    };
  }
  return {
    ...match,
    status: "OK",
    label: `In Stock (${match.stockUnits})`,
  };
}

/**
 * Normalizes patient prescriptions across all hospital accounts with linked POS
 * invoice state, allergy conflict alerts, and live shelf stock checks.
 */
export function buildPharmacyOrders(
  patientAccounts = [],
  pharmacyStock = [],
) {
  const orders = [];

  for (const acc of patientAccounts) {
    const pharmacyInvoices = (acc.invoices || []).filter(
      (inv) => inv.category === "PHARMACY",
    );

    for (const rx of acc.prescriptions || []) {
      const unpaidInvoice =
        pharmacyInvoices.find(
          (inv) => inv.status === "UNPAID" && inv.linkedRxId === rx.id,
        ) || null;
      const latestPaidInvoice =
        pharmacyInvoices.find(
          (inv) => inv.status === "PAID" && inv.linkedRxId === rx.id,
        ) || null;

      let effectiveStatus = "ACTIVE_STANDING";
      if (unpaidInvoice) {
        effectiveStatus =
          unpaidInvoice.isRefill || rx.dispenseStatus === "REFILL_QUEUED"
            ? "POS_PAYMENT_REFILL"
            : "POS_PAYMENT_DUE";
      } else if (
        rx.dispenseStatus === "READY_TO_DISPENSE" ||
        rx.dispenseStatus === "READY_FOR_REFILL" ||
        rx.dispenseStatus === "PENDING_DISPENSE" ||
        rx.dispenseStatus === "REFILL_QUEUED"
      ) {
        effectiveStatus = "READY_TO_DISPENSE";
      } else if (
        rx.dispenseStatus === "DISPENSED" ||
        rx.status === "COMPLETED"
      ) {
        effectiveStatus = "DISPENSED";
      }

      const itemStocks = (rx.items || []).map((med) => ({
        ...med,
        stock: resolveMedicineStock(med.name, pharmacyStock),
      }));

      const allergyConflict = findAllergyMedConflicts(
        acc.patient.allergies,
        rx.items || [],
      );
      const refillsRemaining = Math.max(
        0,
        (rx.maxRefills || 0) - (rx.refillsUsed || 0),
      );

      orders.push({
        key: `${acc.patient.mrn}::${rx.id}`,
        acc,
        patient: acc.patient,
        rx,
        unpaidInvoice,
        latestPaidInvoice,
        effectiveStatus,
        isRefillOrder:
          Boolean(unpaidInvoice?.isRefill) ||
          rx.dispenseStatus === "REFILL_QUEUED" ||
          rx.dispenseStatus === "READY_FOR_REFILL",
        allergyConflict,
        itemStocks,
        refillsRemaining,
      });
    }
  }

  return orders.sort((a, b) => {
    const rankA = ORDER_PRIORITY[a.effectiveStatus] ?? 9;
    const rankB = ORDER_PRIORITY[b.effectiveStatus] ?? 9;
    if (rankA !== rankB) return rankA - rankB;
    return String(b.rx.issuedDate || "").localeCompare(
      String(a.rx.issuedDate || ""),
    );
  });
}

export function matchesPharmacySearch(order, query) {
  const clean = String(query || "").trim().toLowerCase();
  if (!clean) return true;
  const { patient, rx, unpaidInvoice } = order;
  return [
    patient.fullName,
    patient.mrn,
    rx.id,
    rx.doctorName,
    rx.department,
    rx.diagnosis,
    unpaidInvoice?.id,
    ...(rx.items || []).map((m) => m.name),
  ]
    .filter(Boolean)
    .some((val) => String(val).toLowerCase().includes(clean));
}

export function buildPharmacyReceiptDoc({ patient, invoice }) {
  return {
    type: "receipt",
    title: `Pharmacy POS Receipt — ${invoice.id}`,
    patient,
    payload: invoice,
  };
}

export function buildPharmacyRxCopyDoc({ patient, rx }) {
  return {
    type: "prescription",
    title: `Dispensed Medication Copy (${rx.id.toUpperCase()})`,
    patient,
    payload: rx,
  };
}
