import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { evaluateVitalAlerts } from "../../shared/hospitalSessionHelpers.js";

function NurseVitalsLogPage() {
  const { triageLog } = useHospitalSession();
  const [onlyAbnormal, setOnlyAbnormal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const query = searchTerm.trim().toLowerCase();
  const visibleEntries = triageLog.filter((entry) => {
    const matchesAbnormal =
      !onlyAbnormal || evaluateVitalAlerts(entry).length > 0;
    const matchesQuery =
      !query ||
      entry.token.toLowerCase().includes(query) ||
      entry.patientName.toLowerCase().includes(query) ||
      entry.patientMrn.toLowerCase().includes(query) ||
      (entry.doctorName || "").toLowerCase().includes(query) ||
      (entry.departmentName || "").toLowerCase().includes(query);

    return matchesAbnormal && matchesQuery;
  });

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Shift Vitals &amp; Triage Assessments</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Recorded patient vital sheets synced to patient charts and doctor
              queues.
            </p>
          </div>

          <div className="st-tab-bar">
            <button
              type="button"
              className={`st-tab-btn ${!onlyAbnormal ? "is-active" : ""}`}
              onClick={() => setOnlyAbnormal(false)}
            >
              All Entries ({triageLog.length})
            </button>
            <button
              type="button"
              className={`st-tab-btn ${onlyAbnormal ? "is-active" : ""}`}
              onClick={() => setOnlyAbnormal(true)}
            >
              Abnormal Flags Only
            </button>
          </div>
        </div>

        <div className="st-field" style={{ marginBottom: 14 }}>
          <label htmlFor="nurse-log-search">
            Search Vitals Log by Token, Patient, MRN, or Assigned Doctor
          </label>
          <input
            id="nurse-log-search"
            type="search"
            className="st-input"
            placeholder="e.g. CARD-014, Divya, Dr. Ananya Mehta"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="st-log-list st-log-scroll" data-testid="nurse-log-scroll">
          {visibleEntries.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No triage assessment records match your search or filter.
            </p>
          ) : (
            visibleEntries.map((entry) => {
              const alerts = evaluateVitalAlerts(entry);
              return (
                <article
                  key={entry.id}
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-canvas)",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div className="st-queue-item-top">
                    <div>
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {entry.token}
                      </span>
                      <strong style={{ marginLeft: 8 }}>{entry.patientName}</strong>
                      <span
                        className="mono-code"
                        style={{
                          marginLeft: 8,
                          fontSize: "0.76rem",
                          color: "var(--ink-muted)",
                        }}
                      >
                        {entry.patientMrn}
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className={`st-badge ${entry.priority}`}>
                        {entry.priority.replace("_", " ")}
                      </span>
                      <span
                        style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}
                      >
                        {entry.recordedAt}
                      </span>
                    </div>
                  </div>

                  <p style={{ fontSize: "0.8rem", color: "var(--brand-primary)", fontWeight: 700 }}>
                    Assigned: {entry.doctorName || "Pending"} •{" "}
                    {entry.departmentName || "General Triage"}
                  </p>

                  <div className="st-vitals-strip">
                    <div className="st-vital-chip">
                      <span>BP</span>
                      <strong>{entry.bp}</strong>
                    </div>
                    <div className="st-vital-chip">
                      <span>Heart Rate</span>
                      <strong>{entry.heartRate}</strong>
                    </div>
                    <div className="st-vital-chip">
                      <span>Temp</span>
                      <strong>{entry.tempC}</strong>
                    </div>
                    <div className="st-vital-chip">
                      <span>SpO2</span>
                      <strong>{entry.spo2}</strong>
                    </div>
                    <div className="st-vital-chip">
                      <span>Weight</span>
                      <strong>{entry.weightKg}</strong>
                    </div>
                    <div className="st-vital-chip">
                      <span>Pain</span>
                      <strong>{entry.painScore}</strong>
                    </div>
                  </div>

                  {alerts.length > 0 && (
                    <div className="st-clinical-flag-box">
                      <i className="fa-solid fa-bell"></i>
                      <span>Flagged Readings: {alerts.join(" • ")}</span>
                    </div>
                  )}

                  <p style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                    <strong>Allergies:</strong> {entry.allergies} •{" "}
                    <strong>Notes:</strong> {entry.notes} ({entry.nurseName})
                  </p>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

export default NurseVitalsLogPage;
