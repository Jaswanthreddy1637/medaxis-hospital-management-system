import { useState } from "react";
import { Link } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import PrintDocumentModal from "../components/PrintDocumentModal.jsx";

function PatientRecords() {
  const { appointments, vitalsHistory, labOrders } = useHospitalSession();
  const [printDoc, setPrintDoc] = useState(null);

  const sortedLabOrders = [...labOrders].sort((a, b) =>
    b.orderedDate.localeCompare(a.orderedDate),
  );
  const sortedVitals = [...vitalsHistory].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const completedVisits = appointments
    .filter((a) => a.status === "COMPLETED")
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <div className="pt-page-head">
        <div>
          <h1>Medical History &amp; Lab Reports</h1>
        </div>
      </div>

      {/* ── Lab Reports Section ── */}
      <section className="pt-card pt-scroll-card" style={{ marginBottom: 20 }}>
        <div className="pt-card-head">
          <h2>Diagnostic Lab Reports</h2>
          <span className="pt-badge STANDARD">Paper &amp; Digital Copies</span>
        </div>

        <div
          className="pt-list-stack pt-lab-scroll"
          data-testid="lab-reports-scroll"
        >
          {sortedLabOrders.map((lab) => (
            <div className="pt-item-row" key={lab.id}>
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <strong>{lab.testName}</strong>
                  <span className={`pt-badge ${lab.status}`}>
                    {lab.status.replace(/_/g, " ")}
                  </span>
                </div>
                <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  Ordered by {lab.orderedBy} on {lab.orderedDate} • Fee: ₹
                  {lab.fee}
                </p>
                <p style={{ fontSize: "0.84rem", marginTop: 6 }}>
                  {lab.summary}
                </p>
              </div>

              <div className="pt-item-actions">
                {lab.status === "REPORT_READY" && (
                  <button
                    type="button"
                    className="pt-btn pt-btn-primary"
                    onClick={() =>
                      setPrintDoc({
                        type: "lab",
                        title: `Lab Report — ${lab.testName}`,
                        payload: lab,
                      })
                    }
                  >
                    <i className="fa-solid fa-print"></i>
                    View &amp; Print Paper Report
                  </button>
                )}
                {lab.status === "AWAITING_PAYMENT" && (
                  <Link to="/patient/billing" className="pt-btn">
                    Pay ₹{lab.fee} at Reception
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="pt-grid-2">
        {/* ── Nurse Vitals History ── */}
        <section className="pt-card pt-scroll-card">
          <div className="pt-card-head">
            <h2>Triage Nurse Vitals History</h2>
            <span className="pt-badge pt-badge-neutral">
              {vitalsHistory.length} Logged
            </span>
          </div>

          <div
            className="pt-list-stack pt-records-scroll"
            data-testid="vitals-history-scroll"
          >
            {sortedVitals.map((vit) => (
              <div className="pt-item-row" key={vit.id}>
                <div style={{ width: "100%" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <strong>{vit.date}</strong>
                    <span className="mono-code" style={{ fontSize: "0.78rem" }}>
                      {vit.visitRef}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: "0.78rem",
                      color: "var(--ink-muted)",
                      marginBottom: 10,
                    }}
                  >
                    Recorded by {vit.nurseName}
                  </p>
                  <div className="pt-vitals-grid">
                    <div className="pt-vital-box">
                      <span>BP</span>
                      <strong>{vit.bp}</strong>
                    </div>
                    <div className="pt-vital-box">
                      <span>Heart Rate</span>
                      <strong>{vit.heartRate}</strong>
                    </div>
                    <div className="pt-vital-box">
                      <span>SpO2</span>
                      <strong>{vit.spo2}</strong>
                    </div>
                    <div className="pt-vital-box">
                      <span>Temp</span>
                      <strong>{vit.tempC}</strong>
                    </div>
                    <div className="pt-vital-box">
                      <span>Weight</span>
                      <strong>{vit.weightKg}</strong>
                    </div>
                    <div className="pt-vital-box">
                      <span>Pain</span>
                      <strong>{vit.painScore}</strong>
                    </div>
                  </div>
                  <p style={{ fontSize: "0.82rem", marginTop: 10 }}>
                    {vit.notes}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Doctor Consultation Notes ── */}
        <section className="pt-card pt-scroll-card">
          <div className="pt-card-head">
            <h2>Doctor Consultation Summaries</h2>
            <span className="pt-badge pt-badge-info">
              {completedVisits.length} Visits
            </span>
          </div>

          <div
            className="pt-list-stack pt-records-scroll"
            data-testid="doctor-summaries-scroll"
          >
            {completedVisits.map((visit) => (
              <div className="pt-item-row" key={visit.id}>
                <div>
                  <strong>{visit.doctorName}</strong>
                  <p style={{ fontSize: "0.8rem", color: "var(--brand-primary)" }}>
                    {visit.departmentName} • {visit.date}
                  </p>
                  <p style={{ fontSize: "0.84rem", marginTop: 8 }}>
                    <strong>Diagnosis:</strong> {visit.diagnosis}
                  </p>
                  <p
                    style={{
                      fontSize: "0.82rem",
                      color: "var(--ink-muted)",
                      marginTop: 4,
                    }}
                  >
                    {visit.clinicalNotes}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default PatientRecords;
