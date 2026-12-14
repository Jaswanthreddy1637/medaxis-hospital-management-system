import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

function ReceptionBillingPage() {
  const {
    patientAccounts,
    collectReceptionPayment,
    collectAllPatientReceptionBills,
  } = useHospitalSession();
  const [statusFilter, setStatusFilter] = useState("UNPAID");
  const [searchTerm, setSearchTerm] = useState("");
  const [methodByInvoice, setMethodByInvoice] = useState({});
  const [bulkMethodByMrn, setBulkMethodByMrn] = useState({});
  const [printDoc, setPrintDoc] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const counterInvoices = patientAccounts.flatMap((acc) =>
    acc.invoices
      .filter((inv) => inv.category !== "PHARMACY")
      .map((inv) => ({
        ...inv,
        patient: acc.patient,
        patientName: acc.patient.fullName,
        patientMrn: acc.patient.mrn,
      })),
  );

  const unpaidInvoices = counterInvoices.filter((i) => i.status === "UNPAID");
  const paidInvoices = counterInvoices.filter((i) => i.status === "PAID");

  const totalDue = unpaidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const totalCollected = paidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const upiTotal = paidInvoices
    .filter((i) => i.paidMethod === "UPI")
    .reduce((sum, i) => sum + i.amount, 0);
  const cashTotal = paidInvoices
    .filter((i) => i.paidMethod === "Cash")
    .reduce((sum, i) => sum + i.amount, 0);
  const cardTotal = paidInvoices
    .filter((i) => i.paidMethod === "Card")
    .reduce((sum, i) => sum + i.amount, 0);

  const groupedUnpaidPatients = Object.values(
    unpaidInvoices.reduce((acc, inv) => {
      if (!acc[inv.patientMrn]) {
        acc[inv.patientMrn] = {
          patientMrn: inv.patientMrn,
          patientName: inv.patientName,
          invoices: [],
          totalAmount: 0,
        };
      }
      acc[inv.patientMrn].invoices.push(inv);
      acc[inv.patientMrn].totalAmount += inv.amount;
      return acc;
    }, {}),
  ).filter((group) => group.invoices.length > 1);

  const query = searchTerm.trim().toLowerCase();
  const baseList =
    statusFilter === "UNPAID"
      ? unpaidInvoices
      : statusFilter === "PAID"
        ? paidInvoices
        : counterInvoices;

  const visibleInvoices = baseList
    .filter(
      (inv) =>
        !query ||
        inv.id.toLowerCase().includes(query) ||
        inv.patientName.toLowerCase().includes(query) ||
        inv.patientMrn.toLowerCase().includes(query) ||
        inv.description.toLowerCase().includes(query),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  function handleCollectPayment(inv) {
    const method = methodByInvoice[inv.id] || "UPI";
    const res = collectReceptionPayment({
      patientMrn: inv.patientMrn,
      invoiceId: inv.id,
      paymentMethod: method,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }

    setFeedback({
      type: "success",
      text: `Settled ${res.invoiceId} for ${res.patientName} — ₹${res.amount} via ${res.paymentMethod}.${
        res.unlockedLabCount > 1
          ? ` ${res.unlockedLabCount} Diagnostic Lab orders unlocked for sample collection.`
          : inv.linkedLabId || res.unlockedLabCount === 1
            ? " Diagnostic Lab order unlocked for sample collection."
            : ""
      }`,
    });
  }

  function handleCollectAllForPatient(group) {
    const method = bulkMethodByMrn[group.patientMrn] || "UPI";
    const res = collectAllPatientReceptionBills({
      patientMrn: group.patientMrn,
      paymentMethod: method,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }

    setFeedback({
      type: "success",
      text: `Settled all ${res.count} pending counter bill(s) for ${res.patientName} — ₹${res.totalAmount} total via ${res.paymentMethod}.${
        res.unlockedLabCount > 0
          ? ` ${res.unlockedLabCount} lab test(s) unlocked for sample collection.`
          : ""
      }`,
    });
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="st-kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <article className="st-kpi-card">
          <span className="st-kicker">Pending Counter Due</span>
          <strong className="st-kpi-value mono-code">₹{totalDue}</strong>
          <span className="st-kpi-sub">
            {unpaidInvoices.length} unpaid consult &amp; lab bill(s)
          </span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Collected at Desk</span>
          <strong
            className="st-kpi-value mono-code"
            style={{ color: "var(--status-ready)" }}
          >
            ₹{totalCollected}
          </strong>
          <span className="st-kpi-sub" data-testid="reception-method-tally">
            {paidInvoices.length} receipts • UPI ₹{upiTotal} • Cash ₹{cashTotal} • Card ₹{cardTotal}
          </span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Counter Scope</span>
          <strong className="st-kpi-value" style={{ fontSize: "1.05rem" }}>
            Consults &amp; Labs
          </strong>
          <span className="st-kpi-sub">
            Medicines are billed at Pharmacy POS
          </span>
        </article>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === "error"
              ? "st-clinical-flag-box"
              : "st-banner-success"
          }
          role="status"
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="st-btn"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Reception Counter Invoices</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Collecting a lab bill immediately changes its status to{" "}
              <strong>Ready for Sample</strong>.
            </p>
          </div>

          <div className="st-tab-bar" role="tablist" aria-label="Invoice status filter">
            {[
              { id: "UNPAID", label: `Unpaid (${unpaidInvoices.length})` },
              { id: "PAID", label: `Settled Receipts (${paidInvoices.length})` },
              { id: "ALL", label: `All (${counterInvoices.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                className={`st-tab-btn ${
                  statusFilter === tab.id ? "is-active" : ""
                }`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="st-field" style={{ marginBottom: 14 }}>
          <label htmlFor="rec-billing-search">
            Search Invoice by ID, Patient, MRN, or Service
          </label>
          <input
            id="rec-billing-search"
            type="search"
            className="st-input"
            placeholder="e.g. INV-2026-884, Aarav, Lipid"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {statusFilter !== "PAID" && groupedUnpaidPatients.length > 0 && (
          <div
            data-testid="reception-combined-checkout"
            style={{
              marginBottom: 14,
              padding: 13,
              borderRadius: 12,
              border: "1px solid var(--brand-border)",
              background: "#f0f9ff",
              display: "grid",
              gap: 10,
            }}
          >
            <div className="st-queue-item-top">
              <strong style={{ fontSize: "0.86rem" }}>
                Combined Counter Checkout (Collect All Pending Tests &amp; Visits Together)
              </strong>
              <span className="st-badge STANDARD">
                {groupedUnpaidPatients.length} Patient(s)
              </span>
            </div>

            {groupedUnpaidPatients.map((group) => (
              <div
                key={`bulk-${group.patientMrn}`}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid var(--border-subtle)",
                  background: "#ffffff",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div>
                  <strong style={{ fontSize: "0.86rem" }}>
                    {group.patientName}
                  </strong>{" "}
                  <span
                    className="mono-code"
                    style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}
                  >
                    ({group.patientMrn})
                  </span>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                    {group.invoices.length} unpaid bills combined:{" "}
                    {group.invoices.map((i) => i.category).join(" + ")}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <select
                    aria-label={`Combined method for ${group.patientName}`}
                    className="st-input"
                    style={{ width: 96, padding: "6px 8px" }}
                    value={bulkMethodByMrn[group.patientMrn] || "UPI"}
                    onChange={(e) =>
                      setBulkMethodByMrn((prev) => ({
                        ...prev,
                        [group.patientMrn]: e.target.value,
                      }))
                    }
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                  <button
                    type="button"
                    className="st-btn st-btn-primary"
                    onClick={() => handleCollectAllForPatient(group)}
                  >
                    <i className="fa-solid fa-layer-group" aria-hidden="true"></i>
                    Collect All ₹{group.totalAmount} Together
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          className="st-log-list st-log-scroll"
          data-testid="reception-billing-list"
        >
          {visibleInvoices.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No counter invoices match your current filter.
            </p>
          ) : (
            visibleInvoices.map((inv) => (
              <article
                key={`${inv.patientMrn}-${inv.id}`}
                style={{
                  padding: 15,
                  borderRadius: 12,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-canvas)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div style={{ display: "grid", gap: 4 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <strong className="mono-code">{inv.id}</strong>
                    <span
                      className={`st-badge ${
                        inv.status === "PAID" ? "FOLLOW_UP" : "URGENT"
                      }`}
                    >
                      {inv.status}
                    </span>
                    <span className="st-badge STANDARD">{inv.category}</span>
                    <strong className="mono-code">₹{inv.amount}</strong>
                  </div>
                  <p style={{ fontSize: "0.86rem", fontWeight: 700 }}>
                    {inv.patientName}{" "}
                    <span
                      className="mono-code"
                      style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}
                    >
                      ({inv.patientMrn})
                    </span>
                  </p>
                  <p style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                    {inv.description}
                  </p>
                  <p style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                    {inv.date} • {inv.counter}
                    {inv.paidMethod ? ` • Paid via ${inv.paidMethod}` : ""}
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {inv.status === "UNPAID" && (
                    <>
                      <select
                        aria-label={`Method for ${inv.id}`}
                        className="st-input"
                        style={{ width: 96, padding: "7px 8px" }}
                        value={methodByInvoice[inv.id] || "UPI"}
                        onChange={(e) =>
                          setMethodByInvoice((prev) => ({
                            ...prev,
                            [inv.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="UPI">UPI</option>
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                      </select>
                      <button
                        type="button"
                        className="st-btn st-btn-primary"
                        onClick={() => handleCollectPayment(inv)}
                      >
                        <i className="fa-solid fa-cash-register" aria-hidden="true"></i>
                        Collect ₹{inv.amount}
                      </button>
                    </>
                  )}
                  {inv.status === "PAID" && (
                    <button
                      type="button"
                      className="st-btn"
                      onClick={() =>
                        setPrintDoc({
                          type: "receipt",
                          title: `Counter Receipt (${inv.id})`,
                          payload: inv,
                          patient: inv.patient,
                        })
                      }
                    >
                      <i className="fa-solid fa-print" aria-hidden="true"></i>
                      Print Official Receipt
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default ReceptionBillingPage;
