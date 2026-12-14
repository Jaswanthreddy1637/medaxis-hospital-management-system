import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  OVERFLOW_SLOT_PRESETS,
  addMinutesToTimeString,
} from "../../shared/hospitalSessionHelpers.js";
import DoctorDelayControlBar from "../../staff/components/DoctorDelayControlBar.jsx";

function DoctorCompletedVisitsPage() {
  const navigate = useNavigate();
  const {
    staffUser,
    specialists,
    patientAccounts,
    doctorConsultations,
    getDoctorSlots,
    getDoctorScheduleStatus,
    toggleDoctorSlot,
    holdAllOpenSlots,
    releaseHeldSlots,
    addOverflowSlot,
  } = useHospitalSession();

  const [searchTerm, setSearchTerm] = useState("");
  const [historyFilter, setHistoryFilter] = useState("ALL");
  const [customOverflowTime, setCustomOverflowTime] = useState("12:30 PM");
  const [scheduleFeedback, setScheduleFeedback] = useState(null);

  const doctorMeta = specialists.find((d) => d.id === staffUser?.doctorId);
  const liveSlots = doctorMeta ? getDoctorSlots(doctorMeta.id) : [];
  const roomDelay = doctorMeta ? getDoctorScheduleStatus(doctorMeta.id) : null;

  const upcomingBooked = patientAccounts
    .flatMap((acc) =>
      acc.appointments
        .filter(
          (apt) =>
            apt.doctorId === staffUser?.doctorId &&
            ["BOOKED", "CONFIRMED", "CHECKED_IN", "IN_CONSULTATION"].includes(
              apt.status,
            ),
        )
        .map((apt) => ({
          ...apt,
          patientName: acc.patient.fullName,
          patientMrn: acc.patient.mrn,
        })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const pendingScheduled = upcomingBooked.filter((a) =>
    ["BOOKED", "CONFIRMED"].includes(a.status),
  );

  const myConsultations = doctorConsultations.filter(
    (item) => item.doctorId === staffUser?.doctorId,
  );

  const openSlotsCount = liveSlots.filter((s) => s.available).length;
  const followUpsCount = myConsultations.filter((c) =>
    Boolean(c.followUpNote && c.followUpNote.trim()),
  ).length;
  const withLabsCount = myConsultations.filter(
    (c) => (c.orderedLabs?.length || 0) > 0,
  ).length;
  const withRxCount = myConsultations.filter(
    (c) => (c.medicines?.length || 0) > 0,
  ).length;

  const query = searchTerm.trim().toLowerCase();
  const visibleHistory = myConsultations.filter((entry) => {
    const matchesTab =
      historyFilter === "ALL" ||
      (historyFilter === "FOLLOW_UP" &&
        Boolean(entry.followUpNote && entry.followUpNote.trim())) ||
      (historyFilter === "LABS" && (entry.orderedLabs?.length || 0) > 0) ||
      (historyFilter === "RX" && (entry.medicines?.length || 0) > 0);

    const matchesQuery =
      !query ||
      entry.patientName.toLowerCase().includes(query) ||
      entry.patientMrn.toLowerCase().includes(query) ||
      entry.diagnosis.toLowerCase().includes(query) ||
      (entry.token || "").toLowerCase().includes(query) ||
      (entry.medicines || []).some((m) =>
        m.name.toLowerCase().includes(query),
      ) ||
      (entry.orderedLabs || []).some((lab) =>
        lab.toLowerCase().includes(query),
      );

    return matchesTab && matchesQuery;
  });

  function showResultFeedback(res, successMessage) {
    if (!res) return;
    if (!res.ok) {
      setScheduleFeedback({ type: "error", text: res.error });
      return;
    }
    setScheduleFeedback({ type: "success", text: successMessage });
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {doctorMeta && (
        <div className="st-kpi-grid">
          <article className="st-kpi-card">
            <span className="st-kicker">Open Slots Today</span>
            <strong className="st-kpi-value mono-code">{openSlotsCount}</strong>
            <span className="st-kpi-sub">
              Of {liveSlots.length} configured • {doctorMeta.room}
            </span>
          </article>

          <article className="st-kpi-card">
            <span className="st-kicker">Booked Arrivals</span>
            <strong className="st-kpi-value mono-code">
              {pendingScheduled.length}
            </strong>
            <span className="st-kpi-sub">
              Scheduled visits awaiting check-in
            </span>
          </article>

          <article className="st-kpi-card">
            <span className="st-kicker">Finalized Visits</span>
            <strong className="st-kpi-value mono-code">
              {myConsultations.length}
            </strong>
            <span className="st-kpi-sub">
              Completed notes, Rx &amp; lab orders
            </span>
          </article>

          <article className="st-kpi-card">
            <span className="st-kicker">Follow-Ups / Labs</span>
            <strong className="st-kpi-value mono-code">
              {followUpsCount} / {withLabsCount}
            </strong>
            <span className="st-kpi-sub">
              Follow-ups issued • Lab cases logged
            </span>
          </article>
        </div>
      )}

      {doctorMeta && (
        <section className="st-card" style={{ display: "grid", gap: 14 }}>
          <div className="st-card-head" style={{ marginBottom: 0 }}>
            <div>
              <h2>Today&apos;s Consultation Slot Schedule</h2>
              <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Manage room schedule holds, add overflow catch-up slots, or inspect
                booked patients for {doctorMeta.room}.
              </p>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span className="st-badge STANDARD">{doctorMeta.room}</span>
              <span className="st-badge FOLLOW_UP">Fee: ₹{doctorMeta.fee}</span>
            </div>
          </div>

          {scheduleFeedback && (
            <div
              className={
                scheduleFeedback.type === "error"
                  ? "st-clinical-flag-box"
                  : "st-banner-success"
              }
              role="status"
            >
              <span>{scheduleFeedback.text}</span>
              <button
                type="button"
                className="st-btn"
                onClick={() => setScheduleFeedback(null)}
              >
                Dismiss
              </button>
            </div>
          )}

          <DoctorDelayControlBar
            doctorId={doctorMeta.id}
            onStatusChanged={(res) => {
              if (!res) return;
              if (!res.ok) {
                setScheduleFeedback({ type: "error", text: res.error });
                return;
              }
              setScheduleFeedback({
                type: "success",
                text:
                  res.message ||
                  (res.status === "ON_TIME"
                    ? `Schedule restored: ${res.doctorName} (${res.room}) is On Time.`
                    : `Broadcast active: ${res.doctorName} running +${res.delayMinutes}m (${res.reason}).`),
              });
            }}
          />

          <div
            data-testid="doctor-slot-toolbar"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 12px",
              borderRadius: 10,
              background: "var(--bg-canvas)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                className="st-btn"
                onClick={() => {
                  const res = holdAllOpenSlots({ doctorId: doctorMeta.id });
                  showResultFeedback(
                    res,
                    `Held ${res.count} open booking slot(s) for ${res.doctorName}.`,
                  );
                }}
              >
                <i className="fa-solid fa-lock" aria-hidden="true"></i>
                Hold All Open Slots
              </button>
              <button
                type="button"
                className="st-btn"
                onClick={() => {
                  const res = releaseHeldSlots({ doctorId: doctorMeta.id });
                  showResultFeedback(
                    res,
                    `Reopened ${res.count} held slot(s) for ${res.doctorName}.`,
                  );
                }}
              >
                <i className="fa-solid fa-lock-open" aria-hidden="true"></i>
                Reopen Held Slots
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                alignItems: "center",
              }}
            >
              <label
                htmlFor="doc-overflow-time"
                style={{ fontSize: "0.76rem", fontWeight: 700 }}
              >
                Overflow Catch-Up:
              </label>
              <input
                id="doc-overflow-time"
                type="text"
                className="st-input"
                style={{ width: 112, padding: "6px 8px", fontSize: "0.78rem" }}
                placeholder="12:30 PM"
                value={customOverflowTime}
                onChange={(e) => setCustomOverflowTime(e.target.value)}
              />
              <button
                type="button"
                className="st-btn st-btn-primary"
                style={{ padding: "6px 11px", fontSize: "0.78rem" }}
                onClick={() => {
                  const res = addOverflowSlot({
                    doctorId: doctorMeta.id,
                    time: customOverflowTime,
                  });
                  showResultFeedback(
                    res,
                    `Added open overflow catch-up slot (${res.time}) to ${doctorMeta.name}'s schedule.`,
                  );
                }}
              >
                + Add Overflow Slot
              </button>
              {OVERFLOW_SLOT_PRESETS.slice(0, 2).map((preset) => {
                const exists = liveSlots.some((s) => s.time === preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={exists}
                    className="st-preset-btn"
                    onClick={() => {
                      const res = addOverflowSlot({
                        doctorId: doctorMeta.id,
                        time: preset,
                      });
                      showResultFeedback(
                        res,
                        `Added open overflow catch-up slot (${res.time}) to ${doctorMeta.name}'s schedule.`,
                      );
                    }}
                  >
                    + Add {preset}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="st-slot-matrix-grid"
            data-testid="doctor-slot-matrix"
          >
            {liveSlots.map((slot) => {
              const bookedMatch = upcomingBooked.find(
                (apt) => apt.time === slot.time,
              );
              const shiftedTarget =
                roomDelay?.isDelayed
                  ? addMinutesToTimeString(slot.time, roomDelay.delayMinutes)
                  : null;

              return (
                <div
                  key={slot.time}
                  className={`st-slot-tile ${!slot.available ? "is-held" : ""}`}
                >
                  <button
                    type="button"
                    className="st-btn"
                    aria-pressed={slot.available}
                    onClick={() =>
                      toggleDoctorSlot({
                        doctorId: doctorMeta.id,
                        time: slot.time,
                      })
                    }
                    style={{
                      width: "100%",
                      justifyContent: "space-between",
                      background: slot.available ? "#ffffff" : "#e0f2fe",
                      borderColor: slot.available
                        ? "var(--border-subtle)"
                        : "var(--brand-border)",
                    }}
                  >
                    <strong className="mono-code">{slot.time}</strong>
                    <span
                      className={`st-badge ${
                        slot.available ? "FOLLOW_UP" : "STANDARD"
                      }`}
                    >
                      {slot.available
                        ? "Open Slot"
                        : bookedMatch
                          ? "Booked"
                          : "Held / Booked"}
                    </span>
                  </button>

                  <div style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
                    {bookedMatch ? (
                      <span>
                        <strong>{bookedMatch.patientName}</strong> (
                        {bookedMatch.date} • {bookedMatch.status.replace(/_/g, " ")}
                        )
                      </span>
                    ) : slot.isCustom ? (
                      <span style={{ color: "var(--brand-primary)", fontWeight: 700 }}>
                        Overflow Catch-Up Slot
                      </span>
                    ) : slot.available ? (
                      <span>Open for patient booking</span>
                    ) : (
                      <span>Held / Catch-up buffer</span>
                    )}
                  </div>

                  {shiftedTarget && (
                    <div
                      className="mono-code"
                      style={{
                        fontSize: "0.72rem",
                        color: "var(--status-urgent)",
                        fontWeight: 700,
                      }}
                    >
                      Delay Target: ~{shiftedTarget}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {doctorMeta && (
        <section className="st-card" data-testid="doctor-upcoming-schedule">
          <div className="st-card-head">
            <div>
              <h2>Upcoming Scheduled Appointments ({pendingScheduled.length})</h2>
              <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Confirmed patient visits assigned to {doctorMeta.room} pending Front Desk arrival.
              </p>
            </div>
            <span className="st-badge STANDARD">
              {pendingScheduled.length} Scheduled
            </span>
          </div>

          {pendingScheduled.length === 0 ? (
            <p style={{ fontSize: "0.85rem", color: "var(--ink-muted)" }}>
              No upcoming pre-booked appointments pending arrival for {doctorMeta.name}.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {pendingScheduled.map((apt) => {
                const shiftedTarget = roomDelay?.isDelayed
                  ? addMinutesToTimeString(apt.time, roomDelay.delayMinutes)
                  : null;
                return (
                  <div
                    key={apt.id}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 11,
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-canvas)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "grid", gap: 4 }}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <span className="mono-code" style={{ fontWeight: 800 }}>
                          {apt.date} • {apt.time}
                        </span>
                        <strong>{apt.patientName}</strong>
                        <span className="mono-code" style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                          {apt.patientMrn}
                        </span>
                        <span
                          className={`st-badge ${
                            apt.consultationPaid ? "FOLLOW_UP" : "URGENT"
                          }`}
                        >
                          {apt.consultationPaid ? "Paid" : `Fee Due (₹${apt.fee})`}
                        </span>
                        {shiftedTarget && (
                          <span className="st-badge URGENT">
                            Target ~{shiftedTarget} (+{roomDelay.delayMinutes}m)
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                        {apt.chiefComplaint}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="st-btn"
                      onClick={() =>
                        navigate("/doctor/directory", {
                          state: { patientMrn: apt.patientMrn },
                        })
                      }
                    >
                      Inspect Chart →
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Finalized Consultation History</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Completed outpatient notes, issued prescriptions, and diagnostic lab
              orders.
            </p>
          </div>
          <span className="st-badge STANDARD">{myConsultations.length} Logged</span>
        </div>

        <div className="st-toolbar">
          <div className="st-tab-bar" role="tablist" aria-label="Completed visits filter">
            {[
              { id: "ALL", label: `All Logged (${myConsultations.length})` },
              { id: "FOLLOW_UP", label: `Follow-Up Needed (${followUpsCount})` },
              { id: "LABS", label: `With Lab Orders (${withLabsCount})` },
              { id: "RX", label: `With Prescriptions (${withRxCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={historyFilter === tab.id}
                className={`st-tab-btn ${
                  historyFilter === tab.id ? "is-active" : ""
                }`}
                onClick={() => setHistoryFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="st-field">
            <label htmlFor="doc-history-search">
              Search Completed Visits by Patient, Token, MRN, Diagnosis, Med, or Lab
            </label>
            <input
              id="doc-history-search"
              type="search"
              className="st-input"
              placeholder="e.g. Suresh Nair, Hypertension, Amlodipine, Troponin"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="st-log-list st-log-scroll" data-testid="doctor-history-scroll">
          {visibleHistory.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No completed consultations match your filter.
            </p>
          ) : (
            visibleHistory.map((item) => (
              <article
                key={item.id}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-canvas)",
                  display: "grid",
                  gap: 8,
                }}
              >
                <div className="st-queue-item-top">
                  <div>
                    <span className="mono-code" style={{ fontWeight: 800 }}>
                      {item.token || item.appointmentId}
                    </span>
                    <strong style={{ marginLeft: 8 }}>{item.patientName}</strong>
                    <span
                      className="mono-code"
                      style={{
                        marginLeft: 8,
                        fontSize: "0.76rem",
                        color: "var(--ink-muted)",
                      }}
                    >
                      {item.patientMrn}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      Completed {item.completedAt}
                    </span>
                    <button
                      type="button"
                      className="st-btn"
                      style={{ padding: "5px 10px", fontSize: "0.75rem" }}
                      onClick={() =>
                        navigate("/doctor/directory", {
                          state: { patientMrn: item.patientMrn },
                        })
                      }
                    >
                      Open Patient Chart →
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: "0.86rem" }}>
                  <strong>Diagnosis:</strong> {item.diagnosis}
                </p>
                <p style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                  {item.clinicalNotes}
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {(item.medicines || []).length > 0 ? (
                    item.medicines.map((med, idx) => (
                      <span
                        key={`${item.id}-med-${idx}`}
                        className="st-badge FOLLOW_UP"
                      >
                        Rx: {med.name}
                      </span>
                    ))
                  ) : (
                    <span className="st-badge PENDING">No Medicines Prescribed</span>
                  )}

                  {(item.orderedLabs || []).map((labName, idx) => (
                    <span
                      key={`${item.id}-lab-${idx}`}
                      className="st-badge STANDARD"
                    >
                      Lab: {labName}
                    </span>
                  ))}

                  {item.followUpNote && (
                    <span className="st-badge URGENT">
                      Follow-Up: {item.followUpNote}
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default DoctorCompletedVisitsPage;
