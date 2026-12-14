import { useEffect, useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  PRIORITY_OPTIONS,
  evaluateVitalAlerts,
  stripVitalUnit,
} from "../../shared/hospitalSessionHelpers.js";

function NursePostLabReturnPage() {
  const {
    patientAccounts,
    hospitalQueue,
    specialists,
    getDoctorSlots,
    getDoctorScheduleStatus,
    routePostLabReturnToDoctor,
  } = useHospitalSession();

  const CLINICAL_DOCS = specialists.filter(
    (d) => d.departmentId !== "diagnostics",
  );

  const [listMode, setListMode] = useState("REPORTS");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMrn, setSelectedMrn] = useState(null);

  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [bp, setBp] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [tempC, setTempC] = useState("");
  const [spo2, setSpo2] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [painScore, setPainScore] = useState("1");
  const [priority, setPriority] = useState("FOLLOW_UP");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState(null);

  const queuedMrns = new Set(hospitalQueue.map((q) => q.patientMrn));
  const returningCandidates = patientAccounts.filter(
    (acc) => !queuedMrns.has(acc.patient.mrn),
  );
  const withReadyReports = returningCandidates.filter((acc) =>
    acc.labOrders.some((lab) => lab.status === "REPORT_READY"),
  );

  const baseList =
    listMode === "REPORTS" ? withReadyReports : returningCandidates;
  const query = searchTerm.trim().toLowerCase();
  const visiblePatients = baseList.filter(
    (acc) =>
      !query ||
      acc.patient.fullName.toLowerCase().includes(query) ||
      acc.patient.mrn.toLowerCase().includes(query) ||
      acc.labOrders.some((lab) => lab.testName.toLowerCase().includes(query)),
  );

  const selectedAccount =
    visiblePatients.find((acc) => acc.patient.mrn === selectedMrn) ||
    visiblePatients[0] ||
    null;

  const readyLabs = (selectedAccount?.labOrders || []).filter(
    (lab) => lab.status === "REPORT_READY",
  );
  const latestReadyLab = readyLabs[0] || null;
  const orderingDoc = latestReadyLab
    ? CLINICAL_DOCS.find((d) => d.name === latestReadyLab.orderedBy)
    : null;

  const doctorStatuses = CLINICAL_DOCS.map((doc) => {
    const queueItems = hospitalQueue.filter((q) => q.doctorId === doc.id);
    const inConsultation = queueItems.some(
      (q) => q.triageStatus === "IN_CONSULTATION",
    );
    const openSlots = getDoctorSlots(doc.id).filter((s) => s.available).length;
    const delayInfo = getDoctorScheduleStatus(doc.id);
    const estNextWaitMinutes =
      queueItems.length * 12 +
      (delayInfo.status === "PAUSED"
        ? Math.max(delayInfo.delayMinutes, 20)
        : delayInfo.delayMinutes);
    const isOrderingDoc = orderingDoc?.id === doc.id;
    const sameDeptAsOrdering =
      orderingDoc && doc.departmentId === orderingDoc.departmentId;

    return {
      ...doc,
      waitingCount: queueItems.length,
      inConsultation,
      openSlots,
      delayInfo,
      estNextWaitMinutes,
      isOrderingDoc,
      sameDeptAsOrdering,
      isFreeNow:
        queueItems.length === 0 && openSlots > 0 && !delayInfo.isDelayed,
    };
  }).sort((a, b) => {
    if (a.isOrderingDoc !== b.isOrderingDoc) return a.isOrderingDoc ? -1 : 1;
    if (a.sameDeptAsOrdering !== b.sameDeptAsOrdering) {
      return a.sameDeptAsOrdering ? -1 : 1;
    }
    if (a.estNextWaitMinutes !== b.estNextWaitMinutes) {
      return a.estNextWaitMinutes - b.estNextWaitMinutes;
    }
    if (a.waitingCount !== b.waitingCount) {
      return a.waitingCount - b.waitingCount;
    }
    return b.openSlots - a.openSlots;
  });

  useEffect(() => {
    if (!selectedAccount) return;
    const lastVital = selectedAccount.vitalsHistory[0] || null;
    setBp(stripVitalUnit(lastVital?.bp || "120/80"));
    setHeartRate(stripVitalUnit(lastVital?.heartRate || "78"));
    setTempC(stripVitalUnit(lastVital?.tempC || "36.8"));
    setSpo2(stripVitalUnit(lastVital?.spo2 || "98"));
    setWeightKg(stripVitalUnit(lastVital?.weightKg || "68"));
    setPainScore(stripVitalUnit(lastVital?.painScore || "1"));

    const hasHighFlag = readyLabs.some((lab) =>
      lab.findings?.some((f) => f.flag === "High"),
    );
    setPriority(hasHighFlag ? "URGENT" : "FOLLOW_UP");
    setNotes(
      latestReadyLab
        ? `Post-lab review for ${latestReadyLab.testName}.`
        : "Returning patient post-lab check-in.",
    );

    const bestDoc =
      doctorStatuses.find((d) => d.isOrderingDoc && d.openSlots > 0) ||
      doctorStatuses.find((d) => d.sameDeptAsOrdering && d.waitingCount === 0) ||
      doctorStatuses[0];
    setSelectedDoctorId(bestDoc?.id || CLINICAL_DOCS[0].id);
  }, [selectedAccount?.patient.mrn]);

  const liveAlerts = evaluateVitalAlerts({
    bp,
    heartRate,
    tempC,
    spo2,
    painScore,
  });

  function handleRouteSubmit(event) {
    event.preventDefault();
    if (!selectedAccount) return;

    const res = routePostLabReturnToDoctor({
      patientMrn: selectedAccount.patient.mrn,
      doctorId: selectedDoctorId,
      bp,
      heartRate,
      tempC,
      spo2,
      weightKg,
      painScore,
      priority,
      notes,
    });

    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }

    setFeedback({
      type: "success",
      text: `Sent ${res.patientName} (${res.token}, ₹0 Post-Lab Review) directly to ${res.doctorName} (${res.room}) as ${priority}.`,
    });
    setSelectedMrn(null);
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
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
            <h2>Returning With Lab Reports</h2>
            <span className="st-kicker">{visiblePatients.length} Shown</span>
          </div>

          <div className="st-toolbar">
            <div className="st-tab-bar" role="tablist" aria-label="Return queue filter">
              <button
                type="button"
                role="tab"
                aria-selected={listMode === "REPORTS"}
                className={`st-tab-btn ${listMode === "REPORTS" ? "is-active" : ""}`}
                onClick={() => setListMode("REPORTS")}
              >
                Reports Ready ({withReadyReports.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listMode === "ALL"}
                className={`st-tab-btn ${listMode === "ALL" ? "is-active" : ""}`}
                onClick={() => setListMode("ALL")}
              >
                All Returning ({returningCandidates.length})
              </button>
            </div>

            <div className="st-field" style={{ width: "100%" }}>
              <label htmlFor="nurse-return-search">
                Search Returning Patient by Name, MRN, or Test
              </label>
              <input
                id="nurse-return-search"
                type="search"
                className="st-input"
                placeholder="e.g. Meenakshi, Harish, Lipid Profile"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="st-queue-scroll" data-testid="nurse-return-list">
            {visiblePatients.length === 0 ? (
              <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
                No returning patients currently outside the active OPD queue.
              </p>
            ) : (
              visiblePatients.map((acc) => {
                const isSelected =
                  selectedAccount?.patient.mrn === acc.patient.mrn;
                const readyList = acc.labOrders.filter(
                  (l) => l.status === "REPORT_READY",
                );
                const hasHighFlag = readyList.some((l) =>
                  l.findings?.some((f) => f.flag === "High"),
                );

                return (
                  <button
                    key={acc.patient.mrn}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => {
                      setSelectedMrn(acc.patient.mrn);
                      setFeedback(null);
                    }}
                  >
                    <div className="st-queue-item-top">
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {acc.patient.mrn}
                      </span>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {hasHighFlag && (
                          <span className="st-badge EMERGENCY">High Flag</span>
                        )}
                        <span className="st-badge FOLLOW_UP">
                          {readyList.length} Report(s) Ready
                        </span>
                      </div>
                    </div>

                    <div className="st-queue-name">{acc.patient.fullName}</div>
                    <div className="st-queue-complaint">
                      {readyList[0]
                        ? `${readyList[0].testName} • Ordered by ${readyList[0].orderedBy}`
                        : "Returning outpatient chart"}
                    </div>
                    <div className="st-queue-meta">
                      <span>
                        Blood {acc.patient.bloodGroup} • Allergy:{" "}
                        {acc.patient.allergies}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="st-card">
          {!selectedAccount ? (
            <p style={{ color: "var(--ink-muted)" }}>
              Select a returning patient to review completed reports and check
              live doctor availability.
            </p>
          ) : (
            <form onSubmit={handleRouteSubmit} style={{ display: "grid", gap: 16 }}>
              <div className="st-card-head" style={{ marginBottom: 0 }}>
                <div>
                  <h2>{selectedAccount.patient.fullName}</h2>
                  <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                    {selectedAccount.patient.mrn} • {selectedAccount.patient.gender}{" "}
                    • Blood {selectedAccount.patient.bloodGroup}
                  </p>
                </div>
                <span className="st-badge FOLLOW_UP">₹0 Post-Lab Review</span>
              </div>

              {selectedAccount.patient.allergies &&
                selectedAccount.patient.allergies.toLowerCase() !==
                  "none listed" && (
                  <div className="st-clinical-flag-box">
                    <i
                      className="fa-solid fa-triangle-exclamation"
                      aria-hidden="true"
                    ></i>
                    <span>
                      <strong>Verified Allergy:</strong>{" "}
                      {selectedAccount.patient.allergies}
                    </span>
                  </div>
                )}

              {latestReadyLab && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 11,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-canvas)",
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <div className="st-queue-item-top">
                    <strong>
                      Latest Lab: {latestReadyLab.testName} (
                      {latestReadyLab.testCode})
                    </strong>
                    <span className="st-status-pill REPORT_READY">
                      REPORT READY
                    </span>
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    Ordered by {latestReadyLab.orderedBy} • Verified{" "}
                    {latestReadyLab.verifiedAt}
                  </p>
                  {latestReadyLab.findings?.length > 0 && (
                    <div className="st-table-wrap">
                      <table className="st-table">
                        <thead>
                          <tr>
                            <th>Metric</th>
                            <th>Result</th>
                            <th>Range</th>
                            <th>Flag</th>
                          </tr>
                        </thead>
                        <tbody>
                          {latestReadyLab.findings.map((f) => (
                            <tr key={f.metric}>
                              <td>{f.metric}</td>
                              <td>
                                <strong>{f.value}</strong>
                              </td>
                              <td>{f.range}</td>
                              <td>
                                <span
                                  className={`st-badge ${
                                    f.flag === "High" ? "EMERGENCY" : "STANDARD"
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
              )}

              <div>
                <div className="st-queue-item-top" style={{ marginBottom: 8 }}>
                  <strong style={{ fontSize: "0.88rem" }}>
                    Live Doctor &amp; Room Availability
                  </strong>
                  <span style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                    Synced with Website Slots &amp; Live OPD Rooms
                  </span>
                </div>

                <div
                  className="st-doc-avail-grid"
                  data-testid="nurse-doctor-availability"
                >
                  {doctorStatuses.map((doc) => {
                    const isPicked = selectedDoctorId === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        aria-pressed={isPicked}
                        className={`st-doc-avail-card ${
                          isPicked ? "is-selected" : ""
                        }`}
                        onClick={() => setSelectedDoctorId(doc.id)}
                      >
                        <div className="st-queue-item-top">
                          <strong style={{ fontSize: "0.86rem" }}>
                            {doc.name}
                          </strong>
                          <span
                            className={`st-badge ${
                              doc.waitingCount === 0 && doc.openSlots > 0
                                ? "FOLLOW_UP"
                                : doc.inConsultation
                                  ? "URGENT"
                                  : "STANDARD"
                            }`}
                          >
                            {doc.waitingCount === 0
                              ? "Available Now"
                              : `${doc.waitingCount} waiting`}
                          </span>
                        </div>

                        <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                          {doc.departmentName} • {doc.room}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 6,
                            fontSize: "0.72rem",
                          }}
                        >
                          <span className="st-badge PENDING">
                            {doc.openSlots} Open Slot(s)
                          </span>
                          <span
                            className={`st-badge ${
                              doc.delayInfo.status === "PAUSED"
                                ? "EMERGENCY"
                                : doc.delayInfo.isDelayed
                                  ? "URGENT"
                                  : "FOLLOW_UP"
                            }`}
                          >
                            {doc.delayInfo.status === "PAUSED"
                              ? `Paused (+${doc.delayInfo.delayMinutes}m)`
                              : doc.delayInfo.isDelayed
                                ? `Delayed +${doc.delayInfo.delayMinutes}m`
                                : "On Time"}{" "}
                            • ~{doc.estNextWaitMinutes}m
                          </span>
                          {doc.inConsultation && (
                            <span className="st-badge URGENT">
                              In Consultation
                            </span>
                          )}
                          {doc.isOrderingDoc && (
                            <span className="st-assign-pill">
                              Ordering Doctor
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="st-assign-box">
                <strong style={{ fontSize: "0.86rem" }}>
                  Verify Return Vitals &amp; Route Priority
                </strong>
                <div className="st-vitals-form-grid">
                  <div className="st-field">
                    <label htmlFor="ret-bp">BP (mmHg)</label>
                    <input
                      id="ret-bp"
                      type="text"
                      className="st-input"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                    />
                  </div>
                  <div className="st-field">
                    <label htmlFor="ret-hr">Heart Rate</label>
                    <input
                      id="ret-hr"
                      type="text"
                      className="st-input"
                      value={heartRate}
                      onChange={(e) => setHeartRate(e.target.value)}
                    />
                  </div>
                  <div className="st-field">
                    <label htmlFor="ret-temp">Temp (°C)</label>
                    <input
                      id="ret-temp"
                      type="text"
                      className="st-input"
                      value={tempC}
                      onChange={(e) => setTempC(e.target.value)}
                    />
                  </div>
                  <div className="st-field">
                    <label htmlFor="ret-spo2">SpO2 (%)</label>
                    <input
                      id="ret-spo2"
                      type="text"
                      className="st-input"
                      value={spo2}
                      onChange={(e) => setSpo2(e.target.value)}
                    />
                  </div>
                  <div className="st-field">
                    <label htmlFor="ret-weight">Weight (kg)</label>
                    <input
                      id="ret-weight"
                      type="text"
                      className="st-input"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                    />
                  </div>
                  <div className="st-field">
                    <label htmlFor="ret-pain">Pain (/10)</label>
                    <input
                      id="ret-pain"
                      type="text"
                      className="st-input"
                      value={painScore}
                      onChange={(e) => setPainScore(e.target.value)}
                    />
                  </div>
                </div>

                {liveAlerts.length > 0 && (
                  <div className="st-clinical-flag-box">
                    <i className="fa-solid fa-heart-pulse" aria-hidden="true"></i>
                    <span>Vital Flags: {liveAlerts.join(" • ")}</span>
                  </div>
                )}

                <div>
                  <span
                    style={{
                      display: "block",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      marginBottom: 6,
                    }}
                  >
                    Assign Review Priority
                  </span>
                  <div className="st-priority-picker">
                    {PRIORITY_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`st-priority-btn ${
                          priority === opt ? `is-active priority-${opt}` : ""
                        }`}
                        onClick={() => setPriority(opt)}
                      >
                        {opt.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="st-field">
                  <label htmlFor="ret-notes">Return Triage Note</label>
                  <input
                    id="ret-notes"
                    type="text"
                    className="st-input"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" className="st-btn st-btn-primary">
                  <i className="fa-solid fa-paper-plane" aria-hidden="true"></i>
                  Send Patient to Doctor Queue
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

export default NursePostLabReturnPage;
