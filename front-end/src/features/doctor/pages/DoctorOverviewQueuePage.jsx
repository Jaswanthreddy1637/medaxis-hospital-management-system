import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  addMinutesToTimeString,
  computeAgeLabel,
  evaluateVitalAlerts,
  formatPriorityLabel,
} from "../../shared/hospitalSessionHelpers.js";
import DoctorVitalsCard from "../components/DoctorVitalsCard.jsx";
import DoctorDelayControlBar from "../../staff/components/DoctorDelayControlBar.jsx";
import {
  getDoctorPatientRoster,
  sortDoctorQueue,
} from "../doctorRosterHelpers.js";

function DoctorOverviewQueuePage() {
  const navigate = useNavigate();
  const {
    staffUser,
    hospitalQueue,
    patientAccounts,
    doctorConsultations,
    doctorFocusedQueueId,
    setDoctorFocusedQueueId,
    startDoctorConsultation,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const [queueFilter, setQueueFilter] = useState("READY");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBookedKey, setSelectedBookedKey] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const doctorQueue = hospitalQueue.filter(
    (item) => item.doctorId === staffUser?.doctorId,
  );
  const sortedQueue = sortDoctorQueue(doctorQueue);
  const roomDelay = staffUser?.doctorId
    ? getDoctorScheduleStatus(staffUser.doctorId)
    : null;

  const upcomingBooked = patientAccounts
    .flatMap((acc) =>
      acc.appointments
        .filter(
          (apt) =>
            apt.doctorId === staffUser?.doctorId &&
            ["BOOKED", "CONFIRMED"].includes(apt.status),
        )
        .map((apt) => ({
          ...apt,
          patientMrn: acc.patient.mrn,
          patientName: acc.patient.fullName,
          ageGender: `${computeAgeLabel(acc.patient.dob)} • ${acc.patient.gender}`,
          bloodGroup: acc.patient.bloodGroup || "Unknown",
          allergies: acc.patient.allergies || "None listed",
        })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const readyCount = doctorQueue.filter((q) =>
    ["READY_FOR_DOCTOR", "IN_CONSULTATION"].includes(q.triageStatus),
  ).length;
  const urgentCount = doctorQueue.filter((q) =>
    ["EMERGENCY", "URGENT"].includes(q.priority),
  ).length;
  const inTriageCount = doctorQueue.filter(
    (q) => q.triageStatus === "AWAITING_TRIAGE",
  ).length;
  const postLabReturnCount = doctorQueue.filter(
    (q) =>
      q.visitType === "POST_LAB_REVIEW" ||
      q.returnReason === "Post-Lab Report Review",
  ).length;
  const completedCount = doctorConsultations.filter(
    (c) => c.doctorId === staffUser?.doctorId,
  ).length;

  const activeConsultEntry =
    sortedQueue.find((q) => q.triageStatus === "IN_CONSULTATION") || null;
  const nextReadyEntry =
    sortedQueue.find((q) => q.triageStatus === "READY_FOR_DOCTOR") || null;

  const query = searchTerm.trim().toLowerCase();
  const visibleQueue = sortedQueue.filter((item) => {
    const matchesTab =
      queueFilter === "ALL" ||
      (queueFilter === "READY" &&
        ["READY_FOR_DOCTOR", "IN_CONSULTATION"].includes(item.triageStatus)) ||
      (queueFilter === "TRIAGE" && item.triageStatus === "AWAITING_TRIAGE");

    const matchesSearch =
      !query ||
      item.token.toLowerCase().includes(query) ||
      item.patientName.toLowerCase().includes(query) ||
      item.patientMrn.toLowerCase().includes(query);

    return matchesTab && matchesSearch;
  });

  const visibleBooked = upcomingBooked.filter(
    (apt) =>
      !query ||
      apt.patientName.toLowerCase().includes(query) ||
      apt.patientMrn.toLowerCase().includes(query) ||
      apt.chiefComplaint.toLowerCase().includes(query),
  );

  const selectedEntry =
    queueFilter === "BOOKED"
      ? null
      : doctorQueue.find((item) => item.id === doctorFocusedQueueId) ||
        visibleQueue[0] ||
        sortedQueue[0] ||
        null;

  const selectedBookedApt =
    queueFilter === "BOOKED"
      ? visibleBooked.find((apt) => apt.id === selectedBookedKey) ||
        visibleBooked[0] ||
        null
      : null;

  const focusedMrn =
    selectedEntry?.patientMrn || selectedBookedApt?.patientMrn || null;
  const focusedAccount = focusedMrn
    ? patientAccounts.find((acc) => acc.patient.mrn === focusedMrn) || null
    : null;

  const activeMeds = (focusedAccount?.prescriptions || [])
    .filter((rx) => rx.status === "ACTIVE")
    .flatMap((rx) => rx.items.map((item) => ({ ...item, rxId: rx.id })));

  const patientLabs = (focusedAccount?.labOrders || []).slice(0, 3);

  const lastCompletedApt =
    (focusedAccount?.appointments || [])
      .filter((a) => a.status === "COMPLETED")
      .sort((a, b) => b.date.localeCompare(a.date))[0] || null;

  const rosterAccounts = getDoctorPatientRoster({
    staffUser,
    hospitalQueue,
    patientAccounts,
  });

  const roomAlerts = [
    ...doctorQueue
      .filter(
        (q) =>
          q.visitType === "POST_LAB_REVIEW" ||
          q.returnReason === "Post-Lab Report Review",
      )
      .map((q) => ({
        id: `ret-${q.id}`,
        queueId: q.id,
        mrn: q.patientMrn,
        title: `Post-Lab Return: ${q.patientName} (${q.token})`,
        subtitle: "Ready with verified lab results & updated vitals",
        statusLabel: "POST-LAB READY",
        tone: "REPORT_READY",
      })),
    ...doctorQueue
      .filter(
        (q) => q.latestVitals && evaluateVitalAlerts(q.latestVitals).length > 0,
      )
      .map((q) => ({
        id: `vit-${q.id}`,
        queueId: q.id,
        mrn: q.patientMrn,
        title: `Vital Alert: ${q.patientName} (${q.token})`,
        subtitle: evaluateVitalAlerts(q.latestVitals).join(" • "),
        statusLabel: q.priority,
        tone: "EMERGENCY",
      })),
    ...rosterAccounts
      .flatMap((acc) =>
        acc.labOrders.map((lab) => ({
          ...lab,
          patientName: acc.patient.fullName,
          patientMrn: acc.patient.mrn,
        })),
      )
      .filter(
        (lab) =>
          lab.findings?.some((f) => f.flag === "High") ||
          lab.status === "AWAITING_PAYMENT",
      )
      .map((lab) => ({
        id: `lab-${lab.patientMrn}-${lab.id}`,
        queueId:
          doctorQueue.find((q) => q.patientMrn === lab.patientMrn)?.id || null,
        mrn: lab.patientMrn,
        title: lab.testName,
        subtitle: `${lab.patientName} (${lab.patientMrn})`,
        statusLabel: lab.status.replace(/_/g, " "),
        tone: lab.status,
      })),
  ].slice(0, 5);

  function handleCallPatientIntoRoom(targetEntry) {
    if (!targetEntry) return;
    const res = startDoctorConsultation({ queueId: targetEntry.id });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    setDoctorFocusedQueueId(targetEntry.id);
    setQueueFilter("READY");
    setFeedback({
      type: "success",
      text: `${targetEntry.patientName} (${targetEntry.token}) called into ${targetEntry.room}. Proceed to Active Consultation to record diagnosis & orders.`,
    });
  }

  function handleAlertClick(alert) {
    if (alert.queueId) {
      setQueueFilter("ALL");
      setDoctorFocusedQueueId(alert.queueId);
      return;
    }
    navigate("/doctor/patients", { state: { patientMrn: alert.mrn } });
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="st-kpi-grid">
        <article className="st-kpi-card">
          <span className="st-kicker">Ready in My Room</span>
          <strong className="st-kpi-value mono-code">{readyCount}</strong>
          <span className="st-kpi-sub">
            {staffUser?.room || "OPD"} • Cleared by Triage
          </span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Urgent / Emergency</span>
          <strong className="st-kpi-value mono-code">{urgentCount}</strong>
          <span className="st-kpi-sub">
            {postLabReturnCount > 0
              ? `${postLabReturnCount} post-lab return(s) waiting`
              : "Priority tokens queued for you"}
          </span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">In Nurse Triage</span>
          <strong className="st-kpi-value mono-code">{inTriageCount}</strong>
          <span className="st-kpi-sub">Awaiting arrival vitals check</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Expected / Completed</span>
          <strong className="st-kpi-value mono-code">
            {upcomingBooked.length} / {completedCount}
          </strong>
          <span className="st-kpi-sub">
            Booked arriving • Finalized today
          </span>
        </article>
      </div>

      {staffUser?.doctorId && (
        <section className="st-room-hero" data-testid="doctor-room-hero">
          <div className="st-room-hero-left">
            {activeConsultEntry ? (
              <>
                <span className="st-room-hero-chip">
                  <i className="fa-solid fa-door-open" aria-hidden="true"></i>
                  Inside {staffUser.room} Now • {activeConsultEntry.token}
                </span>
                <div>
                  <h2 style={{ fontSize: "1.18rem", color: "#ffffff", margin: 0 }}>
                    {activeConsultEntry.patientName}
                  </h2>
                  <p style={{ fontSize: "0.82rem", color: "#b8cde0", marginTop: 4 }}>
                    {activeConsultEntry.chiefComplaint}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="st-btn st-btn-primary"
                    onClick={() => {
                      setDoctorFocusedQueueId(activeConsultEntry.id);
                      navigate("/doctor/consult");
                    }}
                  >
                    <i className="fa-solid fa-stethoscope" aria-hidden="true"></i>
                    Resume Active Consultation
                  </button>
                  <button
                    type="button"
                    className="st-btn"
                    onClick={() =>
                      navigate("/doctor/patients", {
                        state: { patientMrn: activeConsultEntry.patientMrn },
                      })
                    }
                  >
                    Open Chart
                  </button>
                </div>
              </>
            ) : nextReadyEntry ? (
              <>
                <span className="st-room-hero-chip">
                  <i className="fa-solid fa-bell-concierge" aria-hidden="true"></i>
                  {staffUser.room} Ready • Next: {nextReadyEntry.token} (~
                  {nextReadyEntry.waitMinutes}m)
                </span>
                <div>
                  <h2 style={{ fontSize: "1.18rem", color: "#ffffff", margin: 0 }}>
                    {nextReadyEntry.patientName}
                  </h2>
                  <p style={{ fontSize: "0.82rem", color: "#b8cde0", marginTop: 4 }}>
                    {formatPriorityLabel(nextReadyEntry.priority)} •{" "}
                    {nextReadyEntry.chiefComplaint}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="st-btn st-btn-primary"
                    onClick={() => handleCallPatientIntoRoom(nextReadyEntry)}
                  >
                    <i className="fa-solid fa-door-open" aria-hidden="true"></i>
                    Call Next Up ({nextReadyEntry.token})
                  </button>
                  <button
                    type="button"
                    className="st-btn"
                    onClick={() => {
                      setDoctorFocusedQueueId(nextReadyEntry.id);
                      setQueueFilter("READY");
                    }}
                  >
                    Focus in Preview
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="st-room-hero-chip">
                  <i className="fa-regular fa-circle-check" aria-hidden="true"></i>
                  {staffUser.room} Clear
                </span>
                <div>
                  <h2 style={{ fontSize: "1.12rem", color: "#ffffff", margin: 0 }}>
                    No Cleared Patients Waiting
                  </h2>
                  <p style={{ fontSize: "0.82rem", color: "#b8cde0", marginTop: 4 }}>
                    {upcomingBooked.length} scheduled booking(s) pending Front Desk check-in.
                  </p>
                </div>
              </>
            )}
          </div>

          <DoctorDelayControlBar
            doctorId={staffUser.doctorId}
            compact
            dark
            onStatusChanged={(res) => {
              if (!res) return;
              if (!res.ok) {
                setFeedback({ type: "error", text: res.error });
                return;
              }
              setFeedback({
                type: "success",
                text:
                  res.message ||
                  (res.status === "ON_TIME"
                    ? `Broadcast updated: ${res.room} running On Time.`
                    : `Schedule delay (+${res.delayMinutes}m) synced to Reception, Triage & Patient Portal.`),
              });
            }}
          />
        </section>
      )}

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
            <h2>My Room Queue ({staffUser?.room || "OPD"})</h2>
            <span className="st-kicker">
              {queueFilter === "BOOKED"
                ? `${visibleBooked.length} Booked`
                : `${visibleQueue.length} Shown`}
            </span>
          </div>

          <div className="st-toolbar">
            <div className="st-tab-bar" role="tablist" aria-label="Doctor queue filter">
              {[
                { id: "READY", label: `Ready & Active (${readyCount})` },
                { id: "TRIAGE", label: `In Triage (${inTriageCount})` },
                { id: "BOOKED", label: `Expected Booked (${upcomingBooked.length})` },
                { id: "ALL", label: `All Mine (${doctorQueue.length})` },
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

            <div className="st-field">
              <label htmlFor="doc-queue-search">
                Search Token, Patient Name, or MRN
              </label>
              <input
                id="doc-queue-search"
                type="search"
                className="st-input"
                placeholder="e.g. EMER-003, Aarav, MRN-2026-0418"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="st-queue-scroll" data-testid="doctor-queue-scroll">
            {queueFilter === "BOOKED" ? (
              visibleBooked.length === 0 ? (
                <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
                  No upcoming un-checked-in bookings remain for {staffUser?.name}.
                </p>
              ) : (
                visibleBooked.map((apt) => {
                  const isSelected = selectedBookedApt?.id === apt.id;
                  const shiftedTime =
                    roomDelay?.isDelayed && apt.time
                      ? addMinutesToTimeString(apt.time, roomDelay.delayMinutes)
                      : null;

                  return (
                    <button
                      key={apt.id}
                      type="button"
                      className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                      onClick={() => setSelectedBookedKey(apt.id)}
                    >
                      <div className="st-queue-item-top">
                        <span className="mono-code" style={{ fontWeight: 800 }}>
                          {apt.date} • {apt.time}
                        </span>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <span
                            className={`st-badge ${
                              apt.consultationPaid ? "FOLLOW_UP" : "URGENT"
                            }`}
                          >
                            {apt.consultationPaid ? "Fee Paid" : "Fee Due"}
                          </span>
                          <span className="st-status-pill PENDING">
                            NOT CHECKED IN
                          </span>
                        </div>
                      </div>
                      <div className="st-queue-name">{apt.patientName}</div>
                      <div className="st-queue-complaint">{apt.chiefComplaint}</div>
                      <div className="st-queue-meta">
                        <span>{apt.patientMrn}</span>
                        <span>
                          {shiftedTime
                            ? `Delayed target ~${shiftedTime}`
                            : "Booked OPD slot"}
                        </span>
                      </div>
                    </button>
                  );
                })
              )
            ) : visibleQueue.length === 0 ? (
              <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
                No patients match this filter for {staffUser?.name}.
              </p>
            ) : (
              visibleQueue.map((item) => {
                const isSelected = selectedEntry?.id === item.id;
                const hasAllergy =
                  item.allergies &&
                  item.allergies.toLowerCase() !== "none listed";
                const isPostLabReturn =
                  item.visitType === "POST_LAB_REVIEW" ||
                  item.returnReason === "Post-Lab Report Review";

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => setDoctorFocusedQueueId(item.id)}
                  >
                    <div className="st-queue-item-top">
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {item.token}
                      </span>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {isPostLabReturn && (
                          <span className="st-status-pill REPORT_READY">
                            POST-LAB RETURN
                          </span>
                        )}
                        <span className={`st-badge ${item.priority}`}>
                          {formatPriorityLabel(item.priority)}
                        </span>
                        <span className={`st-status-pill ${item.triageStatus}`}>
                          {item.triageStatus.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>

                    <div className="st-queue-name">{item.patientName}</div>
                    <div className="st-queue-complaint">{item.chiefComplaint}</div>
                    <div className="st-queue-meta">
                      <span>{item.patientMrn}</span>
                      <span>
                        {item.triageStatus === "IN_CONSULTATION"
                          ? "In Room Now"
                          : `Est. ~${item.waitMinutes}m (${item.expectedCallTime})`}
                      </span>
                    </div>
                    {hasAllergy && (
                      <div style={{ marginTop: 6 }}>
                        <span className="st-badge EMERGENCY">
                          Allergy: {item.allergies}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>

        <div style={{ display: "grid", gap: 18 }}>
          <section className="st-card">
            {!selectedEntry && !selectedBookedApt ? (
              <div style={{ padding: 20, textAlign: "center", color: "var(--ink-muted)" }}>
                No patient selected in {staffUser?.room}.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {(() => {
                  const activeSubject = selectedEntry || selectedBookedApt;
                  const isBookedPreview = !selectedEntry && Boolean(selectedBookedApt);

                  return (
                    <>
                      <div className="st-card-head" style={{ marginBottom: 0 }}>
                        <div>
                          <h2>
                            {activeSubject.patientName}{" "}
                            <span className="mono-code" style={{ fontSize: "0.85rem" }}>
                              ({activeSubject.token || activeSubject.time})
                            </span>
                          </h2>
                          <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                            {activeSubject.patientMrn} • {activeSubject.ageGender} •{" "}
                            Blood {activeSubject.bloodGroup} • {activeSubject.room}
                          </p>
                        </div>
                        {isBookedPreview ? (
                          <span className="st-badge PENDING">BOOKED ARRIVAL</span>
                        ) : (
                          <span
                            className={`st-status-pill ${selectedEntry.triageStatus}`}
                          >
                            {selectedEntry.triageStatus.replace(/_/g, " ")}
                          </span>
                        )}
                      </div>

                      <div className="st-patient-banner" style={{ marginBottom: 0 }}>
                        <div>
                          <strong>Presenting Complaint:</strong>{" "}
                          {activeSubject.chiefComplaint}
                        </div>
                      </div>

                      {activeSubject.allergies &&
                        activeSubject.allergies.toLowerCase() !== "none listed" && (
                          <div
                            className="st-clinical-flag-box"
                            data-testid="doctor-allergy-banner"
                          >
                            <i
                              className="fa-solid fa-triangle-exclamation"
                              aria-hidden="true"
                            ></i>
                            <span>
                              <strong>Verified Allergy Alert:</strong>{" "}
                              {activeSubject.allergies}
                            </span>
                          </div>
                        )}

                      {isBookedPreview ? (
                        <div className="st-locked-banner">
                          <i
                            className="fa-regular fa-calendar-check"
                            aria-hidden="true"
                          ></i>
                          <div>
                            <strong>Scheduled Arrival Pending Check-In</strong>
                            <div>
                              Booked for {selectedBookedApt.date} at{" "}
                              {selectedBookedApt.time} — awaiting Front Desk arrival
                              and Nurse vitals before entering consultation.
                            </div>
                          </div>
                        </div>
                      ) : selectedEntry.triageStatus === "AWAITING_TRIAGE" ? (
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
                              Arrival vitals and clinical priority are pending from
                              the Triage Desk before consultation begins.
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          <DoctorVitalsCard vitals={selectedEntry.latestVitals} />

                          <div
                            className="st-consult-status-bar"
                            style={{ marginBottom: 0 }}
                          >
                            {selectedEntry.triageStatus === "IN_CONSULTATION" ? (
                              <div>
                                <strong>Active In {selectedEntry.room}</strong>
                                <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                                  In Consultation Now • Nurse queue routing locked.
                                </p>
                              </div>
                            ) : (
                              <div>
                                <strong>Ready for Consultation</strong>
                                <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                                  Call patient in or jump directly to the
                                  Consultation Desk.
                                </p>
                              </div>
                            )}

                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: 8,
                              }}
                            >
                              {selectedEntry.triageStatus !==
                                "IN_CONSULTATION" && (
                                <button
                                  type="button"
                                  className="st-btn"
                                  onClick={() =>
                                    handleCallPatientIntoRoom(selectedEntry)
                                  }
                                >
                                  <i
                                    className="fa-solid fa-door-open"
                                    aria-hidden="true"
                                  ></i>
                                  Call Patient Into Room
                                </button>
                              )}
                              <button
                                type="button"
                                className="st-btn st-btn-primary"
                                onClick={() => {
                                  setDoctorFocusedQueueId(selectedEntry.id);
                                  navigate("/doctor/consult");
                                }}
                              >
                                <i
                                  className="fa-solid fa-stethoscope"
                                  aria-hidden="true"
                                ></i>
                                Open Consultation Form
                              </button>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Pre-Consultation Clinical Context Snapshot */}
                      <div
                        className="st-preconsult-grid"
                        data-testid="doctor-preconsult-snapshot"
                      >
                        <div className="st-preconsult-box">
                          <strong>Active Medications ({activeMeds.length})</strong>
                          {activeMeds.length === 0 ? (
                            <span
                              style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}
                            >
                              None on file
                            </span>
                          ) : (
                            activeMeds.slice(0, 3).map((m, idx) => (
                              <span
                                key={`${m.rxId}-${m.name}-${idx}`}
                                style={{
                                  fontSize: "0.76rem",
                                  color: "var(--ink-secondary)",
                                }}
                              >
                                • {m.name}
                              </span>
                            ))
                          )}
                        </div>

                        <div className="st-preconsult-box">
                          <strong>Patient Labs ({patientLabs.length})</strong>
                          {patientLabs.length === 0 ? (
                            <span
                              style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}
                            >
                              No recent lab orders
                            </span>
                          ) : (
                            patientLabs.map((lab) => {
                              const highFinding = lab.findings?.find(
                                (f) => f.flag === "High",
                              );
                              return (
                                <span
                                  key={lab.id}
                                  style={{
                                    fontSize: "0.75rem",
                                    color: highFinding
                                      ? "var(--status-emergency)"
                                      : "var(--ink-secondary)",
                                    fontWeight: highFinding ? 700 : 500,
                                  }}
                                >
                                  • {lab.testName}
                                  {highFinding
                                    ? ` (${highFinding.value} High)`
                                    : ` (${lab.status.replace(/_/g, " ")})`}
                                </span>
                              );
                            })
                          )}
                        </div>

                        <div className="st-preconsult-box">
                          <strong>Last Visit Diagnosis</strong>
                          {lastCompletedApt ? (
                            <>
                              <span
                                style={{
                                  fontSize: "0.76rem",
                                  color: "var(--ink-secondary)",
                                }}
                              >
                                {lastCompletedApt.diagnosis}
                              </span>
                              <span
                                className="mono-code"
                                style={{
                                  fontSize: "0.72rem",
                                  color: "var(--ink-muted)",
                                }}
                              >
                                {lastCompletedApt.date}
                              </span>
                            </>
                          ) : (
                            <span
                              style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}
                            >
                              First OPD visit on record
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <button
                          type="button"
                          className="st-btn"
                          onClick={() =>
                            navigate("/doctor/patients", {
                              state: { patientMrn: activeSubject.patientMrn },
                            })
                          }
                        >
                          <i
                            className="fa-solid fa-folder-open"
                            aria-hidden="true"
                          ></i>
                          Inspect Full Patient Chart
                        </button>
                        <button
                          type="button"
                          className="st-btn"
                          onClick={() => navigate("/doctor/prescriptions")}
                        >
                          <i
                            className="fa-solid fa-prescription-bottle-medical"
                            aria-hidden="true"
                          ></i>
                          View Issued Prescriptions
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </section>

          <section className="st-card" data-testid="doctor-room-alerts">
            <div className="st-card-head">
              <div>
                <h2>Actionable Room &amp; Clinical Alerts</h2>
                <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  Post-lab returns, abnormal vitals in queue, and flagged diagnostics — click to jump to chart.
                </p>
              </div>
              <Link to="/doctor/orders" className="st-btn">
                All Lab Orders →
              </Link>
            </div>

            {roomAlerts.length === 0 ? (
              <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                No urgent vitals, post-lab returns, or flagged lab alerts across your roster.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {roomAlerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    className="st-alert-action-btn"
                    onClick={() => handleAlertClick(alert)}
                  >
                    <div>
                      <strong style={{ fontSize: "0.85rem" }}>
                        {alert.title}
                      </strong>
                      <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                        {alert.subtitle}
                      </div>
                    </div>
                    <span className={`st-status-pill ${alert.tone}`}>
                      {alert.statusLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default DoctorOverviewQueuePage;
