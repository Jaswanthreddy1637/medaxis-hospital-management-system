import { Link } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  ACTIVE_APPOINTMENT_STATUSES,
  addMinutesToTimeString,
  formatPriorityLabel,
} from "../../shared/hospitalSessionHelpers.js";

function PatientDashboard() {
  const {
    patient,
    appointments,
    liveQueue,
    vitalsHistory,
    labOrders,
    prescriptions,
    invoices,
    specialists,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const upcomingAppointments = appointments
    .filter((a) => ACTIVE_APPOINTMENT_STATUSES.includes(a.status))
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextAppointment =
    upcomingAppointments.find((a) => ["BOOKED", "CONFIRMED"].includes(a.status)) ||
    upcomingAppointments[0] ||
    null;
  const nextDoc = nextAppointment
    ? specialists.find((d) => d.id === nextAppointment.doctorId)
    : null;
  const nextAptDelay = nextAppointment?.doctorId
    ? getDoctorScheduleStatus(nextAppointment.doctorId)
    : null;
  const nextAptShiftedTime =
    nextAptDelay?.isDelayed && nextAppointment?.time
      ? addMinutesToTimeString(nextAppointment.time, nextAptDelay.delayMinutes)
      : null;

  const latestCompletedVisit =
    appointments
      .filter((a) => a.status === "COMPLETED")
      .sort((a, b) => b.date.localeCompare(a.date))[0] || null;

  const latestVitals =
    [...vitalsHistory].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  const unpaidInvoices = invoices.filter((inv) => inv.status === "UNPAID");
  const unpaidTotal = unpaidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
  const readyLabsCount = labOrders.filter(
    (l) => l.status === "REPORT_READY",
  ).length;
  const activePrescriptions = prescriptions.filter(
    (rx) => rx.status === "ACTIVE",
  );
  const activeRefillsCount = prescriptions.filter(
    (rx) => rx.maxRefills - rx.refillsUsed > 0,
  ).length;
  const activeMeds = activePrescriptions.flatMap((rx) =>
    rx.items.map((item) => ({ ...item, rxId: rx.id })),
  );

  return (
    <div>
      <div className="pt-page-head">
        <div>
          <h1>Welcome back, {patient.fullName}</h1>
          <p>
            Blood Group: <strong>{patient.bloodGroup}</strong> • Allergies:{" "}
            <strong>{patient.allergies || "None listed"}</strong>
          </p>
        </div>

        <Link to="/patient/appointments" className="pt-btn pt-btn-primary">
          <i className="fa-regular fa-calendar-plus"></i>
          Book New Appointment
        </Link>
      </div>

      {unpaidInvoices.length > 0 && (
        <div className="pt-alert is-warning">
          <span>
            <i className="fa-solid fa-circle-exclamation"></i> You have{" "}
            {unpaidInvoices.length} unpaid bill(s) totaling{" "}
            <strong className="mono-code">₹{unpaidTotal}</strong> — please
            settle consultation &amp; lab fees at Front Desk Reception or
            medicines at Pharmacy POS.
          </span>
          <Link to="/patient/billing" className="pt-btn pt-btn-primary">
            View Invoices
          </Link>
        </div>
      )}

      {/* ── Quick Overview Summary Metrics ── */}
      <div className="pt-grid-4" style={{ marginBottom: 18 }}>
        <article className="pt-kpi-card">
          <span className="pt-kicker">Upcoming Visits</span>
          <strong className="pt-kpi-value mono-code">
            {upcomingAppointments.length}
          </strong>
          <span className="pt-kpi-sub">
            {nextAppointment
              ? `Next on ${nextAppointment.date}`
              : "No visits scheduled"}
          </span>
        </article>

        <article className="pt-kpi-card">
          <span className="pt-kicker">Waiting-Room Est.</span>
          <strong className="pt-kpi-value mono-code">
            {liveQueue ? `~${liveQueue.estimatedWaitMinutes}m` : "—"}
          </strong>
          <span className="pt-kpi-sub">
            {liveQueue
              ? `${liveQueue.patientsAhead} ahead • ${liveQueue.room}`
              : "Check in at Reception"}
          </span>
        </article>

        <article className="pt-kpi-card">
          <span className="pt-kicker">Counter Balance</span>
          <strong className="pt-kpi-value mono-code">₹{unpaidTotal}</strong>
          <span className="pt-kpi-sub">
            {unpaidInvoices.length > 0
              ? `${unpaidInvoices.length} unpaid invoice(s)`
              : "All invoices settled"}
          </span>
        </article>

        <article className="pt-kpi-card">
          <span className="pt-kicker">Reports &amp; Refills</span>
          <strong className="pt-kpi-value mono-code">
            {readyLabsCount} / {activeRefillsCount}
          </strong>
          <span className="pt-kpi-sub">
            Lab report(s) ready • Refill(s) active
          </span>
        </article>
      </div>

      {/* ── Live Waiting-Room Queue & Next Visit ── */}
      <div className="pt-queue-hero">
        {liveQueue ? (
          <section className="pt-card-dark">
            <div className="pt-card-head">
              <h2>
                <i className="fa-solid fa-tv"></i> Live Waiting-Room Token
              </h2>
              <span className={`pt-badge ${liveQueue.priority}`}>
                {formatPriorityLabel(liveQueue.priority)}
              </span>
            </div>

            <div className="pt-token-display">
              <div>
                <span style={{ fontSize: "0.75rem", color: "#b8cde0" }}>
                  Your Active Token
                </span>
                <div className="pt-token-number">{liveQueue.token}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.92rem", fontWeight: 700 }}>
                  {liveQueue.doctorName}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#7dd3fc" }}>
                  {liveQueue.departmentName} • {liveQueue.room}
                </div>
              </div>
            </div>

            <div className="pt-queue-stats">
              <div className="pt-queue-stat">
                <span>Current Stage</span>
                <strong>{liveQueue.stage}</strong>
              </div>
              <div className="pt-queue-stat">
                <span>Patients Ahead</span>
                <strong>{liveQueue.patientsAhead} ahead</strong>
              </div>
              <div className="pt-queue-stat">
                <span>Est. Wait</span>
                <strong>
                  ~{liveQueue.estimatedWaitMinutes} mins
                  {liveQueue.expectedCallTime
                    ? ` (Call ~${liveQueue.expectedCallTime})`
                    : ""}
                </strong>
              </div>
            </div>

            {(liveQueue.doctorDelayMinutes > 0 ||
              liveQueue.doctorStatus === "PAUSED") && (
              <div className="pt-delay-banner-dark" role="status">
                <i className="fa-regular fa-clock" aria-hidden="true"></i>
                <span>
                  Schedule Update: {liveQueue.doctorName} is running{" "}
                  <strong>+{liveQueue.doctorDelayMinutes} mins</strong> behind
                  {liveQueue.doctorDelayReason
                    ? ` (${liveQueue.doctorDelayReason})`
                    : ""}
                  . Live wait above already reflects this delay.
                </span>
              </div>
            )}
          </section>
        ) : (
          <section className="pt-card">
            <div className="pt-card-head">
              <h2>No Active Waiting-Room Token</h2>
            </div>
            <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem" }}>
              Once you check in at Reception for an appointment or walk-in, your
              live token position updates here in real time.
            </p>
          </section>
        )}

        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Next Visit</h2>
            {nextAppointment && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className={`pt-badge ${nextAppointment.status}`}>
                  {nextAppointment.status.replace("_", " ")}
                </span>
                <span
                  className={`pt-badge ${
                    nextAppointment.consultationPaid ? "PAID" : "UNPAID"
                  }`}
                >
                  {nextAppointment.consultationPaid ? "Paid" : "Fee Due"}
                </span>
              </div>
            )}
          </div>

          {nextAppointment ? (
            <div>
              <div className="pt-past-row-doc" style={{ marginBottom: 10 }}>
                {nextDoc?.imageUrl && (
                  <img
                    src={nextDoc.imageUrl}
                    alt={nextAppointment.doctorName}
                    className="pt-doctor-avatar-sm"
                  />
                )}
                <div>
                  <strong style={{ fontSize: "1.02rem" }}>
                    {nextAppointment.doctorName}
                  </strong>
                  <span>
                    {nextAppointment.departmentName} • {nextAppointment.room}
                  </span>
                </div>
              </div>
              <p
                className="mono-code"
                style={{
                  marginTop: 8,
                  fontSize: "0.86rem",
                  fontWeight: 700,
                }}
              >
                {nextAppointment.date} • {nextAppointment.time}
              </p>
              {nextAptDelay?.isDelayed &&
                ["BOOKED", "CONFIRMED"].includes(nextAppointment.status) && (
                  <div className="pt-delay-banner-inline" role="note">
                    <i className="fa-regular fa-clock" aria-hidden="true"></i>
                    <span>
                      Doctor running <strong>+{nextAptDelay.delayMinutes}m</strong>{" "}
                      late
                      {nextAptShiftedTime
                        ? ` • Adjusted target ~${nextAptShiftedTime}`
                        : ""}
                      . Check options in Manage Appointments.
                    </span>
                  </div>
                )}
              <p
                style={{
                  marginTop: 6,
                  fontSize: "0.83rem",
                  color: "var(--ink-muted)",
                }}
              >
                Reason: {nextAppointment.chiefComplaint}
              </p>
              <div style={{ marginTop: 14 }}>
                <Link to="/patient/appointments" className="pt-btn">
                  Manage Appointments
                </Link>
              </div>
            </div>
          ) : (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem" }}>
              No upcoming visits scheduled.
            </p>
          )}
        </section>
      </div>

      {/* ── Vitals & Quick Summary Cards ── */}
      <div className="pt-grid-2" style={{ marginBottom: 18 }}>
        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Latest Triage Vitals</h2>
            <Link to="/patient/records" className="pt-btn">
              Full History
            </Link>
          </div>

          {latestVitals ? (
            <>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "var(--ink-muted)",
                  marginBottom: 12,
                }}
              >
                Logged by {latestVitals.nurseName} on {latestVitals.date}
              </p>
              <div className="pt-vitals-grid">
                <div className="pt-vital-box">
                  <span>Blood Pressure</span>
                  <strong>{latestVitals.bp}</strong>
                </div>
                <div className="pt-vital-box">
                  <span>Heart Rate</span>
                  <strong>{latestVitals.heartRate}</strong>
                </div>
                <div className="pt-vital-box">
                  <span>SpO2</span>
                  <strong>{latestVitals.spo2}</strong>
                </div>
                <div className="pt-vital-box">
                  <span>Temperature</span>
                  <strong>{latestVitals.tempC}</strong>
                </div>
                <div className="pt-vital-box">
                  <span>Weight</span>
                  <strong>{latestVitals.weightKg}</strong>
                </div>
                <div className="pt-vital-box">
                  <span>Pain Score</span>
                  <strong>{latestVitals.painScore}</strong>
                </div>
              </div>
            </>
          ) : (
            <p>No vitals logged yet.</p>
          )}
        </section>

        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Reports, Refills &amp; Copies</h2>
          </div>

          <div className="pt-list-stack">
            <div className="pt-item-row">
              <div>
                <strong>{readyLabsCount} Lab Report(s) Ready</strong>
                <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  Verified results ready to view or print
                </p>
              </div>
              <Link to="/patient/records" className="pt-btn">
                View &amp; Print
              </Link>
            </div>

            <div className="pt-item-row">
              <div>
                <strong>{activeRefillsCount} Active Refill Prescription(s)</strong>
                <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  Authorized maintenance refills available
                </p>
              </div>
              <Link to="/patient/prescriptions" className="pt-btn">
                Prescriptions
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* ── Active Medications Schedule & Recent Visit Advice ── */}
      <div className="pt-grid-2">
        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Active Medications Schedule</h2>
            <Link to="/patient/prescriptions" className="pt-inline-link">
              Manage Refills →
            </Link>
          </div>

          {activeMeds.length > 0 ? (
            <div className="pt-past-med-list">
              {activeMeds.map((med) => (
                <div className="pt-past-med-item" key={`${med.rxId}-${med.name}`}>
                  <div>
                    <strong>{med.name}</strong>
                    <span>
                      {med.dosage} • {med.frequency}
                    </span>
                  </div>
                  <span className="pt-badge STANDARD">{med.duration}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="pt-past-muted">
              No active recurring medications on file.
            </p>
          )}
        </section>

        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Recent Visit &amp; Doctor Advice</h2>
            {latestCompletedVisit && (
              <Link
                to={`/patient/appointments/${latestCompletedVisit.id}`}
                className="pt-inline-link"
              >
                Open Visit Summary →
              </Link>
            )}
          </div>

          {latestCompletedVisit ? (
            <div style={{ display: "grid", gap: 10 }}>
              <p style={{ fontSize: "0.84rem", color: "var(--ink-secondary)" }}>
                <strong>{latestCompletedVisit.doctorName}</strong> (
                {latestCompletedVisit.date}) — {latestCompletedVisit.diagnosis}
              </p>
              {latestCompletedVisit.recommendations?.length ? (
                <ul className="pt-past-rec-list">
                  {latestCompletedVisit.recommendations.slice(0, 2).map((rec) => (
                    <li key={rec}>
                      <i className="fa-solid fa-circle-check"></i>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pt-past-muted">
                  {latestCompletedVisit.clinicalNotes}
                </p>
              )}
            </div>
          ) : (
            <p className="pt-past-muted">No completed consultations yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default PatientDashboard;
