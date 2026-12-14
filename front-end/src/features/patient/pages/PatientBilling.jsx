import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import PrintDocumentModal from "../components/PrintDocumentModal.jsx";

function PatientBilling() {
  const { invoices } = useHospitalSession();
  const [printDoc, setPrintDoc] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");

  const unpaidInvoices = invoices.filter((i) => i.status === "UNPAID");
  const paidInvoices = invoices.filter((i) => i.status === "PAID");

  const pendingAmount = unpaidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const paidAmount = paidInvoices.reduce((sum, i) => sum + i.amount, 0);

  const visibleInvoices =
    statusFilter === "unpaid"
      ? unpaidInvoices
      : statusFilter === "paid"
        ? paidInvoices
        : invoices;

  return (
    <div>
      <div className="pt-page-head">
        <div>
          <h1>Billing &amp; Invoices</h1>
        </div>
      </div>

      {pendingAmount > 0 && (
        <div className="pt-alert is-warning" role="note">
          <span>
            <i className="fa-solid fa-hospital-user"></i> Please settle unpaid
            consultation or lab bills at the <strong>Reception Desk</strong>{" "}
            and medication bills at the <strong>Pharmacy Counter</strong>.
          </span>
        </div>
      )}

      <div className="pt-grid-2" style={{ marginBottom: 20 }}>
        <div className="pt-card">
          <span className="pt-kicker">Pending at Counter</span>
          <h2 className="mono-code" style={{ fontSize: "1.8rem" }}>
            ₹{pendingAmount}
          </h2>
          <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
            {unpaidInvoices.length} unpaid invoice(s) awaiting counter checkout
          </p>
        </div>
        <div className="pt-card">
          <span className="pt-kicker">Total Paid</span>
          <h2
            className="mono-code"
            style={{ fontSize: "1.8rem", color: "var(--status-ready)" }}
          >
            ₹{paidAmount}
          </h2>
          <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
            {paidInvoices.length} settled receipt(s) ready to print
          </p>
        </div>
      </div>

      <section className="pt-card pt-scroll-card">
        <div className="pt-card-head" style={{ flexWrap: "wrap" }}>
          <h2>All Invoices</h2>
          <div className="pt-tabs" role="tablist" aria-label="Filter invoices" style={{ marginBottom: 0 }}>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "all"}
              className={`pt-tab-btn ${statusFilter === "all" ? "is-active" : ""}`}
              onClick={() => setStatusFilter("all")}
            >
              All ({invoices.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "unpaid"}
              className={`pt-tab-btn ${statusFilter === "unpaid" ? "is-active" : ""}`}
              onClick={() => setStatusFilter("unpaid")}
            >
              Unpaid ({unpaidInvoices.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "paid"}
              className={`pt-tab-btn ${statusFilter === "paid" ? "is-active" : ""}`}
              onClick={() => setStatusFilter("paid")}
            >
              Paid ({paidInvoices.length})
            </button>
          </div>
        </div>

        <div
          className="pt-list-stack pt-billing-scroll"
          data-testid="billing-invoices-scroll"
        >
          {visibleInvoices.length === 0 ? (
            <p className="pt-past-muted">
              No {statusFilter} invoices found.
            </p>
          ) : (
            visibleInvoices.map((inv) => (
              <div className="pt-item-row" key={inv.id}>
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <strong className="mono-code">{inv.id}</strong>
                    <span className={`pt-badge ${inv.status}`}>
                      {inv.status}
                    </span>
                    <span className="pt-badge STANDARD">{inv.category}</span>
                  </div>
                  <p style={{ fontSize: "0.9rem", marginTop: 4 }}>
                    {inv.description}
                  </p>
                  <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    {inv.date} • Counter: {inv.counter}
                    {inv.paidMethod ? ` • Paid via ${inv.paidMethod}` : ""}
                  </p>
                </div>

                <div className="pt-item-actions">
                  <strong className="mono-code" style={{ fontSize: "1.05rem" }}>
                    ₹{inv.amount}
                  </strong>

                  {inv.status === "UNPAID" && (
                    <span className="pt-badge URGENT">
                      {inv.category === "PHARMACY"
                        ? "Pay at Pharmacy Desk"
                        : "Pay at Reception Desk"}
                    </span>
                  )}

                  {inv.status === "PAID" && (
                    <button
                      type="button"
                      className="pt-btn"
                      onClick={() =>
                        setPrintDoc({
                          type: "receipt",
                          title: `Payment Receipt — ${inv.id}`,
                          payload: inv,
                        })
                      }
                    >
                      <i className="fa-solid fa-print"></i>
                      Print Receipt
                    </button>
                  )}
                </div>
              </div>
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

export default PatientBilling;
