import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { MIN_BOOKING_DATE } from "../../shared/hospitalSessionHelpers.js";
import { getDoctorPatientRoster } from "../doctorRosterHelpers.js";

function DoctorOrdersLabsPage() {
  const { staffUser, patientAccounts, hospitalQueue } = useHospitalSession();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const rosterAccounts = getDoctorPatientRoster({
    staffUser,
    hospitalQueue,
    patientAccounts,
  });

  const combinedLabOrders = rosterAccounts.flatMap((acc) =>
    acc.labOrders
      .filter(
        (lab) =>
          (lab.orderedBy === staffUser?.name ||
            lab.status !== "REPORT_READY") &&
          (lab.status !== "REPORT_READY" ||
            lab.orderedDate >= MIN_BOOKING_DATE),
      )
      .map((lab) => ({
        ...lab,
        patientName: acc.patient.fullName,
        patientMrn: acc.patient.mrn,
      })),
  );

  const query = searchTerm.trim().toLowerCase();
  const visibleOrders = combinedLabOrders
    .filter((item) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "READY" && item.status === "REPORT_READY") ||
        (statusFilter === "PENDING" && item.status !== "REPORT_READY");

      const matchesSearch =
        !query ||
        item.testName.toLowerCase().includes(query) ||
        item.testCode.toLowerCase().includes(query) ||
        item.patientName.toLowerCase().includes(query) ||
        item.patientMrn.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => b.orderedDate.localeCompare(a.orderedDate));

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Current Lab Orders &amp; New Reports</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Tracks diagnostic tests ordered during Active Consultation (older
              reports stay in Patient Directory).
            </p>
          </div>

          <div className="st-tab-bar">
            {[
              {
                id: "ALL",
                label: `All Current (${combinedLabOrders.length})`,
              },
              {
                id: "PENDING",
                label: `Pending / Required (${combinedLabOrders.filter((l) => l.status !== "REPORT_READY").length})`,
              },
              {
                id: "READY",
                label: `New Reports Ready (${combinedLabOrders.filter((l) => l.status === "REPORT_READY").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`st-tab-btn ${
                  statusFilter === tab.id ? "is-active" : ""
                }`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="st-field" style={{ marginBottom: 14 }}>
          <label htmlFor="doc-lab-search">
            Filter Lab Orders by Test Name, Patient, or MRN
          </label>
          <input
            id="doc-lab-search"
            type="search"
            className="st-input"
            placeholder="e.g. Lipid Profile, Complete Blood Count, Aarav"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="st-log-list st-log-scroll" data-testid="doctor-labs-scroll">
          {visibleOrders.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No current lab orders match your selected filter.
            </p>
          ) : (
            visibleOrders.map((lab) => (
              <article
                key={`${lab.patientMrn}-${lab.id}`}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-canvas)",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div className="st-queue-item-top">
                  <div>
                    <span className="mono-code" style={{ fontWeight: 800 }}>
                      {lab.testCode}
                    </span>
                    <strong style={{ marginLeft: 8 }}>{lab.testName}</strong>
                    <span
                      style={{
                        marginLeft: 8,
                        fontSize: "0.8rem",
                        color: "var(--ink-muted)",
                      }}
                    >
                      • {lab.patientName} ({lab.patientMrn})
                    </span>
                  </div>
                  <span className={`st-status-pill ${lab.status}`}>
                    {lab.status.replace(/_/g, " ")}
                  </span>
                </div>

                <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  Ordered {lab.orderedDate} by {lab.orderedBy} • Fee: ₹{lab.fee}
                  {lab.verifiedBy ? ` • Verified by ${lab.verifiedBy} (${lab.verifiedAt})` : ""}
                </p>

                {lab.summary && (
                  <p style={{ fontSize: "0.83rem" }}>{lab.summary}</p>
                )}

                {lab.findings?.length > 0 && (
                  <div className="st-table-wrap">
                    <table className="st-table">
                      <thead>
                        <tr>
                          <th>Metric</th>
                          <th>Result</th>
                          <th>Reference Range</th>
                          <th>Flag</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lab.findings.map((finding) => (
                          <tr key={finding.metric}>
                            <td>{finding.metric}</td>
                            <td>
                              <strong>{finding.value}</strong>
                            </td>
                            <td>{finding.range}</td>
                            <td>
                              <span
                                className={`st-badge ${
                                  finding.flag === "High" ? "EMERGENCY" : "STANDARD"
                                }`}
                              >
                                {finding.flag}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default DoctorOrdersLabsPage;
