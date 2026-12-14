import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  buildRevenueCsvContent,
  computeHospitalAnalytics,
  downloadCsvFile,
} from "../adminUtils.js";

function AdminRevenueLedgerPage() {
  const {
    staffUser,
    patientAccounts,
    hospitalQueue,
    pharmacyStock,
    staffRoster,
    specialists,
    leaveRequests,
    getDoctorScheduleStatus,
    setPatientBillingHold,
  } = useHospitalSession();

  const [ledgerView, setLedgerView] = useState("INVOICES");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [accountQuery, setAccountQuery] = useState("");
  const [holdReasonDrafts, setHoldReasonDrafts] = useState({});
  const [banner, setBanner] = useState(null);
  const [printDoc, setPrintDoc] = useState(null);

  const analytics = computeHospitalAnalytics({
    patientAccounts,
    hospitalQueue,
    pharmacyStock,
    staffRoster,
    specialists,
    leaveRequests,
    getDoctorScheduleStatus,
  });

  const query = searchQuery.trim().toLowerCase();
  const visibleInvoices = analytics.allInvoices
    .filter((inv) => statusFilter === "ALL" || inv.status === statusFilter)
    .filter((inv) => categoryFilter === "ALL" || inv.category === categoryFilter)
    .filter(
      (inv) =>
        !query ||
        inv.id.toLowerCase().includes(query) ||
        inv.patientName.toLowerCase().includes(query) ||
        inv.patientMrn.toLowerCase().includes(query) ||
        inv.description.toLowerCase().includes(query),
    );

  const heldAccountsCount = patientAccounts.filter(
    (acc) => acc.patient.hasEmergencyDebt,
  ).length;
  const normalizedAccQuery = accountQuery.trim().toLowerCase();
  const visiblePatientAccounts = patientAccounts.filter(
    (acc) =>
      !normalizedAccQuery ||
      acc.patient.mrn.toLowerCase().includes(normalizedAccQuery) ||
      acc.patient.fullName.toLowerCase().includes(normalizedAccQuery) ||
      String(acc.patient.phone || "").toLowerCase().includes(normalizedAccQuery),
  );

  function handleExportCsv() {
    const csvContent = buildRevenueCsvContent(visibleInvoices);
    downloadCsvFile({
      filename: "medaxis-revenue-ledger.csv",
      content: csvContent,
    });
    setBanner({
      type: "success",
      text: `Exported ${visibleInvoices.length} revenue ledger record(s) to CSV.`,
    });
  }

  function handleToggleHold(acc) {
    const nextHold = !acc.patient.hasEmergencyDebt;
    const res = setPatientBillingHold({
      mrn: acc.patient.mrn,
      hasEmergencyDebt: nextHold,
      reason: holdReasonDrafts[acc.patient.mrn] || "",
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `${res.hasEmergencyDebt ? "Applied" : "Cleared"} emergency billing hold for ${res.patientName} (${res.mrn}).`,
    });
  }

  const receptionCollected =
    analytics.revenueByCategory.CONSULTATION.collected +
    analytics.revenueByCategory.LAB.collected;
  const pharmacyCollected = analytics.revenueByCategory.PHARMACY.collected;

  function handlePrintAuditSheet() {
    setPrintDoc({
      type: "admin_audit",
      title: "Hospital Consolidated Financial Audit Report",
      patient: {
        mrn: staffUser?.staffId || "ADM-601",
        fullName: staffUser?.name || "Hospital Administration",
        phone: "MedAxis Operations Desk",
      },
      payload: {
        generatedBy: staffUser?.name || "Hospital Admin",
        scopeLabel: "Reception Consultations, Diagnostics Lab & Pharmacy POS",
        rows: [
          {
            label: "OPD Consultations (Front Desk Reception)",
            collected: analytics.revenueByCategory.CONSULTATION.collected,
            unpaid: analytics.revenueByCategory.CONSULTATION.unpaid,
          },
          {
            label: "Diagnostics Lab Panels (Front Desk Reception)",
            collected: analytics.revenueByCategory.LAB.collected,
            unpaid: analytics.revenueByCategory.LAB.unpaid,
          },
          {
            label: "Hospital Pharmacy POS & Direct Refills",
            collected: analytics.revenueByCategory.PHARMACY.collected,
            unpaid: analytics.revenueByCategory.PHARMACY.unpaid,
          },
          {
            label: "CONSOLIDATED HOSPITAL TOTAL",
            collected: analytics.totalCollected,
            unpaid: analytics.totalPending,
          },
        ],
        methodSplit: `UPI ₹${analytics.revenueByMethod.UPI} • Cash ₹${analytics.revenueByMethod.Cash} • Card ₹${analytics.revenueByMethod.Card}`,
      },
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Total Hospital Revenue</span>
          <strong
            className="st-kpi-value mono-code"
            style={{ color: "var(--status-ready)" }}
          >
            ₹{analytics.totalCollected}
          </strong>
          <span className="st-kpi-sub" data-testid="admin-revenue-methods">
            UPI ₹{analytics.revenueByMethod.UPI} • Cash ₹
            {analytics.revenueByMethod.Cash} • Card ₹
            {analytics.revenueByMethod.Card}
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Pending Hospital Dues</span>
          <strong className="st-kpi-value mono-code" style={{ color: "var(--status-urgent)" }}>
            ₹{analytics.totalPending}
          </strong>
          <span className="st-kpi-sub">
            Open bills awaiting Reception or Pharmacy POS
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Front Desk Counter</span>
          <strong className="st-kpi-value mono-code">₹{receptionCollected}</strong>
          <span className="st-kpi-sub">
            Consults ₹{analytics.revenueByCategory.CONSULTATION.collected} + Lab ₹
            {analytics.revenueByCategory.LAB.collected}
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Pharmacy POS Counter</span>
          <strong className="st-kpi-value mono-code">₹{pharmacyCollected}</strong>
          <span className="st-kpi-sub">
            Pending POS bills: ₹{analytics.revenueByCategory.PHARMACY.unpaid}
          </span>
        </div>
      </div>

      {banner && (
        <div
          className={
            banner.type === "error"
              ? "st-locked-banner"
              : "st-banner-success"
          }
          role="status"
        >
          <i
            className={
              banner.type === "error"
                ? "fa-solid fa-triangle-exclamation"
                : "fa-solid fa-circle-check"
            }
          />
          <span>{banner.text}</span>
        </div>
      )}

      <div className="st-subtabs" role="tablist" aria-label="Revenue and Patient Billing Views">
        <button
          type="button"
          role="tab"
          aria-selected={ledgerView === "INVOICES"}
          className={`st-subtab-btn ${ledgerView === "INVOICES" ? "is-active" : ""}`}
          onClick={() => setLedgerView("INVOICES")}
        >
          Invoices &amp; Counter Receipts ({analytics.allInvoices.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={ledgerView === "PATIENTS"}
          className={`st-subtab-btn ${ledgerView === "PATIENTS" ? "is-active" : ""}`}
          onClick={() => setLedgerView("PATIENTS")}
        >
          Patient Accounts &amp; Holds ({heldAccountsCount} Held)
        </button>
      </div>

      {ledgerView === "PATIENTS" ? (
        <section
          className="st-card"
          style={{ display: "grid", gap: "14px" }}
          data-testid="admin-patient-accounts"
        >
          <div
            className="st-toolbar"
            style={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "1.05rem" }}>
                Hospital Patient Census &amp; Emergency Debt Holds
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Review registered MRN accounts, unsettled balances, and grant or revoke booking holds.
              </p>
            </div>
            <input
              type="search"
              className="st-input"
              style={{ maxWidth: "280px" }}
              placeholder="Search MRN, patient name, phone..."
              aria-label="Search patient census"
              value={accountQuery}
              onChange={(e) => setAccountQuery(e.target.value)}
            />
          </div>

          <div className="st-table-wrap">
            <table className="st-table" data-testid="admin-patient-table">
              <thead>
                <tr>
                  <th>MRN</th>
                  <th>Patient &amp; Contact</th>
                  <th>Visits</th>
                  <th>Paid / Pending</th>
                  <th>Clearance &amp; Override</th>
                </tr>
              </thead>
              <tbody>
                {visiblePatientAccounts.map((acc) => {
                  const invs = acc.invoices || [];
                  const paidSum = invs
                    .filter((i) => i.status === "PAID")
                    .reduce((s, i) => s + i.amount, 0);
                  const unpaidSum = invs
                    .filter((i) => i.status !== "PAID")
                    .reduce((s, i) => s + i.amount, 0);
                  const isHeld = Boolean(acc.patient.hasEmergencyDebt);
                  return (
                    <tr key={acc.patient.mrn}>
                      <td className="mono-code">
                        <strong>{acc.patient.mrn}</strong>
                      </td>
                      <td>
                        <strong>{acc.patient.fullName}</strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          {acc.patient.phone}
                        </div>
                      </td>
                      <td>{(acc.appointments || []).length} OPD</td>
                      <td className="mono-code">
                        <span style={{ color: "var(--status-ready)" }}>
                          ₹{paidSum} Paid
                        </span>
                        {unpaidSum > 0 && (
                          <div style={{ fontSize: "0.76rem", color: "var(--status-urgent)" }}>
                            ₹{unpaidSum} Unpaid
                          </div>
                        )}
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            flexWrap: "wrap",
                            alignItems: "center",
                          }}
                        >
                          <span
                            className={`st-badge ${
                              isHeld ? "EMERGENCY" : "FOLLOW_UP"
                            }`}
                          >
                            {isHeld ? "Emergency Debt Hold" : "Clearance: Active"}
                          </span>
                          <input
                            type="text"
                            aria-label={`Hold override note for ${acc.patient.mrn}`}
                            className="st-input"
                            style={{ maxWidth: "180px", padding: "5px 8px" }}
                            placeholder="Audit note..."
                            value={holdReasonDrafts[acc.patient.mrn] || ""}
                            onChange={(e) =>
                              setHoldReasonDrafts((prev) => ({
                                ...prev,
                                [acc.patient.mrn]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className={`st-btn ${
                              isHeld ? "st-btn-primary" : "st-btn-danger"
                            }`}
                            aria-label={`${
                              isHeld ? "Clear Billing Hold" : "Apply Debt Hold"
                            } ${acc.patient.mrn}`}
                            onClick={() => handleToggleHold(acc)}
                          >
                            {isHeld ? "Clear Billing Hold" : "Apply Debt Hold"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <div className="st-tab-bar" role="tablist" aria-label="Ledger Status Filters">
              {["ALL", "PAID", "UNPAID"].map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  className={`st-tab-btn ${statusFilter === status ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "ALL" ? "All Bills" : status === "PAID" ? "Settled" : "Unpaid"}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter revenue category"
              className="st-input"
              style={{ width: "165px" }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Departments</option>
              <option value="CONSULTATION">Consultations</option>
              <option value="LAB">Diagnostics Lab</option>
              <option value="PHARMACY">Pharmacy POS</option>
            </select>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="search"
              className="st-input"
              style={{ maxWidth: "250px" }}
              placeholder="Search invoice, patient, MRN..."
              aria-label="Search hospital revenue ledger"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className="st-btn"
              onClick={handleExportCsv}
            >
              <i className="fa-solid fa-file-csv" />
              Export CSV
            </button>
            <button
              type="button"
              className="st-btn st-btn-primary"
              onClick={handlePrintAuditSheet}
            >
              <i className="fa-solid fa-print" />
              Print Audit Report
            </button>
          </div>
        </div>

        <div className="st-table-wrap">
          <table className="st-table" data-testid="admin-revenue-table">
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Patient</th>
                <th>Category</th>
                <th>Description &amp; Counter</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleInvoices.map((inv) => (
                <tr key={`${inv.patientMrn}-${inv.id}`}>
                  <td className="mono-code">
                    <strong>{inv.id}</strong>
                    <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                      {inv.date}
                    </div>
                  </td>
                  <td>
                    <strong>{inv.patientName}</strong>
                    <div className="mono-code" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                      {inv.patientMrn}
                    </div>
                  </td>
                  <td>
                    <span className="st-badge STANDARD">{inv.category}</span>
                  </td>
                  <td>
                    <div>{inv.description}</div>
                    <small style={{ color: "var(--ink-muted)" }}>
                      {inv.counter}
                      {inv.paidMethod ? ` • Paid via ${inv.paidMethod}` : ""}
                    </small>
                  </td>
                  <td className="mono-code">
                    <strong>₹{inv.amount}</strong>
                  </td>
                  <td>
                    <span
                      className={`st-badge ${
                        inv.status === "PAID" ? "FOLLOW_UP" : "URGENT"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </section>
      )}

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default AdminRevenueLedgerPage;
