import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  LEAVE_TYPE_OPTIONS,
  MIN_BOOKING_DATE,
} from "../../shared/hospitalSessionHelpers.js";

function StaffLeaveModal({ isOpen, onClose }) {
  const { staffUser, leaveRequests, submitLeaveRequest } = useHospitalSession();
  const [leaveType, setLeaveType] = useState(LEAVE_TYPE_OPTIONS[0]);
  const [startDate, setStartDate] = useState("2026-12-12");
  const [endDate, setEndDate] = useState("2026-12-12");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState(null);

  if (!isOpen || !staffUser) return null;

  const myRequests = leaveRequests.filter(
    (req) => req.staffId === staffUser.staffId,
  );

  function handleSubmit(e) {
    e.preventDefault();
    const res = submitLeaveRequest({
      leaveType,
      startDate,
      endDate,
      reason,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    setReason("");
    setFeedback({
      type: "success",
      text: `Leave request (${res.request.startDate} to ${res.request.endDate}) submitted to Hospital Admin for approval.`,
    });
  }

  return (
    <div
      className="mx-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Staff Leave Requests"
    >
      <div className="mx-modal-card is-wide">
        <div className="mx-modal-accent-bar"></div>
        <button
          type="button"
          className="mx-modal-close"
          onClick={onClose}
          aria-label="Close leave modal"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>

        <div className="mx-modal-inner" style={{ display: "grid", gap: "18px" }}>
          <div>
            <span className="st-kicker">
              {staffUser.staffId} • {staffUser.department}
            </span>
            <h2 style={{ margin: "4px 0 2px" }}>
              My Leave Requests — {staffUser.name}
            </h2>
            <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--ink-muted)" }}>
              Submit time-off or conference leave requests directly to Hospital
              Administration and monitor review remarks.
            </p>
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

          <form
            onSubmit={handleSubmit}
            style={{
              display: "grid",
              gap: "12px",
              padding: "14px",
              borderRadius: "12px",
              background: "var(--bg-canvas)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <strong>New Leave Request</strong>
            <div className="st-vitals-form-grid">
              <div className="st-field">
                <label htmlFor="staff-leave-type">Leave Category</label>
                <select
                  id="staff-leave-type"
                  className="st-input"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                >
                  {LEAVE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="st-field">
                <label htmlFor="staff-leave-start">From Date</label>
                <input
                  id="staff-leave-start"
                  type="date"
                  min={MIN_BOOKING_DATE}
                  className="st-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="st-field">
                <label htmlFor="staff-leave-end">To Date</label>
                <input
                  id="staff-leave-end"
                  type="date"
                  min={startDate || MIN_BOOKING_DATE}
                  className="st-input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="st-field">
              <label htmlFor="staff-leave-reason">
                Reason &amp; Handover Note
              </label>
              <textarea
                id="staff-leave-reason"
                className="st-textarea"
                rows={2}
                placeholder="Describe reason and backup coverage details..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>

            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button type="button" className="st-btn" onClick={onClose}>
                Close
              </button>
              <button type="submit" className="st-btn st-btn-primary">
                Submit Leave Request
              </button>
            </div>
          </form>

          <div
            style={{ display: "grid", gap: "10px" }}
            data-testid="my-leave-requests-list"
          >
            <strong>Submitted Request History ({myRequests.length})</strong>
            {myRequests.length === 0 ? (
              <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                No leave requests submitted yet.
              </p>
            ) : (
              myRequests.map((req) => (
                <div
                  key={req.id}
                  style={{
                    padding: "12px",
                    borderRadius: "10px",
                    border: "1px solid var(--border-subtle)",
                    background: "#ffffff",
                    display: "grid",
                    gap: "4px",
                  }}
                >
                  <div className="st-card-head">
                    <strong>
                      {req.leaveType} ({req.startDate} to {req.endDate})
                    </strong>
                    <span
                      className={`st-badge ${
                        req.status === "APPROVED"
                          ? "FOLLOW_UP"
                          : req.status === "REJECTED"
                            ? "EMERGENCY"
                            : "URGENT"
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "0.84rem" }}>{req.reason}</p>
                  {req.reviewerNote && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.8rem",
                        color: "var(--ink-muted)",
                      }}
                    >
                      <strong>Admin Decision ({req.reviewedBy}):</strong>{" "}
                      {req.reviewerNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StaffLeaveModal;
