import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  TRIAGE_WALKIN_SLOTS,
  addMinutesToTimeString,
  formatPriorityLabel,
} from "../../shared/hospitalSessionHelpers.js";

function ReceptionCheckInPage() {
  const {
    patientAccounts,
    hospitalQueue,
    specialists,
    checkInScheduledAppointment,
    rescheduleAppointmentForPatient,
    cancelAppointmentForPatient,
    markAppointmentNoShow,
    reassignQueueDoctor,
    getDoctorSlots,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const CLINICAL_DOCS = specialists.filter(
    (d) => d.departmentId !== "diagnostics",
  );

  const [filterTab, setFilterTab] = useState("PENDING");
  const [searchTerm, setSearchTerm] = useState("");
  const [rescheduleKey, setRescheduleKey] = useState(null);
  const [transferQueueId, setTransferQueueId] = useState(null);
  const [transferDocByQueue, setTransferDocByQueue] = useState({});
  const [paymentChoiceByApt, setPaymentChoiceByApt] = useState({});
  const [printTokenDoc, setPrintTokenDoc] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const allAppointments = patientAccounts.flatMap((acc) =>
    acc.appointments.map((apt) => ({
      ...apt,
      patientName: acc.patient.fullName,
      patientMrn: acc.patient.mrn,
      patientPhone: acc.patient.phone,
    })),
  );

  const pendingArrivals = allAppointments.filter((a) =>
    ["BOOKED", "CONFIRMED"].includes(a.status),
  );
  const checkedInActive = allAppointments.filter((a) =>
    ["CHECKED_IN", "IN_CONSULTATION"].includes(a.status),
  );

  const unpaidConsultOrLabCount = patientAccounts.reduce(
    (sum, acc) =>
      sum +
      acc.invoices.filter(
        (inv) => inv.status === "UNPAID" && inv.category !== "PHARMACY",
      ).length,
    0,
  );

  const paidCounterCount = patientAccounts.reduce(
    (sum, acc) =>
      sum +
      acc.invoices.filter(
        (inv) => inv.status === "PAID" && inv.category !== "PHARMACY",
      ).length,
    0,
  );

  const query = searchTerm.trim().toLowerCase();
  const baseList =
    filterTab === "PENDING"
      ? pendingArrivals
      : filterTab === "ACTIVE"
        ? checkedInActive
        : allAppointments;

  const visibleList = baseList
    .filter(
      (apt) =>
        !query ||
        apt.patientName.toLowerCase().includes(query) ||
        apt.patientMrn.toLowerCase().includes(query) ||
        (apt.doctorName || "").toLowerCase().includes(query) ||
        (apt.token || "").toLowerCase().includes(query),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  function handleCheckIn(apt, collectPayment) {
    const method = paymentChoiceByApt[apt.id] || "UPI";
    const res = checkInScheduledAppointment({
      patientMrn: apt.patientMrn,
      appointmentId: apt.id,
      collectPaymentFirst: collectPayment,
      paymentMethod: method,
    });

    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }

    setFeedback({
      type: "success",
      text: `Checked in ${res.patientName} — Issued OPD Token ${res.token}${
        res.settledAmount ? ` & collected ₹${res.settledAmount} (${method})` : ""
      }. Routed to Triage Nurse Desk.`,
      tokenSlip: {
        type: "token",
        title: `OPD Queue Token (${res.token})`,
        patient:
          patientAccounts.find((a) => a.patient.mrn === apt.patientMrn)?.patient ||
          null,
        payload: {
          token: res.token,
          departmentName: apt.departmentName,
          doctorName: apt.doctorName,
          room: apt.room,
          stage: "Waiting at Nurse Triage Desk",
          priority: "PENDING",
          checkedInAt: apt.time,
        },
      },
    });
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="st-kpi-grid">
        <article className="st-kpi-card">
          <span className="st-kicker">Pending Arrivals</span>
          <strong className="st-kpi-value mono-code">
            {pendingArrivals.length}
          </strong>
          <span className="st-kpi-sub">Scheduled bookings awaiting check-in</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Live OPD Queue</span>
          <strong className="st-kpi-value mono-code">
            {hospitalQueue.length}
          </strong>
          <span className="st-kpi-sub">Visitors in Triage / Consulting</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Counter Bills Due</span>
          <strong className="st-kpi-value mono-code">
            {unpaidConsultOrLabCount}
          </strong>
          <span className="st-kpi-sub">Unpaid consult &amp; lab fees</span>
        </article>

        <article className="st-kpi-card">
          <span className="st-kicker">Counter Settled</span>
          <strong className="st-kpi-value mono-code">{paidCounterCount}</strong>
          <span className="st-kpi-sub">Paid front-desk receipts</span>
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
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {feedback.tokenSlip && (
              <button
                type="button"
                className="st-btn st-btn-primary"
                onClick={() => setPrintTokenDoc(feedback.tokenSlip)}
              >
                <i className="fa-solid fa-print" aria-hidden="true"></i>
                Print Checked-In Slip
              </button>
            )}
            <button
              type="button"
              className="st-btn"
              onClick={() => setFeedback(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="st-triage-split">
        <section className="st-card">
          <div className="st-card-head">
            <div>
              <h2>Scheduled Appointments &amp; Check-In</h2>
              <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Verify arrival, settle consultation dues if pending, and issue
                OPD queue token.
              </p>
            </div>
            <span className="st-kicker">{visibleList.length} Shown</span>
          </div>

          <div className="st-toolbar">
            <div className="st-tab-bar" role="tablist" aria-label="Check-in filter">
              {[
                { id: "PENDING", label: `Pending (${pendingArrivals.length})` },
                { id: "ACTIVE", label: `Checked In (${checkedInActive.length})` },
                { id: "ALL", label: `All (${allAppointments.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filterTab === tab.id}
                  className={`st-tab-btn ${
                    filterTab === tab.id ? "is-active" : ""
                  }`}
                  onClick={() => setFilterTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="st-field" style={{ width: "100%" }}>
              <label htmlFor="rec-checkin-search">
                Search Patient, MRN, Doctor, or Token
              </label>
              <input
                id="rec-checkin-search"
                type="search"
                className="st-input"
                placeholder="e.g. Aarav, MRN-2026-0418, Dr. Rao"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="st-log-list st-log-scroll" data-testid="rec-checkin-list">
            {visibleList.length === 0 ? (
              <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
                No appointments match this filter.
              </p>
            ) : (
              visibleList.map((apt) => {
                const isPendingCheckIn = ["BOOKED", "CONFIRMED"].includes(
                  apt.status,
                );
                const docSlots = apt.doctorId
                  ? getDoctorSlots(apt.doctorId)
                  : TRIAGE_WALKIN_SLOTS.map((time) => ({ time, available: true }));
                const docDelay = apt.doctorId
                  ? getDoctorScheduleStatus(apt.doctorId)
                  : null;
                const shiftedWindow =
                  docDelay?.isDelayed && apt.time
                    ? addMinutesToTimeString(apt.time, docDelay.delayMinutes)
                    : null;

                return (
                  <article
                    key={apt.id}
                    style={{
                      padding: 15,
                      borderRadius: 12,
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-canvas)",
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    <div className="st-queue-item-top">
                      <div>
                        <strong>{apt.patientName}</strong>
                        <span
                          className="mono-code"
                          style={{
                            marginLeft: 8,
                            fontSize: "0.78rem",
                            color: "var(--ink-muted)",
                          }}
                        >
                          {apt.patientMrn}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {apt.token && (
                          <span className="st-badge STANDARD">{apt.token}</span>
                        )}
                        <span
                          className={`st-badge ${
                            apt.consultationPaid ? "FOLLOW_UP" : "URGENT"
                          }`}
                        >
                          {apt.consultationPaid
                            ? `Paid (₹${apt.fee})`
                            : `Fee Due (₹${apt.fee})`}
                        </span>
                        <span className="st-badge PENDING">
                          {apt.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>

                    <p style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                      <strong>{apt.doctorName}</strong> • {apt.departmentName} •{" "}
                      {apt.room} • <span className="mono-code">{apt.date}</span> at{" "}
                      <strong>{apt.time}</strong>
                    </p>
                    {docDelay?.isDelayed && (
                      <div className="st-delay-notice-inline">
                        <i className="fa-regular fa-clock" aria-hidden="true"></i>
                        <span>
                          Running <strong>+{docDelay.delayMinutes}m</strong> late
                          {shiftedWindow ? ` • Target ~${shiftedWindow}` : ""}
                          {docDelay.reason ? ` (${docDelay.reason})` : ""}
                        </span>
                      </div>
                    )}
                    <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                      {apt.chiefComplaint}
                    </p>

                    {isPendingCheckIn && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 8,
                          alignItems: "center",
                        }}
                      >
                        {!apt.consultationPaid && (
                          <>
                            <select
                              aria-label={`Payment method for ${apt.patientName}`}
                              className="st-input"
                              style={{ width: 105, padding: "7px 10px" }}
                              value={paymentChoiceByApt[apt.id] || "UPI"}
                              onChange={(e) =>
                                setPaymentChoiceByApt((prev) => ({
                                  ...prev,
                                  [apt.id]: e.target.value,
                                }))
                              }
                            >
                              <option value="UPI">UPI</option>
                              <option value="Cash">Cash</option>
                              <option value="Card">Card</option>
                            </select>
                            <button
                              type="button"
                              className="st-btn st-btn-primary"
                              onClick={() => handleCheckIn(apt, true)}
                            >
                              <i className="fa-solid fa-ticket" aria-hidden="true"></i>
                              Collect ₹{apt.fee} &amp; Issue Token
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          className={`st-btn ${
                            apt.consultationPaid ? "st-btn-primary" : ""
                          }`}
                          onClick={() => handleCheckIn(apt, false)}
                        >
                          <i className="fa-solid fa-check" aria-hidden="true"></i>
                          {apt.consultationPaid
                            ? "Check In & Issue Token"
                            : "Check In (Fee Later)"}
                        </button>

                        <button
                          type="button"
                          className="st-btn"
                          onClick={() =>
                            setRescheduleKey(
                              rescheduleKey === apt.id ? null : apt.id,
                            )
                          }
                        >
                          Reschedule
                        </button>

                        <button
                          type="button"
                          className="st-btn"
                          onClick={() => {
                            const res = markAppointmentNoShow({
                              patientMrn: apt.patientMrn,
                              appointmentId: apt.id,
                            });
                            setFeedback({
                              type: res.ok ? "success" : "error",
                              text: res.ok
                                ? `Marked No-Show for ${res.patientName} (${res.date} ${res.time}). Slot released.`
                                : res.error,
                            });
                          }}
                        >
                          Mark No-Show
                        </button>

                        <button
                          type="button"
                          className="st-btn st-btn-danger"
                          onClick={() => {
                            cancelAppointmentForPatient({
                              patientMrn: apt.patientMrn,
                              appointmentId: apt.id,
                            });
                            setFeedback({
                              type: "success",
                              text: `Cancelled appointment for ${apt.patientName} (${apt.date} ${apt.time}).`,
                            });
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {rescheduleKey === apt.id && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {docSlots
                          .filter((s) => s.available && s.time !== apt.time)
                          .map((slot) => (
                            <button
                              key={slot.time}
                              type="button"
                              className="st-preset-btn"
                              onClick={() => {
                                const res = rescheduleAppointmentForPatient({
                                  patientMrn: apt.patientMrn,
                                  appointmentId: apt.id,
                                  newTime: slot.time,
                                });
                                setRescheduleKey(null);
                                setFeedback({
                                  type: res.ok ? "success" : "error",
                                  text: res.ok
                                    ? `Rescheduled ${apt.patientName} (${apt.doctorName}) to ${slot.time}.`
                                    : res.error,
                                });
                              }}
                            >
                              {slot.time}
                            </button>
                          ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section className="st-card">
          <div className="st-card-head">
            <div>
              <h2>Live Lobby Token Board</h2>
              <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Active OPD queue synced with Triage Nurse &amp; Doctor rooms.
              </p>
            </div>
            <span className="st-badge STANDARD">{hospitalQueue.length} Active</span>
          </div>

          <div className="st-queue-scroll" style={{ maxHeight: 540 }}>
            {hospitalQueue.map((item) => {
              const alternatives = CLINICAL_DOCS.filter(
                (d) => d.id !== item.doctorId,
              );
              const pickedTarget =
                transferDocByQueue[item.id] || alternatives[0]?.id || "";
              const isInConsult = item.triageStatus === "IN_CONSULTATION";

              return (
                <div
                  key={item.id}
                  style={{
                    padding: "11px 13px",
                    borderRadius: 10,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-canvas)",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <div className="st-queue-item-top">
                    <div>
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {item.token}
                      </span>
                      <strong style={{ marginLeft: 8 }}>{item.patientName}</strong>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {item.doctorDelayMinutes > 0 && (
                        <span className="st-badge URGENT">
                          +{item.doctorDelayMinutes}m Room Delay
                        </span>
                      )}
                      <span className={`st-badge ${item.priority}`}>
                        {formatPriorityLabel(item.priority)}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    {item.doctorName} • {item.room} •{" "}
                    <strong>{item.stage}</strong>
                  </div>
                  <div
                    className="st-queue-item-top"
                    style={{ fontSize: "0.76rem", color: "var(--ink-secondary)" }}
                  >
                    <span>
                      Est. Wait: <strong>~{item.waitMinutes}m</strong> • Call{" "}
                      <span className="mono-code">~{item.expectedCallTime}</span>
                    </span>
                    <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="st-preset-btn"
                        onClick={() =>
                          setPrintTokenDoc({
                            type: "token",
                            title: `OPD Queue Token (${item.token})`,
                            patient:
                              patientAccounts.find(
                                (a) => a.patient.mrn === item.patientMrn,
                              )?.patient || null,
                            payload: item,
                          })
                        }
                      >
                        <i className="fa-solid fa-print" aria-hidden="true"></i>{" "}
                        Print Token Slip
                      </button>
                      {!isInConsult && alternatives.length > 0 && (
                        <button
                          type="button"
                          className="st-preset-btn"
                          onClick={() =>
                            setTransferQueueId(
                              transferQueueId === item.id ? null : item.id,
                            )
                          }
                        >
                          Transfer Doctor
                        </button>
                      )}
                    </span>
                  </div>

                  {transferQueueId === item.id && !isInConsult && (
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        flexWrap: "wrap",
                        alignItems: "center",
                        marginTop: 2,
                      }}
                    >
                      <select
                        aria-label={`Transfer doctor for ${item.token}`}
                        className="st-input"
                        style={{ flex: "1 1 170px", padding: "6px 8px", fontSize: "0.78rem" }}
                        value={pickedTarget}
                        onChange={(e) =>
                          setTransferDocByQueue((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                      >
                        {alternatives.map((doc) => {
                          const docDel = getDoctorScheduleStatus(doc.id);
                          return (
                            <option key={doc.id} value={doc.id}>
                              {doc.name} ({doc.departmentName} • {doc.room}
                              {docDel.isDelayed ? ` • +${docDel.delayMinutes}m` : " • On Time"}
                              )
                            </option>
                          );
                        })}
                      </select>
                      <button
                        type="button"
                        className="st-btn st-btn-primary"
                        style={{ padding: "6px 10px", fontSize: "0.76rem" }}
                        onClick={() => {
                          const res = reassignQueueDoctor({
                            queueId: item.id,
                            nextDoctorId: pickedTarget,
                            reason: "Reception room balancing",
                          });
                          setTransferQueueId(null);
                          setFeedback({
                            type: res.ok ? "success" : "error",
                            text: res.ok
                              ? `Transferred ${res.patientName} (${res.token}) to ${res.nextDoctorName} (${res.room}).`
                              : res.error,
                          });
                        }}
                      >
                        Confirm Transfer
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <PrintDocumentModal
        documentData={printTokenDoc}
        onClose={() => setPrintTokenDoc(null)}
      />
    </div>
  );
}

export default ReceptionCheckInPage;
