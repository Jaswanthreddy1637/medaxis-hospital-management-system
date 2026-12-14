import { evaluateVitalAlerts } from "../../shared/hospitalSessionHelpers.js";

function DoctorVitalsCard({ vitals }) {
  if (!vitals) return null;
  const vitalAlerts = evaluateVitalAlerts(vitals);

  return (
    <div
      style={{
        padding: 13,
        borderRadius: 11,
        background: "var(--bg-canvas)",
        border: "1px solid var(--border-subtle)",
        display: "grid",
        gap: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
          fontSize: "0.8rem",
        }}
      >
        <strong>Triage Vitals ({vitals.nurseName})</strong>
        <span style={{ color: "var(--ink-muted)" }}>Logged {vitals.date}</span>
      </div>

      <div className="st-vitals-form-grid">
        <div>
          <span className="st-kicker">BP</span>
          <strong style={{ display: "block" }}>{vitals.bp}</strong>
        </div>
        <div>
          <span className="st-kicker">Heart Rate</span>
          <strong style={{ display: "block" }}>{vitals.heartRate}</strong>
        </div>
        <div>
          <span className="st-kicker">Temp</span>
          <strong style={{ display: "block" }}>{vitals.tempC}</strong>
        </div>
        <div>
          <span className="st-kicker">SpO2</span>
          <strong style={{ display: "block" }}>{vitals.spo2}</strong>
        </div>
        <div>
          <span className="st-kicker">Weight</span>
          <strong style={{ display: "block" }}>{vitals.weightKg}</strong>
        </div>
        <div>
          <span className="st-kicker">Pain</span>
          <strong style={{ display: "block" }}>{vitals.painScore}</strong>
        </div>
      </div>

      {vitals.notes && (
        <p style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
          <strong>Nurse Note:</strong> {vitals.notes}
        </p>
      )}

      {vitalAlerts.length > 0 && (
        <div className="st-clinical-flag-box">
          <i className="fa-solid fa-heart-pulse" aria-hidden="true"></i>
          <span>Vital Flags: {vitalAlerts.join(" • ")}</span>
        </div>
      )}
    </div>
  );
}

export default DoctorVitalsCard;
