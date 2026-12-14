import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  PRIORITY_OPTIONS,
  evaluateVitalAlerts,
  formatPriorityLabel,
  stripVitalUnit,
} from "../../shared/hospitalSessionHelpers.js";

const PRIORITY_RANK = {
  EMERGENCY: 0,
  URGENT: 1,
  STANDARD: 2,
  FOLLOW_UP: 3,
  PENDING: 4,
};

function NurseTriageQueuePage() {
  const {
    hospitalQueue,
    triageLog,
    departments,
    specialists,
    recordTriageAssessment,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const [queueFilter, setQueueFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedQueueId, setSelectedQueueId] = useState(
    () =>
      hospitalQueue.find((q) => q.triageStatus === "AWAITING_TRIAGE")?.id ||
      hospitalQueue[0]?.id ||
      null,
  );

  const [bp, setBp] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [tempC, setTempC] = useState("");
  const [spo2, setSpo2] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [painScore, setPainScore] = useState("2");
  const [allergies, setAllergies] = useState("");
  const [assignedDeptId, setAssignedDeptId] = useState("");
  const [assignedDoctorId, setAssignedDoctorId] = useState("");
  const [priority, setPriority] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState(null);

  const selectedEntry =
    hospitalQueue.find((item) => item.id === selectedQueueId) ||
    hospitalQueue[0] ||
    null;

  useEffect(() => {
    if (!selectedEntry) return;
    const prevVitals = selectedEntry.latestVitals;
    setBp(stripVitalUnit(prevVitals?.bp || ""));
    setHeartRate(stripVitalUnit(prevVitals?.heartRate || ""));
    setTempC(stripVitalUnit(prevVitals?.tempC || ""));
    setSpo2(stripVitalUnit(prevVitals?.spo2 || ""));
    setWeightKg(stripVitalUnit(prevVitals?.weightKg || ""));
    setPainScore(stripVitalUnit(prevVitals?.painScore || "2"));
    setAllergies(selectedEntry.allergies || "None listed");
    setAssignedDeptId(selectedEntry.departmentId || "");
    setAssignedDoctorId(selectedEntry.doctorId || "");
    setPriority(
      PRIORITY_OPTIONS.includes(selectedEntry.priority)
        ? selectedEntry.priority
        : "",
    );
    setNotes(prevVitals?.notes || "");
  }, [selectedEntry?.id]);

  const awaitingCount = hospitalQueue.filter(
    (q) => q.triageStatus === "AWAITING_TRIAGE",
  ).length;
  const unassignedCount = hospitalQueue.filter(
    (q) =>
      q.triageStatus === "AWAITING_TRIAGE" &&
      (q.needsDoctorAssignment || !q.doctorId),
  ).length;
  const urgentCount = hospitalQueue.filter((q) =>
    ["EMERGENCY", "URGENT"].includes(q.priority),
  ).length;
  const clearedCount = hospitalQueue.filter((q) =>
    ["READY_FOR_DOCTOR", "IN_CONSULTATION"].includes(q.triageStatus),
  ).length;

  const sortedQueue = [...hospitalQueue].sort((a, b) => {
    if (a.triageStatus === "AWAITING_TRIAGE" && b.triageStatus !== "AWAITING_TRIAGE") {
      return -1;
    }
    if (a.triageStatus !== "AWAITING_TRIAGE" && b.triageStatus === "AWAITING_TRIAGE") {
      return 1;
    }
    return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
  });

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleQueue = sortedQueue.filter((item) => {
    const matchesStatus =
      queueFilter === "ALL" ||
      (queueFilter === "AWAITING" && item.triageStatus === "AWAITING_TRIAGE") ||
      (queueFilter === "UNASSIGNED" &&
        item.triageStatus === "AWAITING_TRIAGE" &&
        (item.needsDoctorAssignment || !item.doctorId)) ||
      (queueFilter === "CLEARED" &&
        ["READY_FOR_DOCTOR", "IN_CONSULTATION"].includes(item.triageStatus));

    const matchesSearch =
      !normalizedSearch ||
      item.token.toLowerCase().includes(normalizedSearch) ||
      item.patientName.toLowerCase().includes(normalizedSearch) ||
      item.patientMrn.toLowerCase().includes(normalizedSearch);

    return matchesStatus && matchesSearch;
  });

  const liveThresholdAlerts = evaluateVitalAlerts({
    bp,
    heartRate,
    tempC,
    spo2,
    painScore,
  });

  function handleAssignDeptChange(deptId) {
    setAssignedDeptId(deptId);
    const firstDoc = specialists.find((d) => d.departmentId === deptId);
    setAssignedDoctorId(firstDoc ? firstDoc.id : "");
  }

  function handleSaveVitals(event) {
    event.preventDefault();
    if (!selectedEntry) return;

    const result = recordTriageAssessment({
      queueId: selectedEntry.id,
      assignedDoctorId,
      bp,
      heartRate,
      tempC,
      spo2,
      weightKg,
      painScore,
      allergies,
      priority,
      notes,
    });

    if (!result.ok) {
      setFeedback({ type: "error", text: result.error });
      return;
    }

    setFeedback({
      type: "success",
      text: `Vitals & allergy check saved for ${selectedEntry.patientName} (${selectedEntry.token}) — routed to ${result.logItem.doctorName} (${result.logItem.departmentName}) as ${priority}.`,
    });
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="st-kpi-grid">
        <article className="st-kpi-card">
          <span className="st-kicker">Awaiting Triage</span>
          <strong className="st-kpi-value mono-code">{awaitingCount}</strong>
          <span className="st-kpi-sub">Checked-in patients pending vitals</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Urgent / Emergency</span>
          <strong className="st-kpi-value mono-code">{urgentCount}</strong>
          <span className="st-kpi-sub">High-priority cases active now</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Cleared for Doctor</span>
          <strong className="st-kpi-value mono-code">{clearedCount}</strong>
          <span className="st-kpi-sub">Ready or currently in room</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Shift Assessments</span>
          <strong className="st-kpi-value mono-code">{triageLog.length}</strong>
          <span className="st-kpi-sub">Logged in triage audit history</span>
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

      <div className="st-triage-split">
        <section className="st-card">
          <div className="st-card-head">
            <h2>Checked-In Waiting Queue</h2>
            <span className="st-kicker">{visibleQueue.length} Shown</span>
          </div>

          <div className="st-toolbar">
            <div className="st-tab-bar" role="tablist" aria-label="Triage queue filter">
              {[
                { id: "ALL", label: `All (${hospitalQueue.length})` },
                { id: "AWAITING", label: `Awaiting (${awaitingCount})` },
                { id: "UNASSIGNED", label: `Needs Doctor (${unassignedCount})` },
                { id: "CLEARED", label: `Cleared (${clearedCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={queueFilter === tab.id}
                  className={`st-tab-btn ${
                    queueFilter === tab.id ? "is-active" : ""
                  }`}
                  onClick={() => setQueueFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="st-field" style={{ marginBottom: 12 }}>
            <label htmlFor="nurse-queue-search">
              Find Patient by Token, Name, or MRN
            </label>
            <input
              id="nurse-queue-search"
              type="search"
              className="st-input"
              placeholder="e.g. CARD-014, Aarav, MRN-2026-0418"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="st-queue-scroll" data-testid="nurse-queue-scroll">
            {visibleQueue.length > 0 ? (
              visibleQueue.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`st-queue-item ${
                    selectedEntry?.id === item.id ? "is-selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedQueueId(item.id);
                    setFeedback(null);
                  }}
                >
                  <div className="st-queue-item-top">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {item.token}
                      </span>
                      <span className={`st-badge ${item.priority}`}>
                        {formatPriorityLabel(item.priority)}
                      </span>
                      {(item.needsDoctorAssignment || !item.doctorId) && (
                        <span className="st-assign-pill">
                          Needs Doctor Assignment
                        </span>
                      )}
                    </div>
                    <span className={`st-status-pill ${item.triageStatus}`}>
                      {item.triageStatus.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div>
                    <h3>{item.patientName}</h3>
                    <p
                      style={{
                        fontSize: "0.81rem",
                        color: "var(--ink-secondary)",
                        marginTop: 2,
                      }}
                    >
                      {item.chiefComplaint}
                    </p>
                  </div>

                  <div className="st-queue-item-meta">
                    <span className="mono-code">{item.patientMrn}</span>
                    <span>
                      {item.doctorName} • {item.room}
                    </span>
                    <span>
                      Allergies: <strong>{item.allergies}</strong>
                    </span>
                  </div>
                </button>
              ))
            ) : (
              <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
                No checked-in patients match this filter.
              </p>
            )}
          </div>
        </section>

        <section className="st-card">
          {selectedEntry ? (
            <>
              <div className="st-card-head">
                <div>
                  <span className="st-kicker">
                    {selectedEntry.token} • {selectedEntry.patientMrn}
                  </span>
                  <h2>{selectedEntry.patientName}</h2>
                  <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                    {selectedEntry.ageGender} • Blood Group:{" "}
                    <strong>{selectedEntry.bloodGroup}</strong> •{" "}
                    {selectedEntry.doctorName} ({selectedEntry.room})
                  </p>
                </div>
                <span className={`st-badge ${selectedEntry.priority}`}>
                  {formatPriorityLabel(selectedEntry.priority)}
                </span>
              </div>

              <div className="st-allergy-banner">
                <span>
                  <i className="fa-solid fa-triangle-exclamation"></i> Known
                  Allergies: <strong>{selectedEntry.allergies}</strong>
                </span>
                <span>Checked in: {selectedEntry.checkedInAt}</span>
              </div>

              {selectedEntry.triageStatus === "AWAITING_TRIAGE" ? (
                <form
                  className="st-field"
                  style={{ gap: 14 }}
                  onSubmit={handleSaveVitals}
                >
                  <div className="st-vitals-form-grid">
                    <div className="st-field">
                      <label htmlFor="nurse-bp">Blood Pressure (mmHg)</label>
                      <input
                        id="nurse-bp"
                        type="text"
                        required
                        className="st-input"
                        placeholder="120/80"
                        value={bp}
                        onChange={(e) => setBp(e.target.value)}
                      />
                    </div>

                    <div className="st-field">
                      <label htmlFor="nurse-hr">Heart Rate (bpm)</label>
                      <input
                        id="nurse-hr"
                        type="text"
                        required
                        className="st-input"
                        placeholder="78"
                        value={heartRate}
                        onChange={(e) => setHeartRate(e.target.value)}
                      />
                    </div>

                    <div className="st-field">
                      <label htmlFor="nurse-temp">Temperature (°C)</label>
                      <input
                        id="nurse-temp"
                        type="text"
                        required
                        className="st-input"
                        placeholder="36.8"
                        value={tempC}
                        onChange={(e) => setTempC(e.target.value)}
                      />
                    </div>

                    <div className="st-field">
                      <label htmlFor="nurse-spo2">SpO2 (%)</label>
                      <input
                        id="nurse-spo2"
                        type="text"
                        required
                        className="st-input"
                        placeholder="98"
                        value={spo2}
                        onChange={(e) => setSpo2(e.target.value)}
                      />
                    </div>

                    <div className="st-field">
                      <label htmlFor="nurse-weight">Weight (kg)</label>
                      <input
                        id="nurse-weight"
                        type="text"
                        required
                        className="st-input"
                        placeholder="64"
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                      />
                    </div>

                    <div className="st-field">
                      <label htmlFor="nurse-pain">Pain Score (/10)</label>
                      <input
                        id="nurse-pain"
                        type="number"
                        min="0"
                        max="10"
                        required
                        className="st-input"
                        value={painScore}
                        onChange={(e) => setPainScore(e.target.value)}
                      />
                    </div>
                  </div>

                  {liveThresholdAlerts.length > 0 && (
                    <div
                      className="st-clinical-flag-box"
                      data-testid="vital-threshold-alerts"
                    >
                      <i className="fa-solid fa-bell"></i>
                      <span>
                        Abnormal Vitals Flagged: {liveThresholdAlerts.join(" • ")}{" "}
                        — consider <strong>URGENT</strong> or{" "}
                        <strong>EMERGENCY</strong> priority.
                      </span>
                    </div>
                  )}

                  <div className="st-field">
                    <label htmlFor="nurse-allergies">Verified Allergies</label>
                    <input
                      id="nurse-allergies"
                      type="text"
                      className="st-input"
                      placeholder="e.g., Penicillin, Sulfa drugs, None listed"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                    />
                  </div>

                  <div
                    className={`st-assign-box ${
                      selectedEntry.needsDoctorAssignment || !selectedEntry.doctorId
                        ? "is-needed"
                        : ""
                    }`}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="st-kicker">
                        {selectedEntry.needsDoctorAssignment ||
                        !selectedEntry.doctorId
                          ? "Assign Specialist After Triage"
                          : "Doctor Routing (Patient Preferred)"}
                      </span>
                      {selectedEntry.doctorId && (
                        <span style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                          Booked: {selectedEntry.doctorName}
                        </span>
                      )}
                    </div>

                    <div className="st-assign-grid">
                      <div className="st-field">
                        <label htmlFor="nurse-assign-dept">
                          Assign Department
                        </label>
                        <select
                          id="nurse-assign-dept"
                          required
                          className="st-input"
                          value={assignedDeptId}
                          onChange={(e) =>
                            handleAssignDeptChange(e.target.value)
                          }
                        >
                          <option value="">-- Choose Department --</option>
                          {departments.filter(
                            (d) => d.id !== "diagnostics",
                          ).map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="st-field">
                        <label htmlFor="nurse-assign-doc">
                          Assign Specialist Doctor
                        </label>
                        <select
                          id="nurse-assign-doc"
                          required
                          className="st-input"
                          value={assignedDoctorId}
                          onChange={(e) => setAssignedDoctorId(e.target.value)}
                        >
                          <option value="">-- Choose Doctor --</option>
                          {specialists.filter(
                            (d) =>
                              !assignedDeptId ||
                              d.departmentId === assignedDeptId,
                          ).map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              {doc.name} ({doc.room})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {assignedDoctorId &&
                      getDoctorScheduleStatus(assignedDoctorId).isDelayed && (
                        <div className="st-delay-notice-inline">
                          <i className="fa-regular fa-clock" aria-hidden="true"></i>
                          <span>
                            Assigned specialist is running{" "}
                            <strong>
                              +{getDoctorScheduleStatus(assignedDoctorId).delayMinutes}m
                            </strong>{" "}
                            late (
                            {getDoctorScheduleStatus(assignedDoctorId).reason ||
                              "Schedule overrun"}
                            ) — factor into room wait guidance.
                          </span>
                        </div>
                      )}
                  </div>

                  <div className="st-field">
                    <label>Assign Triage Priority</label>
                    <div
                      className="st-priority-picker"
                      role="group"
                      aria-label="Assign Triage Priority"
                    >
                      {PRIORITY_OPTIONS.map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={priority === option}
                          className={`st-priority-btn priority-${option} ${
                            priority === option ? "is-active" : ""
                          }`}
                          onClick={() => setPriority(option)}
                        >
                          {option.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="st-field">
                    <label htmlFor="nurse-notes">Nurse Triage Notes</label>
                    <textarea
                      id="nurse-notes"
                      rows={3}
                      className="st-textarea"
                      placeholder="Arrival observations, oxygen or mobility notes for the physician..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="st-btn st-btn-primary">
                    <i className="fa-solid fa-notes-medical"></i>
                    Save Vitals &amp; Route to Doctor
                  </button>
                </form>
              ) : (
                <div
                  data-testid="locked-triage-summary"
                  style={{ display: "grid", gap: 14 }}
                >
                  <div className="st-locked-banner">
                    <i className="fa-solid fa-lock" aria-hidden="true"></i>
                    <span>
                      {selectedEntry.triageStatus === "IN_CONSULTATION"
                        ? `Consultation in progress with ${selectedEntry.doctorName} — initial triage sheet is read-only.`
                        : `Triage cleared & routed to ${selectedEntry.doctorName} — recorded vitals and allergies are locked for clinical audit.`}
                    </span>
                  </div>

                  {selectedEntry.latestVitals && (
                    <>
                      <div className="st-vitals-strip">
                        <div className="st-vital-chip">
                          <span>Blood Pressure</span>
                          <strong>{selectedEntry.latestVitals.bp}</strong>
                        </div>
                        <div className="st-vital-chip">
                          <span>Heart Rate</span>
                          <strong>{selectedEntry.latestVitals.heartRate}</strong>
                        </div>
                        <div className="st-vital-chip">
                          <span>Temperature</span>
                          <strong>{selectedEntry.latestVitals.tempC}</strong>
                        </div>
                        <div className="st-vital-chip">
                          <span>SpO2</span>
                          <strong>{selectedEntry.latestVitals.spo2}</strong>
                        </div>
                        <div className="st-vital-chip">
                          <span>Weight</span>
                          <strong>{selectedEntry.latestVitals.weightKg}</strong>
                        </div>
                        <div className="st-vital-chip">
                          <span>Pain Score</span>
                          <strong>{selectedEntry.latestVitals.painScore}</strong>
                        </div>
                      </div>

                      {evaluateVitalAlerts(selectedEntry.latestVitals).length >
                        0 && (
                        <div className="st-clinical-flag-box">
                          <i className="fa-solid fa-bell"></i>
                          <span>
                            Flagged Readings:{" "}
                            {evaluateVitalAlerts(
                              selectedEntry.latestVitals,
                            ).join(" • ")}
                          </span>
                        </div>
                      )}

                      <div
                        style={{
                          padding: "12px 14px",
                          borderRadius: 10,
                          background: "var(--bg-canvas)",
                          border: "1px solid var(--border-subtle)",
                          display: "grid",
                          gap: 6,
                          fontSize: "0.83rem",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <div>
                          <strong>Stage:</strong> {selectedEntry.stage}
                        </div>
                        <div>
                          <strong>Triage Notes:</strong>{" "}
                          {selectedEntry.latestVitals.notes}
                        </div>
                        <div style={{ color: "var(--ink-muted)", fontSize: "0.78rem" }}>
                          Logged by {selectedEntry.latestVitals.nurseName} •{" "}
                          {selectedEntry.latestVitals.date}
                        </div>
                      </div>
                    </>
                  )}

                  {selectedEntry.triageStatus === "READY_FOR_DOCTOR" && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                      }}
                    >
                      <Link to="/nurse/queue" className="st-btn">
                        <i className="fa-solid fa-sliders"></i>
                        Adjust Priority in Room Routing →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p style={{ color: "var(--ink-muted)" }}>
              Select a checked-in patient from the queue to record vitals.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

export default NurseTriageQueuePage;
