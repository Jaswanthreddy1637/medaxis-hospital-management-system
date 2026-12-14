import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  DOCTOR_DELAY_PRESETS,
  DOCTOR_DELAY_REASONS,
} from "../../shared/hospitalSessionHelpers.js";
import { computeWingMetrics } from "../adminUtils.js";

function AdminDepartmentsPage() {
  const {
    hospitalQueue,
    staffRoster,
    departments,
    specialists,
    getDoctorSlots,
    getDoctorScheduleStatus,
    updateDoctorScheduleStatus,
    holdAllOpenSlots,
    releaseHeldSlots,
    updateDepartmentFee,
    appendAdminAuditEntry,
  } = useHospitalSession();

  const clinicalDocs = specialists.filter(
    (s) => s.departmentId !== "diagnostics",
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    clinicalDocs[0]?.id || "doc-mehta",
  );
  const [delayReason, setDelayReason] = useState(DOCTOR_DELAY_REASONS[0]);
  const [editingWingId, setEditingWingId] = useState(null);
  const [wingFeeDraft, setWingFeeDraft] = useState("");
  const [feedback, setFeedback] = useState(null);

  const wings = computeWingMetrics({
    hospitalQueue,
    staffRoster,
    specialists,
    departments,
  });
  const activeDoc =
    clinicalDocs.find((d) => d.id === selectedDoctorId) || clinicalDocs[0];
  const docSchedule = getDoctorScheduleStatus(activeDoc.id);
  const docSlots = getDoctorSlots(activeDoc.id);
  const openCount = docSlots.filter((s) => s.available).length;
  const heldCount = docSlots.length - openCount;

  function handleSetDelay(minutes) {
    const res = updateDoctorScheduleStatus({
      doctorId: activeDoc.id,
      status: minutes > 0 ? "DELAYED" : "ON_TIME",
      delayMinutes: minutes,
      reason: minutes > 0 ? delayReason : "",
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    appendAdminAuditEntry({
      title: `Room Schedule Updated — ${res.doctorName}`,
      summary:
        minutes > 0
          ? `Broadcast +${res.delayMinutes}m delay (${res.reason}) to Patient & Reception desks.`
          : `Cleared delay notice; ${res.doctorName} (${res.room}) restored On Time.`,
    });
    setFeedback({
      type: "success",
      text:
        minutes > 0
          ? `Broadcast +${res.delayMinutes} min delay for ${res.doctorName} (${res.room}). Dynamic wait times updated across portals.`
          : `Cleared room delay for ${res.doctorName} (${res.room}) — now On Time.`,
    });
  }

  function handleBulkHold() {
    const res = holdAllOpenSlots({ doctorId: activeDoc.id });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    appendAdminAuditEntry({
      title: `Held Open Slots — ${activeDoc.name}`,
      summary: `Locked ${res.count} open OPD booking slots in ${activeDoc.room} for emergency recovery.`,
    });
    setFeedback({
      type: "success",
      text: `Held ${res.count} open slot(s) for ${activeDoc.name} (${activeDoc.room}).`,
    });
  }

  function handleBulkRelease() {
    const res = releaseHeldSlots({ doctorId: activeDoc.id });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    appendAdminAuditEntry({
      title: `Released Held Slots — ${activeDoc.name}`,
      summary: `Re-opened ${res.count} booking slots in ${activeDoc.room} for patient & front-desk scheduling.`,
    });
    setFeedback({
      type: "success",
      text: `Released ${res.count} held slot(s) for ${activeDoc.name}.`,
    });
  }

  function handleSaveWingFee(e, wing) {
    e.preventDefault();
    const res = updateDepartmentFee({
      departmentId: wing.id,
      fee: Number(wingFeeDraft),
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    setEditingWingId(null);
    setFeedback({
      type: "success",
      text: `Updated standard wing fee for ${res.departmentName} to ₹${res.fee} across booking counters.`,
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <section className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div className="st-card-head">
          <div>
            <h2>6 Hospital Clinical &amp; Diagnostic Wings</h2>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "0.84rem",
                color: "var(--ink-muted)",
              }}
            >
              Live patient queue load, assigned staff coverage, and standard OPD
              consultation fee schedule.
            </p>
          </div>
          <span className="st-kicker">{wings.length} Active Wings</span>
        </div>

        <div className="st-doc-avail-grid">
          {wings.map((wing) => {
            const isEditingWing = editingWingId === wing.id;
            return (
              <div key={wing.id} className="st-routing-card">
                <div className="st-card-head">
                  <span className="st-kicker">
                    {wing.code} • {wing.wing}
                  </span>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    <strong className="mono-code" style={{ color: "var(--brand-primary)" }}>
                      ₹{wing.fee}
                    </strong>
                    <button
                      type="button"
                      className="st-btn"
                      style={{ padding: "3px 8px", fontSize: "0.72rem" }}
                      aria-label={`Edit tariff for ${wing.id}`}
                      onClick={() => {
                        if (isEditingWing) {
                          setEditingWingId(null);
                        } else {
                          setEditingWingId(wing.id);
                          setWingFeeDraft(String(wing.fee));
                        }
                      }}
                    >
                      {isEditingWing ? "Cancel" : "Adjust Fee"}
                    </button>
                  </div>
                </div>
                <h3 style={{ margin: "6px 0 4px", fontSize: "1rem" }}>
                  {wing.name}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.82rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  Active Queue: <strong>{wing.queuedPatients}</strong> • Staff
                  Count: <strong>{wing.assignedStaff}</strong> • Avg Wait:{" "}
                  {wing.waitMinutes}m
                </p>
                {isEditingWing && (
                  <form
                    onSubmit={(e) => handleSaveWingFee(e, wing)}
                    style={{
                      display: "flex",
                      gap: "6px",
                      marginTop: "10px",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="number"
                      min="100"
                      max="25000"
                      aria-label={`Tariff input for ${wing.id}`}
                      className="st-input"
                      style={{ maxWidth: "120px", padding: "5px 8px" }}
                      value={wingFeeDraft}
                      onChange={(e) => setWingFeeDraft(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="st-btn st-btn-primary"
                      style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                      aria-label={`Save tariff for ${wing.id}`}
                    >
                      Save ₹
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section
        className="st-card"
        style={{ display: "grid", gap: "14px" }}
        data-testid="admin-room-command"
      >
        <div className="st-card-head">
          <div>
            <h2>Central Specialist Suite &amp; Schedule Control</h2>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "0.84rem",
                color: "var(--ink-muted)",
              }}
            >
              Manage any specialist consultation suite delay or emergency slot
              freeze directly from Administration.
            </p>
          </div>
          <span
            className={`st-status-pill ${
              docSchedule.delayMinutes > 0
                ? "AWAITING_PAYMENT"
                : "READY_FOR_DOCTOR"
            }`}
          >
            {docSchedule.delayMinutes > 0
              ? `Delayed +${docSchedule.delayMinutes}m`
              : "Running On Time"}
          </span>
        </div>

        {feedback && (
          <div
            className={
              feedback.type === "error"
                ? "st-locked-banner"
                : "st-banner-success"
            }
            role="status"
          >
            <i
              className={
                feedback.type === "error"
                  ? "fa-solid fa-triangle-exclamation"
                  : "fa-solid fa-circle-check"
              }
            />
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="st-triage-split">
          <div style={{ display: "grid", gap: "8px" }}>
            {clinicalDocs.map((doc) => {
              const sch = getDoctorScheduleStatus(doc.id);
              const isSelected = doc.id === activeDoc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  className={`st-doc-avail-card ${isSelected ? "is-selected" : ""}`}
                  onClick={() => setSelectedDoctorId(doc.id)}
                >
                  <div className="st-card-head">
                    <strong>{doc.name}</strong>
                    <span className="st-kicker">{doc.room}</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.8rem",
                      color: "var(--ink-muted)",
                    }}
                  >
                    <span>{doc.departmentName}</span>
                    <span>
                      {sch.delayMinutes > 0
                        ? `+${sch.delayMinutes}m Delay`
                        : "On Time"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="st-card"
            style={{
              background: "var(--bg-canvas)",
              display: "grid",
              gap: "14px",
              alignSelf: "start",
            }}
          >
            <div>
              <span className="st-kicker">
                {activeDoc.room} • {activeDoc.departmentName}
              </span>
              <h3 style={{ margin: "4px 0" }}>{activeDoc.name}</h3>
              <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                Open booking slots: <strong>{openCount}</strong> • Held / Booked:{" "}
                <strong>{heldCount}</strong>
              </p>
            </div>

            <div className="st-field">
              <label htmlFor="admin-delay-reason">Delay Notice Reason</label>
              <select
                id="admin-delay-reason"
                className="st-input"
                value={delayReason}
                onChange={(e) => setDelayReason(e.target.value)}
              >
                {DOCTOR_DELAY_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="st-field">
              <label>Broadcast Suite Status</label>
              <div className="st-preset-row">
                {DOCTOR_DELAY_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`st-preset-btn ${
                      docSchedule.delayMinutes === mins ? "is-active" : ""
                    }`}
                    onClick={() => handleSetDelay(mins)}
                  >
                    {mins === 0 ? "Mark On Time" : `+${mins} min Delay`}
                  </button>
                ))}
              </div>
            </div>

            <div className="st-routing-actions">
              <button
                type="button"
                className="st-btn st-btn-danger"
                onClick={handleBulkHold}
              >
                Hold All Open Slots
              </button>
              <button
                type="button"
                className="st-btn"
                onClick={handleBulkRelease}
              >
                Release Held Slots
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminDepartmentsPage;
