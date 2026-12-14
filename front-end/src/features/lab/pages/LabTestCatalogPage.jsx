import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  LAB_TEST_CATALOG,
  getDefaultLabFindings,
} from "../../shared/hospitalSessionHelpers.js";

function LabTestCatalogPage() {
  const { patientAccounts } = useHospitalSession();

  const allOrders = patientAccounts.flatMap((acc) => acc.labOrders || []);

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div className="st-card-head">
          <div>
            <h2>Hospital Diagnostic &amp; Imaging Schedule</h2>
            <p style={{ margin: "2px 0 0", color: "var(--ink-muted)", fontSize: "0.86rem" }}>
              Standardized fee schedule billed at Front Desk Reception prior to
              sample collection or radiology imaging.
            </p>
          </div>
          <span className="st-kicker">{LAB_TEST_CATALOG.length} Active Panels</span>
        </div>

        <div className="st-doc-avail-grid">
          {LAB_TEST_CATALOG.map((test) => {
            const matching = allOrders.filter(
              (item) => item.testCode === test.code,
            );
            const unpaid = matching.filter(
              (item) => !item.isPaid || item.status === "AWAITING_PAYMENT",
            ).length;
            const active = matching.filter(
              (item) =>
                item.status === "READY_FOR_SAMPLE" ||
                item.status === "SAMPLE_COLLECTED",
            ).length;
            const verified = matching.filter(
              (item) => item.status === "REPORT_READY",
            ).length;
            const templateRows = getDefaultLabFindings(test.code);

            return (
              <div
                key={test.code}
                className="st-card"
                style={{
                  background: "var(--bg-canvas)",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <div className="st-card-head">
                  <div>
                    <span className="st-kicker">
                      {test.code} • {test.sampleType}
                    </span>
                    <h3 style={{ margin: "4px 0 0", fontSize: "1rem" }}>
                      {test.name}
                    </h3>
                  </div>
                  <strong style={{ fontSize: "1rem", color: "var(--brand-primary)" }}>
                    ₹{test.fee}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    fontSize: "0.78rem",
                  }}
                >
                  <span className="st-status-pill READY_FOR_SAMPLE">
                    In Pipeline: {active}
                  </span>
                  <span className="st-status-pill AWAITING_PAYMENT">
                    Unpaid: {unpaid}
                  </span>
                  <span className="st-status-pill REPORT_READY">
                    Verified: {verified}
                  </span>
                </div>

                <div style={{ display: "grid", gap: "4px", fontSize: "0.82rem" }}>
                  <strong style={{ color: "var(--ink-muted)" }}>
                    Standard Biomarker / Parameter Panel:
                  </strong>
                  {templateRows.map((param) => (
                    <div
                      key={`${test.code}-${param.metric}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "8px",
                        borderBottom: "1px dashed var(--border-subtle)",
                        paddingBottom: "3px",
                      }}
                    >
                      <span>{param.metric}</span>
                      <span style={{ color: "var(--ink-muted)" }}>
                        {param.range}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default LabTestCatalogPage;
