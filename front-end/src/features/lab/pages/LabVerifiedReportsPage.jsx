import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import { buildLabWorklist, matchesLabSearch } from "../labPortalUtils.js";

function LabVerifiedReportsPage() {
  const { patientAccounts, hospitalQueue } = useHospitalSession();
  const [filterMode, setFilterMode] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [printDoc, setPrintDoc] = useState(null);

  const verifiedItems = buildLabWorklist(patientAccounts, hospitalQueue)
    .filter((item) => item.lab.status === "REPORT_READY")
    .filter((item) => (filterMode === "FLAGGED" ? item.hasAbnormalFlag : true))
    .filter((item) => matchesLabSearch(item, searchQuery));

  const flaggedTotal = buildLabWorklist(patientAccounts, hospitalQueue).filter(
    (item) => item.lab.status === "REPORT_READY" && item.hasAbnormalFlag,
  ).length;

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div className="st-tab-bar" role="tablist" aria-label="Verified Report Filters">
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "ALL"}
              className={`st-tab-btn ${filterMode === "ALL" ? "is-active" : ""}`}
              onClick={() => setFilterMode("ALL")}
            >
              All Verified
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "FLAGGED"}
              className={`st-tab-btn ${filterMode === "FLAGGED" ? "is-active" : ""}`}
              onClick={() => setFilterMode("FLAGGED")}
            >
              Flagged Findings ({flaggedTotal})
            </button>
          </div>

          <input
            type="search"
            className="st-input"
            style={{ maxWidth: "300px" }}
            placeholder="Search patient, MRN, test, doctor..."
            aria-label="Search verified lab reports"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {verifiedItems.length === 0 ? (
          <p style={{ color: "var(--ink-muted)", margin: "12px 0" }}>
            No verified lab reports match your filter.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "14px" }}>
            {verifiedItems.map((item) => {
              const { patient, lab } = item;
              return (
                <article
                  key={item.key}
                  className="st-card"
                  style={{
                    background: "var(--bg-canvas)",
                    display: "grid",
                    gap: "12px",
                  }}
                >
                  <div className="st-card-head">
                    <div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                        <span className="st-kicker">
                          {lab.testCode} • {item.sampleType} • {patient.mrn}
                        </span>
                        <span className="st-status-pill REPORT_READY">
                          Report Verified
                        </span>
                        {lab.sampleBarcode && (
                          <span className="st-barcode-chip">
                            {lab.sampleBarcode}
                          </span>
                        )}
                      </div>
                      <h3 style={{ margin: "6px 0 2px" }}>
                        {patient.fullName} — {lab.testName}
                      </h3>
                      <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                        Ordered by {lab.orderedBy} • Verified{" "}
                        {lab.verifiedAt || lab.orderedDate} by{" "}
                        {lab.verifiedBy || "Diagnostics Lab"}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="st-btn st-btn-primary"
                      onClick={() =>
                        setPrintDoc({
                          type: "lab",
                          title: `Lab Report — ${lab.testName}`,
                          patient,
                          payload: lab,
                        })
                      }
                    >
                      <i className="fa-solid fa-print" />
                      Print Paper Lab Report
                    </button>
                  </div>

                  {Array.isArray(lab.findings) && lab.findings.length > 0 && (
                    <div className="st-table-wrap">
                      <table className="st-table">
                        <thead>
                          <tr>
                            <th>Biomarker / Parameter</th>
                            <th>Measured Value</th>
                            <th>Reference Range</th>
                            <th>Flag</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lab.findings.map((row, idx) => (
                            <tr key={`${item.key}-f-${idx}`}>
                              <td>
                                <strong>{row.metric}</strong>
                              </td>
                              <td>{row.value}</td>
                              <td style={{ color: "var(--ink-muted)" }}>
                                {row.range}
                              </td>
                              <td>
                                <span className={`st-flag-pill ${row.flag}`}>
                                  {row.flag}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <p style={{ margin: 0, fontSize: "0.88rem" }}>
                    <strong>Diagnostic Summary:</strong> {lab.summary}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <PrintDocumentModal
        documentData={printDoc}
        onClose={() => setPrintDoc(null)}
      />
    </div>
  );
}

export default LabVerifiedReportsPage;
