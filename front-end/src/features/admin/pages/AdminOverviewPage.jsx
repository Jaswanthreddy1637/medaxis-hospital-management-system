import { Link } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { computeHospitalAnalytics } from "../adminUtils.js";

function AdminOverviewPage() {
  const {
    patientAccounts,
    hospitalQueue,
    pharmacyStock,
    staffRoster,
    specialists,
    leaveRequests,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const analytics = computeHospitalAnalytics({
    patientAccounts,
    hospitalQueue,
    pharmacyStock,
    staffRoster,
    specialists,
    leaveRequests,
    getDoctorScheduleStatus,
  });

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Total Revenue Collected</span>
          <strong
            className="st-kpi-value mono-code"
            style={{ color: "var(--status-ready)" }}
          >
            ₹{analytics.totalCollected}
          </strong>
          <span className="st-kpi-sub">
            Pending bills: ₹{analytics.totalPending} across wings
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Active OPD Census</span>
          <strong className="st-kpi-value">{analytics.totalQueue}</strong>
          <span className="st-kpi-sub">
            {analytics.awaitingTriage} awaiting triage •{" "}
            {analytics.readyForDoctor + analytics.inConsultation} in doctor flow
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Staff Roster On Duty</span>
          <strong className="st-kpi-value">
            {analytics.activeStaffCount} / {staffRoster.length}
          </strong>
          <span className="st-kpi-sub">
            {analytics.onLeaveCount} marked on leave across portals
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Operational Escalations</span>
          <strong
            className="st-kpi-value"
            style={{
              color:
                analytics.bottlenecks.length > 0
                  ? "var(--status-urgent)"
                  : undefined,
            }}
          >
            {analytics.bottlenecks.length}
          </strong>
          <span className="st-kpi-sub">
            Emergency, room delays, lab &amp; stock holds
          </span>
        </div>
      </div>

      <div className="st-triage-split">
        <section className="st-card" style={{ display: "grid", gap: "14px" }}>
          <div className="st-card-head">
            <div>
              <h2>Hospital Wing Performance &amp; Revenue</h2>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "0.84rem",
                  color: "var(--ink-muted)",
                }}
              >
                Real-time breakdown across OPD consultations, central
                diagnostics, and in-house pharmacy.
              </p>
            </div>
            <Link to="/admin/revenue" className="st-btn">
              Full Ledger
            </Link>
          </div>

          <div style={{ display: "grid", gap: "10px" }}>
            <div className="st-routing-card">
              <div className="st-card-head">
                <strong>OPD Consultations (Front Desk Reception)</strong>
                <span className="st-badge STANDARD">
                  ₹{analytics.revenueByCategory.CONSULTATION.collected} Collected
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Pending consultation dues: ₹
                {analytics.revenueByCategory.CONSULTATION.unpaid} • Emergency
                queue: {analytics.emergencyCount} • Delayed suites:{" "}
                {analytics.delayedDoctorsCount}
              </p>
            </div>

            <div className="st-routing-card">
              <div className="st-card-head">
                <strong>Central Diagnostics &amp; Lab Wing</strong>
                <span className="st-badge STANDARD">
                  ₹{analytics.revenueByCategory.LAB.collected} Collected
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Ready for sample: {analytics.labReadySample} • In analysis:{" "}
                {analytics.labInAnalysis} • Verified reports:{" "}
                {analytics.labVerified} • Unpaid holds: ₹
                {analytics.revenueByCategory.LAB.unpaid}
              </p>
            </div>

            <div className="st-routing-card">
              <div className="st-card-head">
                <strong>Hospital Pharmacy POS &amp; Refill Wing</strong>
                <span className="st-badge STANDARD">
                  ₹{analytics.revenueByCategory.PHARMACY.collected} Collected
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                Pending POS/dispense: {analytics.rxPending} • Dispensed:{" "}
                {analytics.rxDispensed} • Low stock: {analytics.lowStockCount} •
                Out of stock: {analytics.outStockCount}
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
              paddingTop: "4px",
              fontSize: "0.82rem",
              color: "var(--ink-muted)",
            }}
          >
            <span>
              Method Split: <strong>UPI ₹{analytics.revenueByMethod.UPI}</strong>{" "}
              • <strong>Cash ₹{analytics.revenueByMethod.Cash}</strong> •{" "}
              <strong>Card ₹{analytics.revenueByMethod.Card}</strong>
            </span>
            <Link to="/admin/audit" className="st-btn">
              Inspect Activity Audit
            </Link>
          </div>
        </section>

        <section
          className="st-card"
          style={{ display: "grid", gap: "12px", alignSelf: "start" }}
          data-testid="admin-bottleneck-radar"
        >
          <div className="st-card-head">
            <div>
              <h2>Live Bottleneck &amp; Escalation Radar</h2>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "0.84rem",
                  color: "var(--ink-muted)",
                }}
              >
                Actionable bottlenecks surfaced across all active hospital desks.
              </p>
            </div>
            <Link to="/admin/departments" className="st-btn st-btn-primary">
              Manage Rooms
            </Link>
          </div>

          {analytics.bottlenecks.length === 0 ? (
            <div className="st-banner-success">
              <i className="fa-solid fa-circle-check" />
              <span>All hospital wings operating smoothly with zero alerts.</span>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {analytics.bottlenecks.map((alert) => (
                <div key={alert.id} className="st-routing-card">
                  <div className="st-card-head">
                    <span className="st-kicker">{alert.module}</span>
                    <span className={`st-badge ${alert.severity}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <strong style={{ marginTop: "4px", display: "block" }}>
                    {alert.title}
                  </strong>
                  <p
                    style={{
                      margin: "4px 0 8px",
                      fontSize: "0.82rem",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {alert.detail}
                  </p>
                  <Link
                    to={alert.targetPath || "/admin/departments"}
                    className="st-btn"
                    style={{
                      padding: "5px 10px",
                      fontSize: "0.78rem",
                      justifySelf: "start",
                    }}
                  >
                    {alert.id === "alert-pending-leaves"
                      ? "Review Leave Queue →"
                      : alert.targetPath === "/admin/revenue"
                        ? "Open Ledger →"
                        : alert.targetPath === "/admin/audit"
                          ? "Inspect Audit Log →"
                          : "Manage Rooms →"}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminOverviewPage;
