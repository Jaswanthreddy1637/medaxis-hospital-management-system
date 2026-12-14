import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  buildPharmacyOrders,
  buildPharmacyReceiptDoc,
  buildPharmacyRxCopyDoc,
  formatPharmacyStatusLabel,
  isActionablePharmacyOrder,
  matchesPharmacySearch,
} from "../pharmacistUtils.js";

const FILTER_TABS = [
  { id: "ACTION", label: "Action Needed" },
  { id: "DISPENSED", label: "Dispensed Log" },
  { id: "ALL", label: "All Prescriptions" },
];

const COUNSELING_PRESETS = [
  "Take after meals with water; do not skip scheduled doses.",
  "Carry allergy warning card; avoid conflicting OTC painkillers.",
  "Monitor blood pressure weekly and maintain evening lipid dosing.",
  "Store in a cool, dry place below 25°C away from direct sunlight.",
];

function PharmacyDispenseQueuePage() {
  const {
    patientAccounts,
    pharmacyStock,
    collectPharmacyPayment,
    dispensePrescription,
  } = useHospitalSession();

  const [activeTab, setActiveTab] = useState("ACTION");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [counselingNotes, setCounselingNotes] = useState("");
  const [overrideAllergy, setOverrideAllergy] = useState(false);
  const [banner, setBanner] = useState(null);
  const [printDoc, setPrintDoc] = useState(null);

  const allOrders = buildPharmacyOrders(patientAccounts, pharmacyStock);

  const actionableCount = allOrders.filter(isActionablePharmacyOrder).length;
  const unpaidPosCount = allOrders.filter((o) => Boolean(o.unpaidInvoice)).length;
  const refillPendingCount = allOrders.filter(
    (o) => o.isRefillOrder && o.effectiveStatus !== "DISPENSED",
  ).length;
  const dispensedCount = allOrders.filter(
    (o) => o.effectiveStatus === "DISPENSED",
  ).length;

  const visibleOrders = allOrders
    .filter((order) => {
      if (activeTab === "ACTION") return isActionablePharmacyOrder(order);
      if (activeTab === "DISPENSED") return order.effectiveStatus === "DISPENSED";
      return true;
    })
    .filter((order) => matchesPharmacySearch(order, searchQuery));

  const activeOrder =
    visibleOrders.find((order) => order.key === selectedKey) ||
    visibleOrders[0] ||
    null;
  const activeKey = activeOrder?.key || "";

  useEffect(() => {
    setCounselingNotes("");
    setOverrideAllergy(false);
  }, [activeKey]);

  function handleCollectPosPayment() {
    if (!activeOrder?.unpaidInvoice) return;
    const inv = activeOrder.unpaidInvoice;
    const res = collectPharmacyPayment({
      patientMrn: activeOrder.patient.mrn,
      invoiceId: inv.id,
      paymentMethod,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `Settled ${res.invoiceId} (₹${res.amount} via ${res.paymentMethod}) for ${res.patientName}. Ready to verify allergies and dispense medications.`,
      receiptDoc: buildPharmacyReceiptDoc({
        patient: activeOrder.patient,
        invoice: {
          ...inv,
          status: "PAID",
          counter: "Pharmacy POS",
          paidMethod: paymentMethod,
        },
      }),
    });
  }

  function handleDispense(e) {
    e.preventDefault();
    if (!activeOrder) return;

    const capturedPatient = activeOrder.patient;
    const capturedRx = activeOrder.rx;
    const capturedNote = counselingNotes;

    const res = dispensePrescription({
      patientMrn: capturedPatient.mrn,
      prescriptionId: capturedRx.id,
      counselingNotes: capturedNote,
      overrideAllergyCheck: overrideAllergy,
    });

    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }

    setSelectedKey("");
    setCounselingNotes("");
    setOverrideAllergy(false);
    setBanner({
      type: "success",
      text: `Dispensed ${res.itemCount} medication(s) for ${res.patientName} (${res.prescriptionId.toUpperCase()}) at ${res.dispensedAt}. Inventory stock updated.`,
      rxDoc: buildPharmacyRxCopyDoc({
        patient: capturedPatient,
        rx: {
          ...capturedRx,
          dispenseStatus: "DISPENSED",
          dispensedAt: res.dispensedAt,
          counselingNotes: capturedNote,
        },
      }),
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Actionable Rx Queue</span>
          <strong className="st-kpi-value">{actionableCount}</strong>
          <span className="st-kpi-sub">POS due or paid ready to dispense</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Unpaid POS Bills</span>
          <strong className="st-kpi-value">{unpaidPosCount}</strong>
          <span className="st-kpi-sub">Settle at Pharmacy POS Counter</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Direct Refills Queued</span>
          <strong className="st-kpi-value">{refillPendingCount}</strong>
          <span className="st-kpi-sub">Patient refill requests waiting</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Dispensed Total</span>
          <strong className="st-kpi-value">{dispensedCount}</strong>
          <span className="st-kpi-sub">Completed &amp; verified fills</span>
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
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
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
            {banner.rxDoc && (
              <button
                type="button"
                className="st-btn"
                onClick={() => setPrintDoc(banner.rxDoc)}
              >
                <i className="fa-solid fa-print" />
                Print Medicine Copy
              </button>
            )}
          </div>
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
            aria-label="Pharmacy Dispensing Filters"
          >
            {FILTER_TABS.map((tab) => {
              const count =
                tab.id === "ACTION"
                  ? actionableCount
                  : tab.id === "DISPENSED"
                    ? dispensedCount
                    : allOrders.length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`st-tab-btn ${activeTab === tab.id ? "is-active" : ""}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedKey("");
                  }}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          <input
            type="search"
            className="st-input"
            style={{ maxWidth: "310px" }}
            placeholder="Search patient, MRN, medicine, doctor..."
            aria-label="Search pharmacy dispensing queue"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="st-triage-split">
          <div className="st-queue-scroll" data-testid="pharmacy-queue-list">
            {visibleOrders.length === 0 ? (
              <div
                style={{
                  padding: "24px",
                  textAlign: "center",
                  color: "var(--ink-muted)",
                  border: "1px dashed var(--border-subtle)",
                  borderRadius: "12px",
                }}
              >
                No prescriptions match the selected filter.
              </div>
            ) : (
              visibleOrders.map((order) => {
                const isSelected = activeOrder?.key === order.key;
                const { patient, rx, effectiveStatus, isRefillOrder, allergyConflict } =
                  order;
                return (
                  <button
                    key={order.key}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => setSelectedKey(order.key)}
                  >
                    <div className="st-queue-item-top">
                      <span className="st-kicker">
                        {rx.id.toUpperCase()} • {patient.mrn}
                      </span>
                      <span className={`st-status-pill ${effectiveStatus}`}>
                        {formatPharmacyStatusLabel(effectiveStatus)}
                      </span>
                    </div>
                    <h3>{patient.fullName}</h3>
                    <div className="st-queue-item-meta">
                      <span>{rx.diagnosis}</span>
                      <span>
                        {rx.doctorName} • {rx.items.length} medicine(s)
                      </span>
                      <span
                        style={{
                          display: "flex",
                          gap: "8px",
                          flexWrap: "wrap",
                          alignItems: "center",
                          marginTop: "2px",
                        }}
                      >
                        {order.unpaidInvoice && (
                          <strong style={{ color: "var(--status-urgent)" }}>
                            POS Due: ₹{order.unpaidInvoice.amount}
                          </strong>
                        )}
                        {isRefillOrder && (
                          <span className="st-badge FOLLOW_UP">Direct Refill</span>
                        )}
                        {allergyConflict && (
                          <span className="st-badge EMERGENCY">
                            Allergy Alert
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="st-card" style={{ alignSelf: "start" }}>
            {!activeOrder ? (
              <p style={{ color: "var(--ink-muted)", margin: 0 }}>
                Select a prescription on the left to verify allergies, settle POS
                billing, check stock, and dispense medications.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "14px" }}>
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
                        {activeOrder.rx.id.toUpperCase()} •{" "}
                        {activeOrder.patient.mrn}
                      </span>
                      <span
                        className={`st-status-pill ${activeOrder.effectiveStatus}`}
                      >
                        {formatPharmacyStatusLabel(activeOrder.effectiveStatus)}
                      </span>
                      {activeOrder.isRefillOrder && (
                        <span className="st-badge FOLLOW_UP">Direct Refill</span>
                      )}
                    </div>
                    <h2 style={{ marginTop: "6px" }}>
                      {activeOrder.patient.fullName}
                    </h2>
                    <p
                      style={{
                        margin: "2px 0 0",
                        fontSize: "0.84rem",
                        color: "var(--ink-muted)",
                      }}
                    >
                      {activeOrder.rx.doctorName} ({activeOrder.rx.department}) •{" "}
                      {activeOrder.rx.diagnosis} • Issued{" "}
                      {activeOrder.rx.issuedDate}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="st-btn"
                    onClick={() =>
                      setPrintDoc(
                        buildPharmacyRxCopyDoc({
                          patient: activeOrder.patient,
                          rx: activeOrder.rx,
                        }),
                      )
                    }
                  >
                    <i className="fa-solid fa-print" />
                    Print Medicine Copy
                  </button>
                </div>

                {activeOrder.patient.allergies &&
                  activeOrder.patient.allergies !== "None reported" &&
                  activeOrder.patient.allergies !== "None listed" && (
                    <div className="st-allergy-banner">
                      <i className="fa-solid fa-triangle-exclamation" />
                      <span>
                        Recorded Patient Allergy: {activeOrder.patient.allergies}
                      </span>
                    </div>
                  )}

                {activeOrder.allergyConflict && (
                  <div
                    className="st-clinical-flag-box"
                    data-testid="pharmacy-allergy-conflict"
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontWeight: 700,
                      }}
                    >
                      <i className="fa-solid fa-shield-halved" />
                      <span>{activeOrder.allergyConflict}</span>
                    </div>
                    {!activeOrder.unpaidInvoice &&
                      activeOrder.effectiveStatus === "READY_TO_DISPENSE" && (
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginTop: "8px",
                            fontSize: "0.84rem",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            aria-label="Pharmacist verified allergy override"
                            checked={overrideAllergy}
                            onChange={(e) => setOverrideAllergy(e.target.checked)}
                          />
                          <span>
                            Doctor-confirmed override / patient counseled on
                            allergy profile
                          </span>
                        </label>
                      )}
                  </div>
                )}

                <div className="st-table-wrap">
                  <table className="st-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Dosage &amp; Schedule</th>
                        <th>Duration</th>
                        <th>Shelf Stock &amp; Batch</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeOrder.itemStocks.map((med) => (
                        <tr key={med.name}>
                          <td>
                            <strong>{med.name}</strong>
                          </td>
                          <td>
                            {med.dosage} • {med.frequency}
                          </td>
                          <td>{med.duration}</td>
                          <td>
                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                alignItems: "center",
                                flexWrap: "wrap",
                              }}
                            >
                              <span className={`st-stock-chip ${med.stock.status}`}>
                                {med.stock.label}
                              </span>
                              <span
                                className="mono-code"
                                style={{
                                  fontSize: "0.74rem",
                                  color: "var(--ink-muted)",
                                }}
                              >
                                {med.stock.batchNo}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {activeOrder.unpaidInvoice ? (
                  <div
                    className="st-locked-banner"
                    data-testid="pharmacy-pos-gate"
                    style={{
                      display: "grid",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                      <i className="fa-solid fa-cash-register" />
                      <div>
                        <strong>
                          Pharmacy POS Payment Due —{" "}
                          {activeOrder.unpaidInvoice.id} (₹
                          {activeOrder.unpaidInvoice.amount})
                        </strong>
                        <p style={{ margin: "4px 0 0", fontSize: "0.84rem" }}>
                          Settle the medication bill at the Pharmacy Counter POS
                          to unlock dispensing and deduct shelf stock.
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap",
                        alignItems: "center",
                      }}
                    >
                      <select
                        aria-label="Pharmacy counter payment method"
                        className="st-input"
                        style={{ width: "120px" }}
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="UPI">UPI</option>
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                      </select>

                      <button
                        type="button"
                        className="st-btn st-btn-primary"
                        onClick={handleCollectPosPayment}
                      >
                        <i className="fa-solid fa-indian-rupee-sign" />
                        Collect ₹{activeOrder.unpaidInvoice.amount} at Pharmacy
                        POS
                      </button>
                    </div>
                  </div>
                ) : activeOrder.effectiveStatus === "DISPENSED" ? (
                  <div
                    style={{
                      display: "grid",
                      gap: "10px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong style={{ color: "var(--status-ready)" }}>
                      Dispensed on {activeOrder.rx.dispensedAt || activeOrder.rx.issuedDate}{" "}
                      {activeOrder.rx.dispensedBy
                        ? `by ${activeOrder.rx.dispensedBy}`
                        : ""}
                    </strong>
                    {activeOrder.rx.counselingNotes && (
                      <p style={{ margin: 0, fontSize: "0.86rem" }}>
                        <strong>Counseling Note:</strong>{" "}
                        {activeOrder.rx.counselingNotes}
                      </p>
                    )}
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {activeOrder.latestPaidInvoice && (
                        <button
                          type="button"
                          className="st-btn st-btn-primary"
                          onClick={() =>
                            setPrintDoc(
                              buildPharmacyReceiptDoc({
                                patient: activeOrder.patient,
                                invoice: activeOrder.latestPaidInvoice,
                              }),
                            )
                          }
                        >
                          <i className="fa-solid fa-receipt" />
                          Print POS Receipt
                        </button>
                      )}
                      <Link to="/pharmacist/inventory" className="st-btn">
                        Check Formulary Stock
                      </Link>
                    </div>
                  </div>
                ) : activeOrder.effectiveStatus === "ACTIVE_STANDING" ? (
                  <div
                    data-testid="pharmacy-standing-rx-info"
                    style={{
                      display: "grid",
                      gap: "8px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong>Standing Chronic Prescription — No Active Counter Order</strong>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
                      Previous fill completed ({activeOrder.rx.refillsUsed}/
                      {activeOrder.rx.maxRefills} refills used •{" "}
                      {activeOrder.refillsRemaining} remaining). This prescription
                      becomes actionable once the patient submits a refill request.
                    </p>
                    <div>
                      <Link to="/pharmacist/refills" className="st-btn">
                        View in Direct Refill Desk
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleDispense}
                    style={{ display: "grid", gap: "12px" }}
                  >
                    <div className="st-field">
                      <label htmlFor="pharmacy-counseling-notes">
                        Patient Counseling &amp; Dosage Guidance
                      </label>
                      <div
                        className="st-preset-row"
                        style={{ marginBottom: "6px" }}
                      >
                        {COUNSELING_PRESETS.map((text, idx) => (
                          <button
                            key={text}
                            type="button"
                            className={`st-preset-btn ${counselingNotes === text ? "is-active" : ""}`}
                            onClick={() => setCounselingNotes(text)}
                          >
                            Counseling #{idx + 1}
                          </button>
                        ))}
                      </div>
                      <textarea
                        id="pharmacy-counseling-notes"
                        className="st-textarea"
                        rows={2}
                        placeholder="Record pharmacist dosage verification, meal timing guidance, or warning notes..."
                        value={counselingNotes}
                        onChange={(e) => setCounselingNotes(e.target.value)}
                      />
                    </div>

                    <div className="st-routing-actions">
                      <button type="submit" className="st-btn st-btn-primary">
                        <i className="fa-solid fa-pills" />
                        Verify Allergy &amp; Dispense Medications
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default PharmacyDispenseQueuePage;
