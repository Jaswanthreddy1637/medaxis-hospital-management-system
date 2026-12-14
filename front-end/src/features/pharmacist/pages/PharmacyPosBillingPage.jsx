import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { buildPharmacyReceiptDoc } from "../pharmacistUtils.js";

function PharmacyPosBillingPage() {
  const { patientAccounts, collectPharmacyPayment } = useHospitalSession();
  const [statusFilter, setStatusFilter] = useState("UNPAID");
  const [searchTerm, setSearchTerm] = useState("");
  const [methodByInvoice, setMethodByInvoice] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [printDoc, setPrintDoc] = useState(null);

  const pharmacyInvoices = patientAccounts.flatMap((acc) =>
    (acc.invoices || [])
      .filter((inv) => inv.category === "PHARMACY")
      .map((inv) => ({
        ...inv,
        patientName: acc.patient.fullName,
        patientMrn: acc.patient.mrn,
        patient: acc.patient,
      })),
  );

  const unpaidInvoices = pharmacyInvoices.filter((i) => i.status === "UNPAID");
  const paidInvoices = pharmacyInvoices.filter((i) => i.status === "PAID");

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

  const query = searchTerm.trim().toLowerCase();
  const visibleInvoices = pharmacyInvoices
    .filter((inv) => statusFilter === "ALL" || inv.status === statusFilter)
    .filter(
      (inv) =>
        !query ||
        inv.id.toLowerCase().includes(query) ||
        inv.patientName.toLowerCase().includes(query) ||
        inv.patientMrn.toLowerCase().includes(query) ||
        inv.description.toLowerCase().includes(query),
    );

  function handleCollect(inv) {
    const method = methodByInvoice[inv.id] || "UPI";
    const res = collectPharmacyPayment({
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
      text: `Settled ${inv.id} for ${inv.patientName} — ₹${inv.amount} via ${method} at Pharmacy POS. Prescription unlocked for dispensing.`,
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <article className="st-kpi-card">
          <span className="st-kicker">Pending at Pharmacy POS</span>
          <strong className="st-kpi-value mono-code">₹{totalDue}</strong>
          <span className="st-kpi-sub">
            {unpaidInvoices.length} unpaid medicine bill(s)
          </span>
        </article>
        <article className="st-kpi-card">
          <span className="st-kicker">Collected at Pharmacy POS</span>
          <strong
            className="st-kpi-value mono-code"
            style={{ color: "var(--status-ready)" }}
          >
            ₹{totalCollected}
          </strong>
          <span className="st-kpi-sub" data-testid="pharmacy-method-tally">
            UPI ₹{upiTotal} • Cash ₹{cashTotal} • Card ₹{cardTotal}
          </span>
        </article>
        <article className="st-kpi-card">
          <span className="st-kicker">Paid Receipts Issued</span>
          <strong className="st-kpi-value">{paidInvoices.length}</strong>
          <span className="st-kpi-sub">Ready for paper copy reprint</span>
        </article>
        <article className="st-kpi-card">
          <span className="st-kicker">Total POS Records</span>
          <strong className="st-kpi-value">{pharmacyInvoices.length}</strong>
          <span className="st-kpi-sub">New Rx + direct chronic refills</span>
        </article>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === "error"
              ? "st-locked-banner"
              : "st-banner-success"
          }
          role="status"
        >
          <i
            className={
              feedback.type === "error"
                ? "fa-solid fa-triangle-exclamation"
                : "fa-solid fa-circle-check"
            }
          />
          <span>{feedback.text}</span>
        </div>
      )}

      <section className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div
            className="st-tab-bar"
            role="tablist"
            aria-label="Filter pharmacy invoices"
          >
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "UNPAID"}
              className={`st-tab-btn ${statusFilter === "UNPAID" ? "is-active" : ""}`}
              onClick={() => setStatusFilter("UNPAID")}
            >
              Unpaid ({unpaidInvoices.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "PAID"}
              className={`st-tab-btn ${statusFilter === "PAID" ? "is-active" : ""}`}
              onClick={() => setStatusFilter("PAID")}
            >
              Paid ({paidInvoices.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "ALL"}
              className={`st-tab-btn ${statusFilter === "ALL" ? "is-active" : ""}`}
              onClick={() => setStatusFilter("ALL")}
            >
              All ({pharmacyInvoices.length})
            </button>
          </div>

          <input
            type="search"
            className="st-input"
            style={{ maxWidth: "300px" }}
            placeholder="Search invoice, patient, medicine..."
            aria-label="Search pharmacy POS invoices"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div
          className="st-log-list st-log-scroll"
          data-testid="pharmacy-pos-list"
        >
          {visibleInvoices.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No Pharmacy POS invoices match this filter.
            </p>
          ) : (
            visibleInvoices.map((inv) => (
              <article
                key={inv.id}
                style={{
                  padding: "15px",
                  borderRadius: "12px",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-canvas)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div style={{ display: "grid", gap: "4px" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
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
                    <span className="st-badge STANDARD">PHARMACY</span>
                    {inv.isRefill && (
                      <span className="st-badge FOLLOW_UP">REFILL</span>
                    )}
                    <strong className="mono-code">₹{inv.amount}</strong>
                  </div>
                  <p style={{ fontSize: "0.86rem", fontWeight: 700, margin: 0 }}>
                    {inv.patientName}{" "}
                    <span
                      className="mono-code"
                      style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}
                    >
                      ({inv.patientMrn})
                    </span>
                  </p>
                  <p
                    style={{
                      fontSize: "0.82rem",
                      color: "var(--ink-secondary)",
                      margin: 0,
                    }}
                  >
                    {inv.description}
                  </p>
                  <p
                    style={{
                      fontSize: "0.76rem",
                      color: "var(--ink-muted)",
                      margin: 0,
                    }}
                  >
                    {inv.date} • {inv.counter}
                    {inv.paidMethod ? ` • Settled via ${inv.paidMethod}` : ""}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  {inv.status === "UNPAID" ? (
                    <>
                      <select
                        aria-label={`Method for ${inv.id}`}
                        className="st-input"
                        style={{ width: "96px", padding: "7px 8px" }}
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
                        onClick={() => handleCollect(inv)}
                      >
                        <i className="fa-solid fa-cash-register" />
                        Collect ₹{inv.amount}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="st-btn"
                      onClick={() =>
                        setPrintDoc(
                          buildPharmacyReceiptDoc({
                            patient: inv.patient,
                            invoice: inv,
                          }),
                        )
                      }
                    >
                      <i className="fa-solid fa-print" />
                      Print Receipt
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

export default PharmacyPosBillingPage;
