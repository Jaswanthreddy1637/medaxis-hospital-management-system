import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  buildPharmacyOrders,
  buildPharmacyReceiptDoc,
  buildPharmacyRxCopyDoc,
  formatPharmacyStatusLabel,
  matchesPharmacySearch,
} from "../pharmacistUtils.js";

function PharmacyRefillsPage() {
  const {
    patientAccounts,
    pharmacyStock,
    collectPharmacyPayment,
    dispensePrescription,
  } = useHospitalSession();

  const [tab, setTab] = useState("QUEUED");
  const [searchQuery, setSearchQuery] = useState("");
  const [methodByRx, setMethodByRx] = useState({});
  const [banner, setBanner] = useState(null);
  const [printDoc, setPrintDoc] = useState(null);

  const orders = buildPharmacyOrders(patientAccounts, pharmacyStock);
  const chronicOrders = orders.filter((o) => (o.rx.maxRefills || 0) > 0);
  const queuedRefills = chronicOrders.filter(
    (o) => o.isRefillOrder && o.effectiveStatus !== "DISPENSED",
  );
  const eligibleStanding = chronicOrders.filter(
    (o) => o.refillsRemaining > 0 && o.rx.status === "ACTIVE",
  );

  const visibleOrders = (
    tab === "QUEUED"
      ? queuedRefills
      : tab === "ELIGIBLE"
        ? eligibleStanding
        : chronicOrders
  ).filter((o) => matchesPharmacySearch(o, searchQuery));

  function handlePayRefill(order) {
    const inv = order.unpaidInvoice;
    if (!inv) return;
    const method = methodByRx[order.rx.id] || "UPI";
    const res = collectPharmacyPayment({
      patientMrn: order.patient.mrn,
      invoiceId: inv.id,
      paymentMethod: method,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `Settled refill POS fee ${res.invoiceId} (₹${res.amount} via ${res.paymentMethod}) for ${res.patientName}. Click Verify & Dispense Refill below.`,
      receiptDoc: buildPharmacyReceiptDoc({
        patient: order.patient,
        invoice: {
          ...inv,
          status: "PAID",
          counter: "Pharmacy POS",
          paidMethod: method,
        },
      }),
    });
  }

  function handleDispenseRefill(order) {
    const res = dispensePrescription({
      patientMrn: order.patient.mrn,
      prescriptionId: order.rx.id,
      counselingNotes: `Direct Pharmacy chronic refill dispensed (${order.rx.refillsUsed}/${order.rx.maxRefills} used).`,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `Direct refill dispensed for ${res.patientName} (${order.rx.id.toUpperCase()}). Shelf stock deducted.`,
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Queued Refills</span>
          <strong className="st-kpi-value">{queuedRefills.length}</strong>
          <span className="st-kpi-sub">Submitted via Patient Portal</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Active Chronic Plans</span>
          <strong className="st-kpi-value">{eligibleStanding.length}</strong>
          <span className="st-kpi-sub">Have remaining doctor-authorized refills</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Total Chronic Rx</span>
          <strong className="st-kpi-value">{chronicOrders.length}</strong>
          <span className="st-kpi-sub">Tracked without extra OPD visits</span>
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
          style={{ flexWrap: "wrap" }}
        >
          <i
            className={
              banner.type === "error"
                ? "fa-solid fa-triangle-exclamation"
                : "fa-solid fa-circle-check"
            }
          />
          <div style={{ flex: 1, minWidth: "220px" }}>{banner.text}</div>
          {banner.receiptDoc && (
            <button
              type="button"
              className="st-btn"
              onClick={() => setPrintDoc(banner.receiptDoc)}
            >
              <i className="fa-solid fa-receipt" />
              Print POS Receipt
            </button>
          )}
        </div>
      )}

      <div className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div
            className="st-tab-bar"
            role="tablist"
            aria-label="Direct Refill Filters"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "QUEUED"}
              className={`st-tab-btn ${tab === "QUEUED" ? "is-active" : ""}`}
              onClick={() => setTab("QUEUED")}
            >
              Queued Refill Requests ({queuedRefills.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "ELIGIBLE"}
              className={`st-tab-btn ${tab === "ELIGIBLE" ? "is-active" : ""}`}
              onClick={() => setTab("ELIGIBLE")}
            >
              Authorized Chronic Rx ({eligibleStanding.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "ALL"}
              className={`st-tab-btn ${tab === "ALL" ? "is-active" : ""}`}
              onClick={() => setTab("ALL")}
            >
              All Chronic Plans
            </button>
          </div>

          <input
            type="search"
            className="st-input"
            style={{ maxWidth: "290px" }}
            placeholder="Search patient, MRN, medicine..."
            aria-label="Search refill desk"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {visibleOrders.length === 0 ? (
          <p style={{ color: "var(--ink-muted)", margin: "12px 0" }}>
            No chronic prescriptions or refill requests match this filter.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "14px" }}>
            {visibleOrders.map((order) => {
              const {
                patient,
                rx,
                unpaidInvoice,
                effectiveStatus,
                refillsRemaining,
              } = order;
              return (
                <article
                  key={order.key}
                  className="st-card"
                  style={{
                    background: "var(--bg-canvas)",
                    display: "grid",
                    gap: "12px",
                  }}
                >
                  <div className="st-card-head">
                    <div>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <span className="st-kicker">
                          {rx.id.toUpperCase()} • {patient.mrn}
                        </span>
                        <span className={`st-status-pill ${effectiveStatus}`}>
                          {formatPharmacyStatusLabel(effectiveStatus)}
                        </span>
                        <span className="st-badge STANDARD">
                          {refillsRemaining} / {rx.maxRefills} Refills Remaining
                        </span>
                      </div>
                      <h3 style={{ margin: "6px 0 2px" }}>
                        {patient.fullName} — {rx.diagnosis}
                      </h3>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.84rem",
                          color: "var(--ink-muted)",
                        }}
                      >
                        Prescribed by {rx.doctorName} ({rx.department}) • Valid
                        until {rx.validUntil}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="st-btn"
                      onClick={() =>
                        setPrintDoc(
                          buildPharmacyRxCopyDoc({ patient, rx }),
                        )
                      }
                    >
                      <i className="fa-solid fa-print" />
                      Print Rx Copy
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {order.itemStocks.map((med) => (
                      <div
                        key={med.name}
                        style={{
                          padding: "8px 12px",
                          borderRadius: "10px",
                          background: "#ffffff",
                          border: "1px solid var(--border-subtle)",
                          fontSize: "0.82rem",
                        }}
                      >
                        <strong>{med.name}</strong> • {med.dosage} ({med.duration})
                        {" — "}
                        <span className={`st-stock-chip ${med.stock.status}`}>
                          {med.stock.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <span style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                      {rx.refillRequestedAt
                        ? `Refill requested: ${rx.refillRequestedAt}`
                        : "Eligible for direct patient refill at Pharmacy counter"}
                    </span>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      {unpaidInvoice ? (
                        <>
                          <select
                            aria-label={`Payment method for ${rx.id}`}
                            className="st-input"
                            style={{ width: "105px" }}
                            value={methodByRx[rx.id] || "UPI"}
                            onChange={(e) =>
                              setMethodByRx((prev) => ({
                                ...prev,
                                [rx.id]: e.target.value,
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
                            onClick={() => handlePayRefill(order)}
                          >
                            Collect Refill ₹{unpaidInvoice.amount}
                          </button>
                        </>
                      ) : order.effectiveStatus === "READY_TO_DISPENSE" ? (
                        <button
                          type="button"
                          className="st-btn st-btn-primary"
                          onClick={() => handleDispenseRefill(order)}
                        >
                          Verify &amp; Dispense Refill
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default PharmacyRefillsPage;
