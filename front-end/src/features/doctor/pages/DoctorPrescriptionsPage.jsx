import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { getDoctorPatientRoster } from "../doctorRosterHelpers.js";

function DoctorPrescriptionsPage() {
  const { staffUser, hospitalQueue, patientAccounts } = useHospitalSession();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const rosterAccounts = getDoctorPatientRoster({
    staffUser,
    hospitalQueue,
    patientAccounts,
  });

  const allPrescriptions = rosterAccounts.flatMap((acc) =>
    acc.prescriptions
      .filter((rx) => rx.doctorName === staffUser?.name)
      .map((rx) => ({
        ...rx,
        patientName: acc.patient.fullName,
        patientMrn: acc.patient.mrn,
      })),
  );

  const query = searchTerm.trim().toLowerCase();
  const visiblePrescriptions = allPrescriptions
    .filter((rx) => {
      const remaining = Math.max(rx.maxRefills - rx.refillsUsed, 0);
      const matchesFilter =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && rx.status === "ACTIVE") ||
        (statusFilter === "EXHAUSTED" && remaining === 0);

      const matchesSearch =
        !query ||
        rx.patientName.toLowerCase().includes(query) ||
        rx.patientMrn.toLowerCase().includes(query) ||
        rx.diagnosis.toLowerCase().includes(query) ||
        rx.items.some((m) => m.name.toLowerCase().includes(query));

      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate));

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Issued Prescriptions &amp; Refill Monitor</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Read-only monitor of digital prescriptions issued during Active
              Consultation and remaining refill limits.
            </p>
          </div>

          <div className="st-tab-bar">
            {[
              { id: "ALL", label: `All (${allPrescriptions.length})` },
              {
                id: "ACTIVE",
                label: `Active (${allPrescriptions.filter((r) => r.status === "ACTIVE").length})`,
              },
              {
                id: "EXHAUSTED",
                label: `0 Refills Left (${allPrescriptions.filter((r) => Math.max(r.maxRefills - r.refillsUsed, 0) === 0).length})`,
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
          <label htmlFor="rx-registry-search">
            Search Prescriptions by Patient, Medicine, or Diagnosis
          </label>
          <input
            id="rx-registry-search"
            type="search"
            className="st-input"
            placeholder="e.g. Amlodipine, Suresh Nair, Hypertension"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="st-log-list st-log-scroll" data-testid="doctor-rx-scroll">
          {visiblePrescriptions.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No prescriptions match this search or filter.
            </p>
          ) : (
            visiblePrescriptions.map((rx) => {
              const remaining = Math.max(rx.maxRefills - rx.refillsUsed, 0);
              return (
                <article
                  key={`${rx.patientMrn}-${rx.id}`}
                  style={{
                    padding: 15,
                    borderRadius: 12,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-canvas)",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div className="st-queue-item-top">
                    <div>
                      <strong>{rx.diagnosis}</strong>
                      <span
                        style={{
                          marginLeft: 8,
                          fontSize: "0.8rem",
                          color: "var(--ink-muted)",
                        }}
                      >
                        • {rx.patientName} ({rx.patientMrn})
                      </span>
                    </div>
                    <span
                      className={`st-badge ${
                        remaining > 0 ? "FOLLOW_UP" : "STANDARD"
                      }`}
                    >
                      {remaining > 0
                        ? `${remaining}/${rx.maxRefills} Refills Left`
                        : "No Refills Left"}
                    </span>
                  </div>

                  <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    Issued {rx.issuedDate} • Valid until {rx.validUntil} •{" "}
                    {rx.doctorName}
                  </p>

                  <div className="st-table-wrap">
                    <table className="st-table">
                      <thead>
                        <tr>
                          <th>Medicine</th>
                          <th>Dosage</th>
                          <th>Schedule</th>
                          <th>Duration</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rx.items.map((med) => (
                          <tr key={med.name}>
                            <td>
                              <strong>{med.name}</strong>
                            </td>
                            <td>{med.dosage}</td>
                            <td>{med.frequency}</td>
                            <td>{med.duration}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

export default DoctorPrescriptionsPage;
