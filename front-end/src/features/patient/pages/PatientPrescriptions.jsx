import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import PrintDocumentModal from "../components/PrintDocumentModal.jsx";

function PatientPrescriptions() {
  const { prescriptions, requestPrescriptionRefill } = useHospitalSession();
  const [printDoc, setPrintDoc] = useState(null);
  const [refillFeedback, setRefillFeedback] = useState(null);

  function handleRefill(rxId) {
    const res = requestPrescriptionRefill(rxId);
    setRefillFeedback({
      type: res.ok ? "success" : "error",
      text: res.ok ? res.message : res.error,
    });
  }

  return (
    <div>
      <div className="pt-page-head">
        <div>
          <h1>Prescriptions &amp; Direct Refills</h1>
        </div>
      </div>

      {refillFeedback && (
        <div
          className={`pt-alert ${
            refillFeedback.type === "error" ? "is-error" : "is-success"
          }`}
          role="status"
        >
          <span>{refillFeedback.text}</span>
          <button
            type="button"
            className="pt-btn"
            onClick={() => setRefillFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="pt-list-stack">
        {prescriptions.map((rx) => {
          const remaining = Math.max(rx.maxRefills - rx.refillsUsed, 0);
          return (
            <section className="pt-card" key={rx.id}>
              <div className="pt-card-head">
                <div>
                  <h3>
                    {rx.doctorName} — {rx.department}
                  </h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                    Issued {rx.issuedDate} • Valid until {rx.validUntil} •{" "}
                    {rx.diagnosis}
                  </p>
                </div>
                <span className={`pt-badge ${rx.status}`}>
                  {remaining > 0
                    ? `${remaining} Refill(s) Left`
                    : "No Refills Left"}
                </span>
              </div>

              <div className="pt-table-wrap">
                <table className="pt-table">
                  <thead>
                    <tr>
                      <th>Medicine</th>
                      <th>Dosage</th>
                      <th>Schedule</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rx.items.map((med) => (
                      <tr key={med.name}>
                        <td>
                          <strong>{med.name}</strong>
                        </td>
                        <td>{med.dosage}</td>
                        <td>{med.frequency}</td>
                        <td>{med.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(rx.dispenseStatus || rx.counselingNotes) && (
                <div
                  data-testid={`patient-rx-pharmacy-${rx.id}`}
                  style={{
                    marginTop: 12,
                    padding: "10px 12px",
                    borderRadius: 10,
                    background:
                      rx.dispenseStatus === "DISPENSED"
                        ? "#ecfdf5"
                        : rx.dispenseStatus === "READY_TO_DISPENSE" ||
                            rx.dispenseStatus === "READY_FOR_REFILL"
                          ? "#f0f9ff"
                          : "#fffbeb",
                    border: "1px solid var(--border-subtle)",
                    fontSize: "0.82rem",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <div>
                    <strong>Pharmacy Status:</strong>{" "}
                    {rx.dispenseStatus === "DISPENSED"
                      ? `Dispensed at Hospital Pharmacy${
                          rx.dispensedAt ? ` on ${rx.dispensedAt}` : ""
                        }${rx.dispensedBy ? ` (${rx.dispensedBy})` : ""}`
                      : rx.dispenseStatus === "REFILL_QUEUED"
                        ? "Refill Requested — Pay & Collect at Pharmacy Counter"
                        : rx.dispenseStatus === "READY_TO_DISPENSE" ||
                            rx.dispenseStatus === "READY_FOR_REFILL"
                          ? "Paid at Pharmacy POS — Ready for Pickup"
                          : "Awaiting Checkout at Hospital Pharmacy POS"}
                  </div>
                  {rx.counselingNotes && (
                    <div style={{ color: "var(--ink-secondary)" }}>
                      <strong>Pharmacist Counseling:</strong> {rx.counselingNotes}
                    </div>
                  )}
                </div>
              )}

              <div
                className="pt-item-actions"
                style={{ marginTop: 16, justifyContent: "flex-end" }}
              >
                <button
                  type="button"
                  className="pt-btn"
                  onClick={() =>
                    setPrintDoc({
                      type: "prescription",
                      title: `Prescription Copy (${rx.id.toUpperCase()})`,
                      payload: rx,
                    })
                  }
                >
                  <i className="fa-solid fa-print"></i>
                  Print Prescription Copy
                </button>

                <button
                  type="button"
                  className="pt-btn pt-btn-primary"
                  disabled={remaining === 0}
                  onClick={() => handleRefill(rx.id)}
                >
                  <i className="fa-solid fa-rotate"></i>
                  Request Pharmacy Refill
                </button>
              </div>
            </section>
          );
        })}
      </div>

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default PatientPrescriptions;
