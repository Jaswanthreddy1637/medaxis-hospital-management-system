import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  LAB_TEST_CATALOG,
  formatPriorityLabel,
} from "../../shared/hospitalSessionHelpers.js";
import DoctorVitalsCard from "../components/DoctorVitalsCard.jsx";
import PrescriptionBuilderSection from "../components/PrescriptionBuilderSection.jsx";
import { sortDoctorQueue } from "../doctorRosterHelpers.js";

function DoctorConsultationPadPage() {
  const {
    staffUser,
    hospitalQueue,
    patientAccounts,
    doctorFocusedQueueId,
    setDoctorFocusedQueueId,
    startDoctorConsultation,
    completeDoctorConsultation,
  } = useHospitalSession();

  const [diagnosis, setDiagnosis] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [recommendationsText, setRecommendationsText] = useState("");
  const [followUpNote, setFollowUpNote] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [rxMaxRefills, setRxMaxRefills] = useState("2");
  const [selectedLabCodes, setSelectedLabCodes] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const doctorQueue = sortDoctorQueue(
    hospitalQueue.filter((item) => item.doctorId === staffUser?.doctorId),
  );

  const selectedEntry =
    doctorQueue.find((item) => item.id === doctorFocusedQueueId) ||
    doctorQueue[0] ||
    null;

  const selectedAccount = selectedEntry
    ? patientAccounts.find(
        (acc) => acc.patient.mrn === selectedEntry.patientMrn,
      ) || null
    : null;
  const readyLabs = (selectedAccount?.labOrders || []).filter(
    (lab) => lab.status === "REPORT_READY",
  );
  const activeMeds = (selectedAccount?.prescriptions || [])
    .filter((rx) => rx.status === "ACTIVE")
    .flatMap((rx) => rx.items.map((item) => ({ ...item, rxId: rx.id })));

  useEffect(() => {
    setDiagnosis("");
    setClinicalNotes("");
    setRecommendationsText("");
    setFollowUpNote("");
    setMedicines([]);
    setRxMaxRefills("2");
    setSelectedLabCodes([]);
  }, [selectedEntry?.id]);

  function handleStartConsult() {
    if (!selectedEntry) return;
    const res = startDoctorConsultation({ queueId: selectedEntry.id });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    setFeedback({
      type: "success",
      text: `${selectedEntry.patientName} (${selectedEntry.token}) called into ${selectedEntry.room}. Room status locked for active consultation.`,
    });
  }

  function handleToggleLabCode(code) {
    setSelectedLabCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  }

  function handleCompleteConsultation(event) {
    event.preventDefault();
    if (!selectedEntry) return;

    const res = completeDoctorConsultation({
      queueId: selectedEntry.id,
      diagnosis,
      clinicalNotes,
      recommendationsText,
      followUpNote,
      medicines,
      labTestCodes: selectedLabCodes,
      rxMaxRefills,
    });

    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }

    const parts = ["Clinical summary saved"];
    if (res.prescription) {
      parts.push(`${res.prescription.items.length} medicine(s) prescribed`);
    }
    if (res.labOrders.length > 0) {
      parts.push(`${res.labOrders.length} lab panel(s) ordered`);
    }

    setFeedback({
      type: "success",
      text: `Completed visit for ${selectedEntry.patientName} (${selectedEntry.token}) — ${parts.join(", ")}. Synced to Patient Portal.`,
    });
    setDoctorFocusedQueueId(null);
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="st-card">
        <div className="st-card-head" style={{ marginBottom: 10 }}>
          <div>
            <h2>Room Encounter Queue ({staffUser?.room || "OPD"})</h2>
            <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
              Switch between checked-in patients assigned to {staffUser?.name}.
            </p>
          </div>
          <Link to="/doctor" className="st-btn">
            ← Overview &amp; Queue
          </Link>
        </div>

        <div className="st-switcher-strip" data-testid="doctor-consult-switcher">
          {doctorQueue.length === 0 ? (
            <span style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
              No patients remaining in your room queue.
            </span>
          ) : (
            doctorQueue.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`st-tab-btn ${
                  selectedEntry?.id === item.id ? "is-active" : ""
                }`}
                onClick={() => {
                  setDoctorFocusedQueueId(item.id);
                  setFeedback(null);
                }}
              >
                {item.token} • {item.patientName} (
                {item.triageStatus === "IN_CONSULTATION"
                  ? "Consulting"
                  : item.triageStatus === "READY_FOR_DOCTOR"
                    ? "Ready"
                    : "In Triage"}
                )
              </button>
            ))
          )}
        </div>
      </section>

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

      {selectedEntry && (
        <section className="st-card">
          <div className="st-card-head">
            <div>
              <h2>
                {selectedEntry.patientName}{" "}
                <span className="mono-code" style={{ fontSize: "0.85rem" }}>
                  ({selectedEntry.token})
                </span>
              </h2>
              <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                {selectedEntry.patientMrn} • {selectedEntry.ageGender} • Blood{" "}
                {selectedEntry.bloodGroup} • {selectedEntry.room}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {(selectedEntry.visitType === "POST_LAB_REVIEW" ||
                selectedEntry.returnReason === "Post-Lab Report Review") && (
                <span className="st-status-pill REPORT_READY">
                  POST-LAB RETURN
                </span>
              )}
              <span className={`st-badge ${selectedEntry.priority}`}>
                {formatPriorityLabel(selectedEntry.priority)}
              </span>
              <span className={`st-status-pill ${selectedEntry.triageStatus}`}>
                {selectedEntry.triageStatus.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          <div className="st-patient-banner">
            <div>
              <strong>Presenting Complaint:</strong>{" "}
              {selectedEntry.chiefComplaint}
            </div>
            <Link
              to="/doctor/patients"
              state={{ patientMrn: selectedEntry.patientMrn }}
              className="st-btn"
            >
              Open Full Patient Chart →
            </Link>
          </div>

          {selectedEntry.allergies &&
            selectedEntry.allergies.toLowerCase() !== "none listed" && (
              <div
                className="st-clinical-flag-box"
                style={{ marginBottom: 14 }}
                data-testid="doctor-allergy-banner"
              >
                <i
                  className="fa-solid fa-triangle-exclamation"
                  aria-hidden="true"
                ></i>
                <span>
                  <strong>Verified Allergy Alert:</strong>{" "}
                  {selectedEntry.allergies}
                </span>
              </div>
            )}

          {selectedEntry.triageStatus === "AWAITING_TRIAGE" ? (
            <div
              className="st-locked-banner"
              data-testid="doctor-awaiting-triage-lock"
            >
              <i
                className="fa-regular fa-hourglass-half"
                aria-hidden="true"
              ></i>
              <div>
                <strong>Awaiting Triage Nurse Assessment</strong>
                <div>
                  This patient is still at the Triage Desk waiting for arrival
                  vitals and clinical priority before consultation can begin.
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              <DoctorVitalsCard vitals={selectedEntry.latestVitals} />

              {(readyLabs.length > 0 || activeMeds.length > 0) && (
                <div
                  data-testid="consult-clinical-brief"
                  style={{
                    padding: 13,
                    borderRadius: 11,
                    background: "var(--bg-canvas)",
                    border: "1px solid var(--border-subtle)",
                    display: "grid",
                    gap: 12,
                  }}
                >
                  {readyLabs.length > 0 && (
                    <div style={{ display: "grid", gap: 8 }}>
                      <div className="st-queue-item-top">
                        <strong style={{ fontSize: "0.84rem" }}>
                          Verified Lab Reports Ready ({readyLabs.length})
                        </strong>
                        <span className="st-status-pill REPORT_READY">
                          REPORT READY
                        </span>
                      </div>
                      {readyLabs.slice(0, 2).map((lab) => (
                        <div key={lab.id} style={{ display: "grid", gap: 6 }}>
                          <div style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                            {lab.testName} ({lab.testCode}) •{" "}
                            <span style={{ fontWeight: 500, color: "var(--ink-muted)" }}>
                              Verified {lab.verifiedAt}
                            </span>
                          </div>
                          {lab.findings?.length > 0 && (
                            <div className="st-table-wrap">
                              <table className="st-table">
                                <thead>
                                  <tr>
                                    <th>Metric</th>
                                    <th>Result</th>
                                    <th>Reference</th>
                                    <th>Flag</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {lab.findings.map((f) => (
                                    <tr key={f.metric}>
                                      <td>{f.metric}</td>
                                      <td>
                                        <strong>{f.value}</strong>
                                      </td>
                                      <td>{f.range}</td>
                                      <td>
                                        <span
                                          className={`st-badge ${
                                            f.flag === "High"
                                              ? "EMERGENCY"
                                              : "STANDARD"
                                          }`}
                                        >
                                          {f.flag}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeMeds.length > 0 && (
                    <div style={{ display: "grid", gap: 6 }}>
                      <strong style={{ fontSize: "0.82rem" }}>
                        Current Active Medications ({activeMeds.length})
                      </strong>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {activeMeds.map((med, idx) => (
                          <span
                            key={`${med.rxId}-${med.name}-${idx}`}
                            className="st-badge FOLLOW_UP"
                          >
                            {med.name} • {med.frequency}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="st-consult-status-bar" style={{ marginBottom: 0 }}>
                {selectedEntry.triageStatus === "IN_CONSULTATION" ? (
                  <>
                    <div>
                      <strong>Consultation Active in {selectedEntry.room}</strong>
                      <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                        Nurse queue routing is locked while you examine this
                        patient.
                      </p>
                    </div>
                    <span className="st-status-pill IN_CONSULTATION">
                      In Consultation Now
                    </span>
                  </>
                ) : (
                  <>
                    <div>
                      <strong>Ready Outside {selectedEntry.room}</strong>
                      <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                        Call patient in to mark room active before recording orders.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="st-btn st-btn-primary"
                      onClick={handleStartConsult}
                    >
                      <i className="fa-solid fa-door-open" aria-hidden="true"></i>
                      Call Patient Into Room
                    </button>
                  </>
                )}
              </div>

              <form
                onSubmit={handleCompleteConsultation}
                style={{ display: "grid", gap: 14 }}
              >
                <div className="st-field">
                  <label htmlFor="doc-diagnosis">
                    Primary Clinical Diagnosis *
                  </label>
                  <input
                    id="doc-diagnosis"
                    type="text"
                    className="st-input"
                    placeholder="e.g. Hypertensive Urgency — Stable After Oxygen Support"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                  />
                </div>

                <div className="st-field">
                  <label htmlFor="doc-notes">
                    Examination &amp; Clinical Notes
                  </label>
                  <textarea
                    id="doc-notes"
                    rows={2}
                    className="st-textarea"
                    placeholder="Physical exam findings, auscultation, clinical impression..."
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                  />
                </div>

                <div className="st-assign-grid">
                  <div className="st-field">
                    <label htmlFor="doc-recommendations">
                      Patient Care Recommendations (1 per line)
                    </label>
                    <textarea
                      id="doc-recommendations"
                      rows={2}
                      className="st-textarea"
                      placeholder={
                        "Walk 30 minutes daily\nTrack morning home BP log"
                      }
                      value={recommendationsText}
                      onChange={(e) => setRecommendationsText(e.target.value)}
                    />
                  </div>

                  <div className="st-field">
                    <label htmlFor="doc-followup">Follow-Up Guidance</label>
                    <input
                      id="doc-followup"
                      type="text"
                      className="st-input"
                      placeholder="e.g. Review after fasting lab reports in 3 days"
                      value={followUpNote}
                      onChange={(e) => setFollowUpNote(e.target.value)}
                    />
                  </div>
                </div>

                <PrescriptionBuilderSection
                  allergies={selectedEntry.allergies}
                  medicines={medicines}
                  onChangeMedicines={setMedicines}
                  rxMaxRefills={rxMaxRefills}
                  onChangeRefills={setRxMaxRefills}
                  refillSelectId="consult-refills"
                />

                <div className="st-assign-box">
                  <div className="st-queue-item-top">
                    <strong style={{ fontSize: "0.86rem" }}>
                      Order Diagnostic Lab Tests
                    </strong>
                    <span style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                      Settled at Front Desk before sample draw
                    </span>
                  </div>

                  <div className="st-lab-check-grid">
                    {LAB_TEST_CATALOG.map((test) => {
                      const checked = selectedLabCodes.includes(test.code);
                      return (
                        <label
                          key={test.code}
                          className={`st-lab-check-card ${
                            checked ? "is-selected" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleLabCode(test.code)}
                          />
                          <div>
                            <strong style={{ display: "block" }}>
                              {test.name}
                            </strong>
                            <span
                              style={{
                                color: "var(--ink-muted)",
                                fontSize: "0.74rem",
                              }}
                            >
                              {test.code} • ₹{test.fee} • {test.sampleType}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: 10,
                  }}
                >
                  <button type="submit" className="st-btn st-btn-primary">
                    <i
                      className="fa-solid fa-file-signature"
                      aria-hidden="true"
                    ></i>
                    Complete Consultation &amp; Issue Orders
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default DoctorConsultationPadPage;
