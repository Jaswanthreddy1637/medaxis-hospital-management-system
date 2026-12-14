import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import DoctorVitalsCard from "../components/DoctorVitalsCard.jsx";
import { getDoctorPatientRoster } from "../doctorRosterHelpers.js";

function DoctorPatientChartsPage({ mode = "today" }) {
  const location = useLocation();
  const { staffUser, hospitalQueue, patientAccounts } = useHospitalSession();

  const isTodayMode = mode === "today";
  const [scopeFilter, setScopeFilter] = useState(() =>
    isTodayMode ? "MY_TODAY" : "ALL",
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMrn, setSelectedMrn] = useState(
    () => location.state?.patientMrn || null,
  );
  const [chartView, setChartView] = useState("LABS");

  const activeQueueMrns = new Set(hospitalQueue.map((q) => q.patientMrn));
  const myTodayMrns = new Set(
    hospitalQueue
      .filter((q) => q.doctorId === staffUser?.doctorId)
      .map((q) => q.patientMrn),
  );

  const myTodayAccounts = patientAccounts.filter((acc) =>
    myTodayMrns.has(acc.patient.mrn),
  );
  const allTodayAccounts = patientAccounts.filter((acc) =>
    activeQueueMrns.has(acc.patient.mrn),
  );
  const pastOnlyAccounts = patientAccounts.filter(
    (acc) => !activeQueueMrns.has(acc.patient.mrn),
  );
  const rosterAccounts = getDoctorPatientRoster({
    staffUser,
    hospitalQueue,
    patientAccounts,
  });

  const scopeTabs = isTodayMode
    ? [
        { id: "MY_TODAY", label: `My Queue Today (${myTodayAccounts.length})` },
        {
          id: "ALL_TODAY",
          label: `All OPD Today (${allTodayAccounts.length})`,
        },
      ]
    : [
        { id: "ALL", label: `All Patients (${patientAccounts.length})` },
        { id: "PAST", label: `Past Visits Only (${pastOnlyAccounts.length})` },
        { id: "ROSTER", label: `My Care Roster (${rosterAccounts.length})` },
      ];

  const baseList = isTodayMode
    ? scopeFilter === "ALL_TODAY"
      ? allTodayAccounts
      : myTodayAccounts
    : scopeFilter === "PAST"
      ? pastOnlyAccounts
      : scopeFilter === "ROSTER"
        ? rosterAccounts
        : patientAccounts;

  const query = searchTerm.trim().toLowerCase();
  const visibleDirectory = baseList.filter(
    (acc) =>
      !query ||
      acc.patient.fullName.toLowerCase().includes(query) ||
      acc.patient.mrn.toLowerCase().includes(query) ||
      acc.patient.bloodGroup.toLowerCase().includes(query) ||
      acc.patient.allergies.toLowerCase().includes(query),
  );

  const selectedAccount =
    visibleDirectory.find((acc) => acc.patient.mrn === selectedMrn) ||
    (location.state?.patientMrn === selectedMrn
      ? patientAccounts.find((acc) => acc.patient.mrn === selectedMrn)
      : null) ||
    visibleDirectory[0] ||
    null;

  const pastVisits = (selectedAccount?.appointments || []).filter(
    (apt) => apt.status === "COMPLETED",
  );
  const vitalsHistory = selectedAccount?.vitalsHistory || [];
  const labOrders = selectedAccount?.labOrders || [];
  const prescriptions = selectedAccount?.prescriptions || [];

  return (
    <div className="st-charts-split">
      <div className="st-charts-left">
        <section className="st-card">
          <div className="st-card-head">
            <h2>{isTodayMode ? "Today's Visitors" : "Master Patient Index"}</h2>
            <span className="st-kicker">{visibleDirectory.length} Shown</span>
          </div>

          <div className="st-toolbar">
            <div className="st-tab-bar" role="tablist" aria-label="Chart scope">
              {scopeTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={scopeFilter === tab.id}
                  className={`st-tab-btn ${
                    scopeFilter === tab.id ? "is-active" : ""
                  }`}
                  onClick={() => setScopeFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="st-field" style={{ width: "100%" }}>
              <label htmlFor="doc-chart-search">
                Search Name, MRN, or Allergy
              </label>
              <input
                id="doc-chart-search"
                type="search"
                className="st-input"
                placeholder="e.g. Suresh, MRN-2026-0391"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div
            className="st-queue-scroll"
            style={{ maxHeight: 460 }}
            data-testid="doctor-patients-dir"
          >
            {visibleDirectory.length === 0 ? (
              <p style={{ color: "var(--ink-muted)", fontSize: "0.85rem" }}>
                No patient records match this filter or search.
              </p>
            ) : (
              visibleDirectory.map((acc) => {
                const isSelected =
                  selectedAccount?.patient.mrn === acc.patient.mrn;
                const hasAllergy =
                  acc.patient.allergies &&
                  acc.patient.allergies.toLowerCase() !== "none listed";
                const isQueuedToday = activeQueueMrns.has(acc.patient.mrn);

                return (
                  <button
                    key={acc.patient.mrn}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => setSelectedMrn(acc.patient.mrn)}
                  >
                    <div className="st-queue-item-top">
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {acc.patient.mrn}
                      </span>
                      <span
                        className={`st-badge ${
                          isQueuedToday ? "STANDARD" : "PENDING"
                        }`}
                      >
                        {isQueuedToday ? "In Queue Today" : "Past Record"}
                      </span>
                    </div>
                    <div className="st-queue-name">{acc.patient.fullName}</div>
                    <div className="st-queue-meta">
                      <span>
                        {acc.patient.gender} • Blood {acc.patient.bloodGroup}
                      </span>
                      <span>{acc.appointments.length} Visit(s)</span>
                    </div>
                    {hasAllergy && (
                      <div style={{ marginTop: 4 }}>
                        <span className="st-badge EMERGENCY">
                          Allergy: {acc.patient.allergies}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      <div>
        {!selectedAccount ? (
          <section className="st-card">
            <p style={{ color: "var(--ink-muted)" }}>
              Select a patient from the directory to inspect their longitudinal
              chart.
            </p>
          </section>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            <section className="st-card" style={{ padding: "16px 18px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "grid", gap: 4 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <h2 style={{ margin: 0 }}>
                      {selectedAccount.patient.fullName} — Clinical Archive
                    </h2>
                    {selectedAccount.patient.allergies &&
                      selectedAccount.patient.allergies.toLowerCase() !==
                        "none listed" && (
                        <span className="st-badge EMERGENCY">
                          Allergy: {selectedAccount.patient.allergies}
                        </span>
                      )}
                  </div>
                  <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                    <span className="mono-code">
                      {selectedAccount.patient.mrn}
                    </span>{" "}
                    • DOB {selectedAccount.patient.dob} •{" "}
                    {selectedAccount.patient.gender} • Blood{" "}
                    {selectedAccount.patient.bloodGroup} •{" "}
                    {selectedAccount.patient.phone} • Emergency:{" "}
                    {selectedAccount.patient.emergencyContact}
                  </p>
                </div>
              </div>

              <div className="st-tab-bar" role="tablist" aria-label="Chart sections">
                {[
                  { id: "LABS", label: `Labs (${labOrders.length})` },
                  { id: "VISITS", label: `Past Visits (${pastVisits.length})` },
                  { id: "VITALS", label: `Vitals (${vitalsHistory.length})` },
                  {
                    id: "RX",
                    label: `Prescriptions (${prescriptions.length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={chartView === tab.id}
                    className={`st-tab-btn ${
                      chartView === tab.id ? "is-active" : ""
                    }`}
                    onClick={() => setChartView(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </section>

            <div>
              {chartView === "LABS" && (
                <section className="st-card">
                  <div className="st-card-head">
                    <h2>Diagnostic Lab Reports</h2>
                    <span className="st-kicker">
                      {labOrders.length} Panel(s)
                    </span>
                  </div>
                  <div className="st-chart-scroll" style={{ maxHeight: 460 }}>
                    {labOrders.length === 0 ? (
                      <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                        No diagnostic panels recorded.
                      </p>
                    ) : (
                      labOrders.map((lab) => (
                        <article
                          key={lab.id}
                          style={{
                            padding: 12,
                            borderRadius: 10,
                            border: "1px solid var(--border-subtle)",
                            background: "var(--bg-canvas)",
                            display: "grid",
                            gap: 8,
                          }}
                        >
                          <div className="st-queue-item-top">
                            <strong>{lab.testName}</strong>
                            <span className={`st-status-pill ${lab.status}`}>
                              {lab.status.replace(/_/g, " ")}
                            </span>
                          </div>
                          <p style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                            Ordered {lab.orderedDate} by {lab.orderedBy}
                          </p>
                          {lab.findings?.length > 0 && (
                            <div className="st-table-wrap">
                              <table className="st-table">
                                <thead>
                                  <tr>
                                    <th>Metric</th>
                                    <th>Result</th>
                                    <th>Range</th>
                                    <th>Flag</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {lab.findings.map((f) => (
                                    <tr key={f.metric}>
                                      <td>{f.metric}</td>
                                      <td>
                                        <strong>{f.value}</strong>
                                      </td>
                                      <td>{f.range}</td>
                                      <td>
                                        <span
                                          className={`st-badge ${
                                            f.flag === "High"
                                              ? "EMERGENCY"
                                              : "STANDARD"
                                          }`}
                                        >
                                          {f.flag}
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
              )}

              {chartView === "VISITS" && (
                <section className="st-card">
                  <div className="st-card-head">
                    <h2>Past Consultation Summaries</h2>
                    <span className="st-kicker">
                      {pastVisits.length} Visit(s)
                    </span>
                  </div>
                  <div className="st-chart-scroll" style={{ maxHeight: 460 }}>
                    {pastVisits.length === 0 ? (
                      <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                        No completed consultation notes recorded yet.
                      </p>
                    ) : (
                      pastVisits.map((visit) => (
                        <article
                          key={visit.id}
                          style={{
                            padding: 13,
                            borderRadius: 10,
                            border: "1px solid var(--border-subtle)",
                            background: "var(--bg-canvas)",
                            display: "grid",
                            gap: 5,
                          }}
                        >
                          <div className="st-queue-item-top">
                            <strong>
                              {visit.date} — {visit.doctorName}
                            </strong>
                            <span
                              className="mono-code"
                              style={{
                                fontSize: "0.74rem",
                                color: "var(--ink-muted)",
                              }}
                            >
                              {visit.departmentName}
                            </span>
                          </div>
                          <p style={{ fontSize: "0.82rem" }}>
                            <strong>Diagnosis:</strong> {visit.diagnosis}
                          </p>
                          {visit.clinicalNotes && (
                            <p
                              style={{
                                fontSize: "0.79rem",
                                color: "var(--ink-secondary)",
                              }}
                            >
                              {visit.clinicalNotes}
                            </p>
                          )}
                        </article>
                      ))
                    )}
                  </div>
                </section>
              )}

              {chartView === "VITALS" && (
                <section className="st-card">
                  <div className="st-card-head">
                    <h2>Triage Vitals History</h2>
                    <span className="st-kicker">
                      {vitalsHistory.length} Sheet(s)
                    </span>
                  </div>
                  <div className="st-chart-scroll" style={{ maxHeight: 460 }}>
                    {vitalsHistory.length === 0 ? (
                      <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                        No vital sheets logged yet.
                      </p>
                    ) : (
                      vitalsHistory.map((vit) => (
                        <DoctorVitalsCard key={vit.id} vitals={vit} />
                      ))
                    )}
                  </div>
                </section>
              )}

              {chartView === "RX" && (
                <section className="st-card">
                  <div className="st-card-head">
                    <h2>Prescriptions History</h2>
                    <span className="st-kicker">
                      {prescriptions.length} Rx
                    </span>
                  </div>
                  <div className="st-chart-scroll" style={{ maxHeight: 460 }}>
                    {prescriptions.length === 0 ? (
                      <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                        No prescriptions on file.
                      </p>
                    ) : (
                      prescriptions.map((rx) => (
                        <article
                          key={rx.id}
                          style={{
                            padding: 12,
                            borderRadius: 10,
                            border: "1px solid var(--border-subtle)",
                            background: "var(--bg-canvas)",
                            display: "grid",
                            gap: 6,
                          }}
                        >
                          <div className="st-queue-item-top">
                            <strong>{rx.diagnosis}</strong>
                            <span className="st-badge STANDARD">
                              {rx.status}
                            </span>
                          </div>
                          <p style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                            Issued {rx.issuedDate} • {rx.doctorName}
                          </p>
                          <p style={{ fontSize: "0.8rem" }}>
                            {rx.items
                              .map((m) => `${m.name} (${m.frequency})`)
                              .join(" • ")}
                          </p>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DoctorPatientChartsPage;
