import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

function PrintDocumentModal({ documentData, onClose }) {
  const { patient } = useHospitalSession();
  if (!documentData) return null;
  const activePatient = documentData.patient || patient;

  return (
    <div className="mx-modal-overlay" role="dialog" aria-modal="true">
      <div className="mx-modal-card is-wide">
        <div className="mx-modal-accent-bar no-print"></div>
        <button
          type="button"
          className="mx-modal-close no-print"
          onClick={onClose}
          aria-label="Close print preview"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>

        <div className="mx-modal-inner">
          <div className="print-sheet">
            <div className="print-sheet-header">
              <div>
                <span className="pt-kicker">MedAxis General Hospital</span>
                <h3 style={{ fontSize: "1.2rem" }}>{documentData.title}</h3>
                <p style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Official Hospital Copy • Verified Receipt / Record
                </p>
              </div>
              <div style={{ textAlign: "right", fontSize: "0.78rem" }}>
                <strong className="mono-code">{activePatient.mrn}</strong>
                <div>{activePatient.fullName}</div>
                <div style={{ color: "#64748b" }}>{activePatient.phone}</div>
              </div>
            </div>

            {documentData.type === "lab" && (
              <div>
                <p style={{ fontSize: "0.84rem", marginBottom: 12 }}>
                  <strong>Ordered By:</strong> {documentData.payload.orderedBy}{" "}
                  • <strong>Verified:</strong>{" "}
                  {documentData.payload.verifiedAt}
                </p>
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <thead>
                      <tr>
                        <th>Parameter</th>
                        <th>Result</th>
                        <th>Reference Range</th>
                        <th>Flag</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documentData.payload.findings.map((row) => (
                        <tr key={row.metric}>
                          <td>{row.metric}</td>
                          <td className="mono-code">{row.value}</td>
                          <td>{row.range}</td>
                          <td>
                            <span className={`pt-badge ${row.flag}`}>
                              {row.flag}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p style={{ marginTop: 12, fontSize: "0.84rem" }}>
                  <strong>Clinical Note:</strong> {documentData.payload.summary}
                </p>
              </div>
            )}

            {documentData.type === "prescription" && (
              <div>
                <p style={{ fontSize: "0.84rem", marginBottom: 12 }}>
                  <strong>Prescribing Doctor:</strong>{" "}
                  {documentData.payload.doctorName} (
                  {documentData.payload.department}) •{" "}
                  <strong>Valid Until:</strong>{" "}
                  {documentData.payload.validUntil}
                </p>
                <p style={{ fontSize: "0.84rem", marginBottom: 12 }}>
                  <strong>Allergies on Record:</strong> {activePatient.allergies}
                </p>
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Dosage</th>
                        <th>Schedule</th>
                        <th>Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documentData.payload.items.map((med) => (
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
                <p style={{ marginTop: 12, fontSize: "0.8rem", color: "#475569" }}>
                  Refills Remaining:{" "}
                  <strong>
                    {documentData.payload.maxRefills -
                      documentData.payload.refillsUsed}{" "}
                    of {documentData.payload.maxRefills}
                  </strong>
                </p>
              </div>
            )}

            {documentData.type === "receipt" && (
              <div>
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <tbody>
                      <tr>
                        <th>Receipt No.</th>
                        <td className="mono-code">{documentData.payload.id}</td>
                      </tr>
                      <tr>
                        <th>Date</th>
                        <td>{documentData.payload.date}</td>
                      </tr>
                      <tr>
                        <th>Service</th>
                        <td>{documentData.payload.description}</td>
                      </tr>
                      <tr>
                        <th>Payment Counter</th>
                        <td>{documentData.payload.counter}</td>
                      </tr>
                      <tr>
                        <th>Amount Paid</th>
                        <td className="mono-code">
                          <strong>₹{documentData.payload.amount}</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {documentData.type === "token" && (
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 12,
                    padding: "12px 14px",
                    marginBottom: 14,
                    borderRadius: 10,
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                  }}
                >
                  <div>
                    <span className="pt-kicker">OPD Queue Token</span>
                    <div
                      className="mono-code"
                      style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0369a1" }}
                    >
                      {documentData.payload.token}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className={`pt-badge ${documentData.payload.priority || "STANDARD"}`}>
                      {documentData.payload.priority || "STANDARD"}
                    </span>
                    <div style={{ fontSize: "0.8rem", marginTop: 4, color: "#475569" }}>
                      Checked In: {documentData.payload.checkedInAt || "Today"}
                    </div>
                  </div>
                </div>
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <tbody>
                      <tr>
                        <th>Department</th>
                        <td>{documentData.payload.departmentName}</td>
                      </tr>
                      <tr>
                        <th>Assigned Doctor</th>
                        <td>{documentData.payload.doctorName}</td>
                      </tr>
                      <tr>
                        <th>Consultation Room</th>
                        <td>{documentData.payload.room}</td>
                      </tr>
                      <tr>
                        <th>Next Desk / Stage</th>
                        <td>{documentData.payload.stage}</td>
                      </tr>
                      {documentData.payload.waitMinutes !== undefined && (
                        <tr>
                          <th>Estimated Wait</th>
                          <td>
                            ~{documentData.payload.waitMinutes} mins
                            {documentData.payload.expectedCallTime
                              ? ` (Target ~${documentData.payload.expectedCallTime})`
                              : ""}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {documentData.type === "specimen_label" && (
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 12,
                    padding: "12px 14px",
                    marginBottom: 14,
                    borderRadius: 10,
                    background: "#f0f9ff",
                    border: "1px dashed #0284c7",
                  }}
                >
                  <div>
                    <span className="pt-kicker">Specimen Barcode ID</span>
                    <div
                      className="mono-code"
                      style={{
                        fontSize: "1.45rem",
                        fontWeight: 800,
                        color: "#0369a1",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {documentData.payload.sampleBarcode}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="pt-badge STANDARD">
                      {documentData.payload.testCode}
                    </span>
                    <div
                      style={{
                        fontSize: "0.8rem",
                        marginTop: 4,
                        fontWeight: 700,
                        color: "#0f172a",
                      }}
                    >
                      {documentData.payload.sampleType}
                    </div>
                  </div>
                </div>
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <tbody>
                      <tr>
                        <th>Diagnostic Panel</th>
                        <td>{documentData.payload.testName}</td>
                      </tr>
                      <tr>
                        <th>Sample / Tube Modality</th>
                        <td>{documentData.payload.sampleType}</td>
                      </tr>
                      <tr>
                        <th>Ordered Physician</th>
                        <td>{documentData.payload.orderedBy}</td>
                      </tr>
                      <tr>
                        <th>Collected By</th>
                        <td>
                          {documentData.payload.sampleCollectedBy ||
                            "Diagnostic Lab Desk"}
                        </td>
                      </tr>
                      <tr>
                        <th>Collection Timestamp</th>
                        <td>
                          {documentData.payload.sampleCollectedAt ||
                            documentData.payload.orderedDate}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {documentData.type === "admin_audit" && (
              <div>
                <p style={{ fontSize: "0.84rem", marginBottom: 12 }}>
                  <strong>Generated By:</strong>{" "}
                  {documentData.payload.generatedBy} •{" "}
                  <strong>Scope:</strong>{" "}
                  {documentData.payload.scopeLabel || "All Clinical Wings"}
                </p>
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <thead>
                      <tr>
                        <th>Revenue &amp; Counter Stream</th>
                        <th>Collected (₹)</th>
                        <th>Pending Due (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(documentData.payload.rows || []).map((row) => (
                        <tr key={row.label}>
                          <td>
                            <strong>{row.label}</strong>
                          </td>
                          <td className="mono-code">₹{row.collected}</td>
                          <td className="mono-code">₹{row.unpaid}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p style={{ marginTop: 12, fontSize: "0.84rem" }}>
                  <strong>Payment Method Split:</strong>{" "}
                  {documentData.payload.methodSplit}
                </p>
              </div>
            )}
          </div>

          <div
            className="mx-modal-actions no-print"
            style={{ marginTop: 16, justifyContent: "flex-end" }}
          >
            <button type="button" className="pt-btn" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="pt-btn pt-btn-primary"
              onClick={() => window.print()}
            >
              <i className="fa-solid fa-print"></i>
              Print Paper Copy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PrintDocumentModal;
