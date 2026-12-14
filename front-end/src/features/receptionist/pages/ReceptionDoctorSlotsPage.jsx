import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { computeDoctorLoadSummary } from "../../shared/hospitalSessionHelpers.js";

function ReceptionDoctorSlotsPage() {
  const {
    hospitalQueue,
    departments,
    specialists,
    getDoctorSlots,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Hospital Departments &amp; Consulting Physicians</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Read-only directory of live room assignments, standard fees, queue
              wait estimates, and open slot availability (managed by Physicians
              and Administration).
            </p>
          </div>
          <span className="st-badge STANDARD">
            {specialists.length} Specialists • View-Only
          </span>
        </div>

        <div className="st-routing-grid" data-testid="reception-doctor-slots-grid">
          {specialists.map((doc) => {
            const dept = departments.find((d) => d.id === doc.departmentId);
            const liveSlots = getDoctorSlots(doc.id);
            const isClinical = doc.departmentId !== "diagnostics";
            const delayInfo = isClinical ? getDoctorScheduleStatus(doc.id) : null;
            const summary = isClinical
              ? computeDoctorLoadSummary({
                  doctorId: doc.id,
                  hospitalQueue,
                  doctorDelays: { [doc.id]: delayInfo },
                  getDoctorSlots,
                })
              : null;

            return (
              <article className="st-routing-card" key={doc.id}>
                <div className="st-doc-profile-card">
                  {doc.imageUrl && (
                    <img
                      src={doc.imageUrl}
                      alt={doc.name}
                      className="st-doc-avatar"
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div className="st-queue-item-top">
                      <h3 style={{ fontSize: "1rem", margin: 0 }}>{doc.name}</h3>
                      <span className="st-badge STANDARD">{doc.room}</span>
                    </div>
                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--brand-primary)",
                        fontWeight: 700,
                      }}
                    >
                      {doc.departmentName} • Fee: ₹{doc.fee}
                    </p>
                    <p style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                      {dept?.wing || "Hospital Wing"} •{" "}
                      {summary ? summary.waitingCount : 0} patient(s) active in
                      queue
                    </p>
                  </div>
                </div>

                {summary && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      alignItems: "center",
                    }}
                  >
                    <span
                      className={`st-badge ${
                        summary.delayInfo.status === "PAUSED"
                          ? "EMERGENCY"
                          : summary.delayInfo.isDelayed
                            ? "URGENT"
                            : "FOLLOW_UP"
                      }`}
                    >
                      {summary.delayInfo.status === "PAUSED"
                        ? `Room Paused (+${summary.delayInfo.delayMinutes}m)`
                        : summary.delayInfo.isDelayed
                          ? `Delayed +${summary.delayInfo.delayMinutes}m`
                          : "On Time"}
                    </span>
                    <span className="st-badge STANDARD">
                      Est. ~{summary.estNextWaitMinutes}m wait
                    </span>
                    <span className="st-badge PENDING">
                      {summary.openSlots} open slot(s)
                    </span>
                  </div>
                )}

                {delayInfo?.isDelayed && delayInfo.reason && (
                  <p
                    style={{
                      fontSize: "0.76rem",
                      color: "var(--ink-secondary)",
                      margin: 0,
                    }}
                  >
                    Schedule notice: <strong>{delayInfo.reason}</strong>
                  </p>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {liveSlots.map((slot) => (
                    <span
                      key={slot.time}
                      className={`st-badge ${
                        slot.available ? "FOLLOW_UP" : "PENDING"
                      }`}
                    >
                      {slot.time} • {slot.available ? "Open" : "Booked"}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default ReceptionDoctorSlotsPage;
