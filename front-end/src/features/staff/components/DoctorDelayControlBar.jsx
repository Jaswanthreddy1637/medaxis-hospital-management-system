import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  DOCTOR_DELAY_REASONS,
  computeDoctorLoadSummary,
} from "../../shared/hospitalSessionHelpers.js";

const DELAY_BUTTONS = [
  { id: "ON_TIME", label: "On Time", status: "ON_TIME", minutes: 0 },
  { id: "DELAY_15", label: "+15m Delay", status: "DELAYED", minutes: 15 },
  { id: "DELAY_30", label: "+30m Delay", status: "DELAYED", minutes: 30 },
  { id: "DELAY_45", label: "+45m Delay", status: "DELAYED", minutes: 45 },
  { id: "PAUSED", label: "Pause Room", status: "PAUSED", minutes: 25 },
];

function DoctorDelayControlBar({
  doctorId,
  compact = false,
  dark = false,
  onStatusChanged,
}) {
  const {
    hospitalQueue,
    getDoctorSlots,
    getDoctorScheduleStatus,
    updateDoctorScheduleStatus,
    holdNextOpenSlotAsBuffer,
  } = useHospitalSession();

  const delayInfo = getDoctorScheduleStatus(doctorId);
  const [reasonDraft, setReasonDraft] = useState(delayInfo.reason || "");

  const summary = computeDoctorLoadSummary({
    doctorId,
    hospitalQueue,
    doctorDelays: { [doctorId]: delayInfo },
    getDoctorSlots,
  });

  function applySchedulePreset(option) {
    const res = updateDoctorScheduleStatus({
      doctorId,
      status: option.status,
      delayMinutes: option.minutes,
      reason:
        option.status === "ON_TIME"
          ? ""
          : reasonDraft.trim() ||
            (option.status === "PAUSED"
              ? "Emergency ICU / ward call"
              : "Extended complex consultation"),
    });
    if (res.ok && option.status === "ON_TIME") {
      setReasonDraft("");
    }
    if (onStatusChanged) onStatusChanged(res);
  }

  function handleBufferHold() {
    const res = holdNextOpenSlotAsBuffer({ doctorId });
    if (onStatusChanged) {
      onStatusChanged(
        res.ok
          ? {
              ok: true,
              message: `Held ${res.heldTime} as a catch-up buffer slot for ${res.doctorName}.`,
            }
          : res,
      );
    }
  }

  const badgeTone =
    delayInfo.status === "PAUSED"
      ? "EMERGENCY"
      : delayInfo.isDelayed
        ? "URGENT"
        : "FOLLOW_UP";

  const badgeLabel =
    delayInfo.status === "PAUSED"
      ? `Room Paused (+${delayInfo.delayMinutes}m)`
      : delayInfo.isDelayed
        ? `Delayed +${delayInfo.delayMinutes}m`
        : "On Time";

  return (
    <div
      className={`st-delay-control-bar ${dark ? "is-dark" : ""}`}
      data-testid={`delay-controls-${doctorId}`}
    >
      <div className="st-queue-item-top">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.84rem" }}>
            <i className="fa-regular fa-clock" aria-hidden="true"></i>{" "}
            Live Schedule &amp; Delay Broadcast
          </strong>
          <span className={`st-badge ${badgeTone}`}>{badgeLabel}</span>
        </div>
        <span
          style={{
            fontSize: "0.76rem",
            color: dark ? "#b8cde0" : "var(--ink-muted)",
          }}
        >
          {summary.waitingCount} queued • Next est. wait{" "}
          <strong>~{summary.estNextWaitMinutes}m</strong> • {summary.openSlots} open slot(s)
        </span>
      </div>

      {!compact && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            aria-label={`Delay reason for ${doctorId}`}
            className="st-input"
            style={{ flex: "1 1 220px", padding: "7px 10px", fontSize: "0.82rem" }}
            placeholder="Optional patient notice reason (e.g. Extended ECG review)..."
            value={reasonDraft}
            onChange={(e) => setReasonDraft(e.target.value)}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {DOCTOR_DELAY_REASONS.slice(0, 2).map((preset) => (
              <button
                key={preset}
                type="button"
                className="st-preset-btn"
                onClick={() => setReasonDraft(preset)}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {DELAY_BUTTONS.map((opt) => {
          const isCurrent =
            opt.status === "ON_TIME"
              ? !delayInfo.isDelayed
              : opt.status === "PAUSED"
                ? delayInfo.status === "PAUSED"
                : delayInfo.status === "DELAYED" &&
                  delayInfo.delayMinutes === opt.minutes;

          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isCurrent}
              className={`st-preset-btn ${isCurrent ? "is-active" : ""}`}
              onClick={() => applySchedulePreset(opt)}
            >
              {opt.label}
            </button>
          );
        })}

        <button
          type="button"
          className="st-btn"
          style={{ marginLeft: "auto", padding: "6px 10px", fontSize: "0.76rem" }}
          disabled={summary.openSlots === 0}
          onClick={handleBufferHold}
        >
          <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
          Hold Next Buffer Slot
        </button>
      </div>

      {delayInfo.isDelayed && delayInfo.reason && (
        <p
          style={{
            fontSize: "0.76rem",
            color: dark ? "#fde68a" : "var(--ink-secondary)",
            margin: 0,
          }}
        >
          Broadcast note: <strong>{delayInfo.reason}</strong>
          {delayInfo.updatedAt ? ` • Updated ${delayInfo.updatedAt}` : ""}
        </p>
      )}
    </div>
  );
}

export default DoctorDelayControlBar;
