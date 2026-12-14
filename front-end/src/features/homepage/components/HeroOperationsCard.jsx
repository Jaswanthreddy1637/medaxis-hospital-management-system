import { useState } from "react";
import { LIVE_QUEUE_ITEMS } from "../hospitalData.js";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { formatPriorityLabel } from "../../shared/hospitalSessionHelpers.js";

const QUEUE_FILTERS = [
  { id: "all", label: "All Wings" },
  { id: "cardiology", label: "Cardiology" },
  { id: "general-medicine", label: "General Med" },
  { id: "orthopedics", label: "Orthopedics" },
];

function HeroOperationsCard({ deptFilter, onChangeDeptFilter, onSelectSlot }) {
  const { specialists } = useHospitalSession();
  const [activeTab, setActiveTab] = useState("queue");
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    () => specialists[0]?.id || "doc-mehta",
  );

  const visibleQueue =
    deptFilter === "all"
      ? LIVE_QUEUE_ITEMS.slice(0, 4)
      : LIVE_QUEUE_ITEMS.filter((item) => item.departmentId === deptFilter);

  const activeDoctor =
    specialists.find((doc) => doc.id === selectedDoctorId) || specialists[0];

  return (
    <div className="ops-console">
      <div className="ops-window-bar">
        <div className="ops-window-title">
          <span className="ops-status-dot" aria-hidden="true"></span>
          <span>Live OPD &amp; Slot Availability</span>
        </div>

        <div className="ops-segment" role="tablist" aria-label="Operations view">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "queue"}
            className={`ops-segment-btn ${
              activeTab === "queue" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("queue")}
          >
            <i className="fa-solid fa-heart-pulse"></i>
            Waiting Queue
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "slots"}
            className={`ops-segment-btn ${
              activeTab === "slots" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("slots")}
          >
            <i className="fa-regular fa-calendar-check"></i>
            Doctor Slots
          </button>
        </div>
      </div>

      <div className="ops-body">
        {activeTab === "queue" ? (
          <div className="panel-animate" key={`queue-${deptFilter}`}>
            <div className="chip-bar">
              {QUEUE_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`chip-btn ${
                    deptFilter === filter.id ? "is-active" : ""
                  }`}
                  onClick={() => onChangeDeptFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="telemetry-list">
              {visibleQueue.map((entry) => (
                <div
                  className={`telemetry-row priority-${entry.priority}`}
                  key={entry.token}
                >
                  <div>
                    <div className="telemetry-top">
                      <span className="token-tag">{entry.token}</span>
                      <span className={`sev-badge ${entry.priority}`}>
                        {formatPriorityLabel(entry.priority)}
                      </span>
                    </div>
                    <p className="telemetry-sub">
                      {entry.departmentName} • {entry.stage}
                    </p>
                  </div>

                  <div className="telemetry-meta">
                    <strong>{entry.waitMinutes}m wait</strong>
                    <span>{entry.statusLabel}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="ops-footnote">
              <span>
                <i className="fa-solid fa-tv"></i> Live waiting-room token
                updates
              </span>
              <span className="mono-code">24/7 Emergency Active</span>
            </div>
          </div>
        ) : (
          <div className="panel-animate" key={`slots-${activeDoctor.id}`}>
            <div className="mini-doc-grid">
              {specialists.slice(0, 4).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className={`mini-doc-btn ${
                    doc.id === activeDoctor.id ? "is-active" : ""
                  }`}
                  onClick={() => setSelectedDoctorId(doc.id)}
                >
                  <strong>{doc.name}</strong>
                  <span>
                    {doc.departmentName} • {doc.experience}
                  </span>
                </button>
              ))}
            </div>

            <div className="slot-panel">
              <div className="slot-panel-head">
                <div>
                  <strong>{activeDoctor.name}</strong>
                  <span>
                    {activeDoctor.specialization} • {activeDoctor.room}
                  </span>
                </div>
                <span className="fee-badge">{activeDoctor.experience}</span>
              </div>

              <div className="slot-grid">
                {activeDoctor.slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    className="slot-pill-btn"
                    onClick={() => onSelectSlot(activeDoctor.id, slot.time)}
                  >
                    <span>{slot.time}</span>
                    <i
                      className={
                        slot.available
                          ? "fa-regular fa-circle-check"
                          : "fa-solid fa-lock"
                      }
                    ></i>
                  </button>
                ))}
              </div>
            </div>

            <div className="ops-footnote">
              <span>
                <i className="fa-solid fa-user-lock"></i> Sign in as a Patient
                to book an open slot
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default HeroOperationsCard;
