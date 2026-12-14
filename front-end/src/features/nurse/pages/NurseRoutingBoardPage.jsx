import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { formatPriorityLabel } from "../../shared/hospitalSessionHelpers.js";

const ROUTING_PRIORITY_ORDER = {
  EMERGENCY: 0,
  URGENT: 1,
  STANDARD: 2,
  FOLLOW_UP: 3,
  PENDING: 4,
};

function NurseRoutingBoardPage() {
  const {
    hospitalQueue,
    departments,
    specialists,
    updateQueuePriorityAndRouting,
    reassignQueueDoctor,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const CLINICAL_DOCS = specialists.filter(
    (d) => d.departmentId !== "diagnostics",
  );
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [transferQueueId, setTransferQueueId] = useState(null);
  const [transferDocByQueue, setTransferDocByQueue] = useState({});
  const [notice, setNotice] = useState("");

  const unassignedCount = hospitalQueue.filter(
    (item) => item.needsDoctorAssignment || !item.departmentId,
  ).length;

  const visibleEntries = hospitalQueue
    .filter((item) => {
      if (deptFilter === "ALL") return true;
      if (deptFilter === "UNASSIGNED") {
        return item.needsDoctorAssignment || !item.departmentId;
      }
      return item.departmentId === deptFilter;
    })
    .sort(
      (a, b) =>
        (ROUTING_PRIORITY_ORDER[a.priority] ?? 9) -
        (ROUTING_PRIORITY_ORDER[b.priority] ?? 9),
    );

  function handleEscalate(item, nextPriority, stagePrefix) {
    const waitMinutes = nextPriority === "EMERGENCY" ? 1 : 4;
    const res = updateQueuePriorityAndRouting({
      queueId: item.id,
      priority: nextPriority,
      stage: `${stagePrefix} • ${item.room}`,
      waitMinutes,
    });
    if (!res?.ok) return;
    setNotice(
      `Updated ${item.patientName} (${item.token}) to ${nextPriority} — routed for ${item.doctorName} (${item.room}).`,
    );
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="st-card">
        <div className="st-card-head">
          <h2>Consultation Wing Filter</h2>
          <span className="st-kicker">{visibleEntries.length} Active Tokens</span>
        </div>

        <div className="st-tab-bar">
          <button
            type="button"
            className={`st-tab-btn ${deptFilter === "ALL" ? "is-active" : ""}`}
            onClick={() => setDeptFilter("ALL")}
          >
            All Departments ({hospitalQueue.length})
          </button>
          <button
            type="button"
            className={`st-tab-btn ${
              deptFilter === "UNASSIGNED" ? "is-active" : ""
            }`}
            onClick={() => setDeptFilter("UNASSIGNED")}
          >
            Unassigned Triage ({unassignedCount})
          </button>
          {departments.filter((d) => d.id !== "diagnostics").map((dept) => {
            const deptCount = hospitalQueue.filter(
              (item) => item.departmentId === dept.id,
            ).length;
            return (
              <button
                key={dept.id}
                type="button"
                className={`st-tab-btn ${
                  deptFilter === dept.id ? "is-active" : ""
                }`}
                onClick={() => setDeptFilter(dept.id)}
              >
                {dept.name} ({deptCount})
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="st-banner-success" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="st-btn"
            onClick={() => setNotice("")}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="st-routing-grid">
        {visibleEntries.length === 0 ? (
          <div className="st-card">
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No active tokens match this department filter.
            </p>
          </div>
        ) : (
          visibleEntries.map((item) => {
            const isInConsult = item.triageStatus === "IN_CONSULTATION";
            const isAwaitingTriage = item.triageStatus === "AWAITING_TRIAGE";
            const isEmergency = item.priority === "EMERGENCY";
            const isAlreadyNext = Boolean(
              item.stage && item.stage.startsWith("Next for Doctor"),
            );

            return (
              <article className="st-routing-card" key={item.id}>
                <div className="st-queue-item-top">
                  <div>
                    <span className="mono-code" style={{ fontWeight: 800 }}>
                      {item.token}
                    </span>
                    <span
                      style={{
                        marginLeft: 8,
                        fontSize: "0.78rem",
                        color: "var(--ink-muted)",
                      }}
                    >
                      {item.patientMrn}
                    </span>
                  </div>
                  <span className={`st-badge ${item.priority}`}>
                    {formatPriorityLabel(item.priority)}
                  </span>
                </div>

                <div>
                  <h3 style={{ fontSize: "1rem", fontWeight: 800 }}>
                    {item.patientName}
                  </h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                    {item.departmentName} • {item.doctorName} ({item.room})
                  </p>
                  <p
                    style={{
                      fontSize: "0.81rem",
                      color: "var(--ink-secondary)",
                      marginTop: 6,
                    }}
                  >
                    Current Stage: <strong>{item.stage}</strong> (~
                    {item.waitMinutes}m est. wait • Call ~{item.expectedCallTime})
                  </p>
                  {item.doctorDelayMinutes > 0 && (
                    <div className="st-delay-notice-inline" style={{ marginTop: 6 }}>
                      <i className="fa-regular fa-clock" aria-hidden="true"></i>
                      <span>
                        {item.doctorName} running{" "}
                        <strong>+{item.doctorDelayMinutes}m</strong> late
                        {item.doctorDelayReason
                          ? ` (${item.doctorDelayReason})`
                          : ""}
                      </span>
                    </div>
                  )}
                </div>

                <div className="st-routing-actions">
                  {isInConsult ? (
                    <span className="st-lock-chip">
                      <i className="fa-solid fa-lock" aria-hidden="true"></i>
                      In Consultation — Routing Locked
                    </span>
                  ) : isEmergency ? (
                    <span className="st-badge EMERGENCY">
                      <i className="fa-solid fa-bolt" aria-hidden="true"></i>
                      Emergency Priority Active
                    </span>
                  ) : isAwaitingTriage ? (
                    <>
                      <span className="st-lock-chip">
                        <i
                          className="fa-regular fa-hourglass-half"
                          aria-hidden="true"
                        ></i>
                        Pending Triage Vitals
                      </span>
                      <button
                        type="button"
                        className="st-btn st-btn-danger"
                        onClick={() =>
                          handleEscalate(item, "EMERGENCY", "Emergency Priority")
                        }
                      >
                        Escalate Emergency
                      </button>
                    </>
                  ) : (
                    <>
                      {isAlreadyNext ? (
                        <span className="st-status-pill READY_FOR_DOCTOR">
                          ✓ Next for Doctor
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="st-btn st-btn-primary"
                          onClick={() =>
                            handleEscalate(item, "URGENT", "Next for Doctor")
                          }
                        >
                          Mark Next for Doctor
                        </button>
                      )}
                      <button
                        type="button"
                        className="st-btn st-btn-danger"
                        onClick={() =>
                          handleEscalate(item, "EMERGENCY", "Emergency Priority")
                        }
                      >
                        Escalate Emergency
                      </button>
                    </>
                  )}
                  {!isInConsult && !isEmergency && (
                    <button
                      type="button"
                      className="st-btn"
                      onClick={() =>
                        setTransferQueueId(
                          transferQueueId === item.id ? null : item.id,
                        )
                      }
                    >
                      Reassign Doctor
                    </button>
                  )}
                </div>

                {transferQueueId === item.id && !isInConsult && !isEmergency && (
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                      alignItems: "center",
                      marginTop: 4,
                    }}
                  >
                    <select
                      aria-label={`Select alternate doctor for ${item.token}`}
                      className="st-input"
                      style={{ flex: "1 1 180px", padding: "6px 10px", fontSize: "0.8rem" }}
                      value={
                        transferDocByQueue[item.id] ||
                        CLINICAL_DOCS.find((d) => d.id !== item.doctorId)?.id ||
                        ""
                      }
                      onChange={(e) =>
                        setTransferDocByQueue((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                    >
                      {CLINICAL_DOCS.filter((d) => d.id !== item.doctorId).map(
                        (doc) => {
                          const docDel = getDoctorScheduleStatus(doc.id);
                          const load = hospitalQueue.filter(
                            (q) => q.doctorId === doc.id,
                          ).length;
                          return (
                            <option key={doc.id} value={doc.id}>
                              {doc.name} ({doc.room} • {load} queued
                              {docDel.isDelayed ? ` • +${docDel.delayMinutes}m` : " • On Time"}
                              )
                            </option>
                          );
                        },
                      )}
                    </select>
                    <button
                      type="button"
                      className="st-btn st-btn-primary"
                      onClick={() => {
                        const targetDocId =
                          transferDocByQueue[item.id] ||
                          CLINICAL_DOCS.find((d) => d.id !== item.doctorId)?.id;
                        const res = reassignQueueDoctor({
                          queueId: item.id,
                          nextDoctorId: targetDocId,
                          reason: "Nurse delay rebalancing",
                        });
                        setTransferQueueId(null);
                        if (res?.ok) {
                          setNotice(
                            `Reassigned ${res.patientName} (${res.token}) from ${res.previousDoctorName} to ${res.nextDoctorName} (${res.room}).`,
                          );
                        }
                      }}
                    >
                      Confirm Transfer
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

export default NurseRoutingBoardPage;
