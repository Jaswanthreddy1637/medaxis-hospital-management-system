import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  buildAuditCsvContent,
  buildUnifiedHospitalAuditLog,
  downloadCsvFile,
} from "../adminUtils.js";

const MODULE_TABS = [
  "ALL",
  "Admin Governance",
  "Nurse Triage",
  "Doctor Consults",
  "Diagnostics Lab",
  "Pharmacy",
];

function AdminAuditLogPage() {
  const { triageLog, doctorConsultations, patientAccounts, adminAuditLog } =
    useHospitalSession();

  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [banner, setBanner] = useState(null);

  const allEntries = buildUnifiedHospitalAuditLog({
    triageLog,
    doctorConsultations,
    patientAccounts,
    adminAuditLog,
  });

  const query = searchQuery.trim().toLowerCase();
  const visibleEntries = allEntries
    .filter((entry) => moduleFilter === "ALL" || entry.module === moduleFilter)
    .filter(
      (entry) =>
        !query ||
        entry.title.toLowerCase().includes(query) ||
        entry.detail.toLowerCase().includes(query) ||
        entry.actor.toLowerCase().includes(query) ||
        entry.module.toLowerCase().includes(query),
    );

  function handleExportCsv() {
    const csvContent = buildAuditCsvContent(visibleEntries);
    downloadCsvFile({
      filename: "medaxis-operations-audit.csv",
      content: csvContent,
    });
    setBanner(`Exported ${visibleEntries.length} audit timeline record(s) to CSV.`);
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      {banner && (
        <div className="st-banner-success" role="status">
          <i className="fa-solid fa-circle-check" />
          <span>{banner}</span>
        </div>
      )}

      <div className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div
            className="st-tab-bar"
            role="tablist"
            aria-label="Filter operations audit log"
          >
            {MODULE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={moduleFilter === tab}
                className={`st-tab-btn ${moduleFilter === tab ? "is-active" : ""}`}
                onClick={() => setModuleFilter(tab)}
              >
                {tab === "ALL" ? `All Activity (${allEntries.length})` : tab}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="search"
              className="st-input"
              style={{ maxWidth: "260px" }}
              placeholder="Search actor, patient, action..."
              aria-label="Search hospital activity log"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className="st-btn"
              onClick={handleExportCsv}
            >
              <i className="fa-solid fa-file-csv" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="st-log-list st-log-scroll" data-testid="admin-audit-list">
          {visibleEntries.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              No hospital operations match the selected module or query.
            </p>
          ) : (
            visibleEntries.map((entry) => (
              <article key={entry.id} className="st-routing-card">
                <div className="st-card-head">
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                    <span className="st-kicker">{entry.module}</span>
                    <span className={`st-badge ${entry.tone}`}>{entry.actor}</span>
                  </div>
                  <span className="mono-code" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                    {entry.timestamp}
                  </span>
                </div>
                <strong style={{ display: "block", marginTop: "6px" }}>
                  {entry.title}
                </strong>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.84rem",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {entry.detail}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminAuditLogPage;
