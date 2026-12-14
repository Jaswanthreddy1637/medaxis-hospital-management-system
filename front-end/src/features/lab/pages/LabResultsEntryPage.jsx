import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  MIN_BOOKING_DATE,
  getDefaultLabFindings,
} from "../../shared/hospitalSessionHelpers.js";
import {
  LAB_IMPRESSION_PRESETS,
  REJECTION_REASONS,
  buildLabWorklist,
  buildSpecimenLabelDoc,
  formatLabStatusLabel,
  getLabBenchName,
  matchesLabSearch,
} from "../labPortalUtils.js";

function LabResultsEntryPage() {
  const {
    patientAccounts,
    hospitalQueue,
    verifyAndPublishLabReport,
    rejectLabSampleForRecollection,
  } = useHospitalSession();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [findings, setFindings] = useState([]);
  const [summary, setSummary] = useState("");
  const [abnormalConfirmed, setAbnormalConfirmed] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionReason, setRejectionReason] = useState(REJECTION_REASONS[0]);
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [banner, setBanner] = useState(null);
  const [printLabelDoc, setPrintLabelDoc] = useState(null);

  const worklist = buildLabWorklist(patientAccounts, hospitalQueue);
  const collectedItems = worklist.filter(
    (item) =>
      item.lab.status === "SAMPLE_COLLECTED" &&
      matchesLabSearch(item, searchQuery),
  );
  const waitingSampleCount = worklist.filter(
    (item) => item.lab.status === "READY_FOR_SAMPLE",
  ).length;
  const verifiedItems = worklist.filter(
    (item) => item.lab.status === "REPORT_READY",
  );
  const verifiedTodayCount = verifiedItems.filter(
    (item) => item.lab.orderedDate >= MIN_BOOKING_DATE,
  ).length;
  const flaggedVerifiedCount = verifiedItems.filter(
    (item) => item.hasAbnormalFlag,
  ).length;

  const activeItem =
    collectedItems.find((item) => item.key === selectedKey) ||
    collectedItems[0] ||
    null;
  const activeKey = activeItem?.key || "";
  const activeTestCode = activeItem?.lab?.testCode || "";

  useEffect(() => {
    if (!activeKey) {
      setFindings([]);
      setSummary("");
      setAbnormalConfirmed(false);
      setShowRejectBox(false);
      setRejectionNotes("");
      return;
    }
    setFindings(getDefaultLabFindings(activeTestCode));
    setSummary("");
    setAbnormalConfirmed(false);
    setShowRejectBox(false);
    setRejectionNotes("");
  }, [activeKey, activeTestCode]);

  const abnormalRows = findings.filter(
    (row) => row.flag === "High" || row.flag === "Low",
  );
  const hasAbnormalRows = abnormalRows.length > 0;

  function handleFindingChange(index, field, value) {
    if (field === "flag") {
      setAbnormalConfirmed(false);
    }
    setFindings((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row,
      ),
    );
  }

  function handleAddRow() {
    setFindings((prev) => [
      ...prev,
      {
        metric: "",
        value: "",
        range: "Clinical reference",
        flag: "Normal",
      },
    ]);
  }

  function handleRemoveRow(index) {
    setAbnormalConfirmed(false);
    setFindings((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleResetTemplate() {
    if (!activeItem) return;
    setFindings(getDefaultLabFindings(activeItem.lab.testCode));
    setAbnormalConfirmed(false);
  }

  function handleApplyPreset(text) {
    setSummary(text);
  }

  function handlePublish(e) {
    e.preventDefault();
    if (!activeItem) return;

    if (hasAbnormalRows && !abnormalConfirmed) {
      setBanner({
        type: "error",
        text: "Confirm out-of-range biomarker values below before releasing this report to Doctor & Patient portals.",
      });
      return;
    }

    const result = verifyAndPublishLabReport({
      patientMrn: activeItem.patient.mrn,
      labId: activeItem.lab.id,
      findings,
      summary,
    });

    if (!result.ok) {
      setBanner({ type: "error", text: result.error });
      return;
    }

    setSelectedKey("");
    setAbnormalConfirmed(false);
    setBanner({
      type: "success",
      text: `Report verified & published for ${result.patientName} (${result.testCode} — ${result.testName}) at ${result.verifiedAt}. Now live in Doctor Workspace and Patient Portal.`,
      showVerifiedLink: true,
    });
  }

  function handleRejectSpecimen() {
    if (!activeItem) return;

    const res = rejectLabSampleForRecollection({
      patientMrn: activeItem.patient.mrn,
      labId: activeItem.lab.id,
      rejectionReason,
      notes: rejectionNotes,
    });

    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }

    setSelectedKey("");
    setShowRejectBox(false);
    setRejectionNotes("");
    setBanner({
      type: "success",
      text: `Specimen rejected for ${res.patientName} (${res.testCode} — ${res.rejectionReason}). Returned to Sample Collection for free recollection.`,
      showCollectionLink: true,
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Specimens In Analysis</span>
          <strong className="st-kpi-value">{collectedItems.length}</strong>
          <span className="st-kpi-sub">
            Barcoded &amp; ready for result entry
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Waiting Collection</span>
          <strong className="st-kpi-value">{waitingSampleCount}</strong>
          <span className="st-kpi-sub">
            Paid orders queued at Sample Collection
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Verified Reports</span>
          <strong className="st-kpi-value">{verifiedItems.length}</strong>
          <span className="st-kpi-sub">
            {verifiedTodayCount} from today ({MIN_BOOKING_DATE})
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Flagged Alerts</span>
          <strong className="st-kpi-value">{flaggedVerifiedCount}</strong>
          <span className="st-kpi-sub">
            Published panels with High/Low flags
          </span>
        </div>
      </div>

      {banner && (
        <div
          className={
            banner.type === "error"
              ? "st-locked-banner"
              : "st-banner-success"
          }
          role="status"
          style={{ flexWrap: "wrap" }}
        >
          <i
            className={
              banner.type === "error"
                ? "fa-solid fa-triangle-exclamation"
                : "fa-solid fa-circle-check"
            }
          />
          <div style={{ flex: 1, minWidth: "220px" }}>{banner.text}</div>
          {banner.showVerifiedLink && (
            <Link to="/lab/verified" className="st-btn st-btn-primary">
              View Verified Reports
            </Link>
          )}
          {banner.showCollectionLink && (
            <Link to="/lab" className="st-btn st-btn-primary">
              Open Sample Collection Queue
            </Link>
          )}
        </div>
      )}

      <div className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: "1.02rem" }}>
              Barcoded Specimens Awaiting Result Verification
            </h2>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "0.84rem",
                color: "var(--ink-muted)",
              }}
            >
              Select a barcoded specimen to enter analyzer readings, apply
              clinical remarks, or return unusable specimens for free
              recollection.
            </p>
          </div>
          <input
            type="search"
            className="st-input"
            style={{ maxWidth: "290px" }}
            placeholder="Search barcode, MRN, patient, specimen..."
            aria-label="Search collected lab specimens"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="st-triage-split">
          <div className="st-queue-scroll" data-testid="lab-analysis-list">
            {collectedItems.length === 0 ? (
              <div
                style={{
                  padding: "24px",
                  textAlign: "center",
                  color: "var(--ink-muted)",
                  border: "1px dashed var(--border-subtle)",
                  borderRadius: "12px",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <span>
                  No collected specimens are currently awaiting result entry.
                </span>
                <div>
                  <Link to="/lab" className="st-btn">
                    Check Sample Collection Queue
                  </Link>
                </div>
              </div>
            ) : (
              collectedItems.map((item) => {
                const isSelected = activeItem?.key === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => setSelectedKey(item.key)}
                  >
                    <div className="st-queue-item-top">
                      <span className="st-barcode-chip">
                        {item.lab.sampleBarcode || "BARCODE PENDING"}
                      </span>
                      <span className={`st-status-pill ${item.lab.status}`}>
                        {formatLabStatusLabel(item.lab.status)}
                      </span>
                    </div>
                    <h3>{item.patient.fullName}</h3>
                    <div className="st-queue-item-meta">
                      <span>
                        {item.lab.testCode} • {item.lab.testName}
                      </span>
                      <span
                        style={{
                          color: "var(--brand-primary)",
                          fontWeight: 600,
                        }}
                      >
                        {item.sampleType} • {getLabBenchName(item.lab.testCode)}
                      </span>
                      <span>
                        {item.patient.mrn} • Collected{" "}
                        {item.lab.sampleCollectedAt || item.lab.orderedDate}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="st-card" style={{ alignSelf: "start" }}>
            {!activeItem ? (
              <p style={{ color: "var(--ink-muted)", margin: 0 }}>
                Select a barcoded specimen on the left to enter diagnostic
                findings and publish the verified report.
              </p>
            ) : (
              <form
                onSubmit={handlePublish}
                style={{ display: "grid", gap: "14px" }}
              >
                <div className="st-card-head">
                  <div>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="st-barcode-chip">
                        {activeItem.lab.sampleBarcode}
                      </span>
                      <span className="st-kicker">
                        {activeItem.lab.testCode} • {activeItem.sampleType} •{" "}
                        {activeItem.patient.mrn}
                      </span>
                      {["EMERGENCY", "URGENT"].includes(activeItem.priority) && (
                        <span className={`st-badge ${activeItem.priority}`}>
                          {activeItem.priority}
                        </span>
                      )}
                    </div>
                    <h2 style={{ marginTop: "6px" }}>
                      {activeItem.patient.fullName} — {activeItem.lab.testName}
                    </h2>
                    <p
                      style={{
                        margin: "2px 0 0",
                        color: "var(--ink-muted)",
                        fontSize: "0.84rem",
                      }}
                    >
                      {activeItem.patient.age} yrs • {activeItem.patient.gender} •
                      Blood Group {activeItem.patient.bloodGroup} • Ordered by{" "}
                      {activeItem.lab.orderedBy} ({activeItem.lab.orderedDate})
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="st-btn"
                      onClick={() =>
                        setPrintLabelDoc(
                          buildSpecimenLabelDoc({
                            patient: activeItem.patient,
                            lab: activeItem.lab,
                            sampleType: activeItem.sampleType,
                          }),
                        )
                      }
                    >
                      <i className="fa-solid fa-print" />
                      Print Sample Label
                    </button>
                    <button
                      type="button"
                      className="st-btn"
                      onClick={handleResetTemplate}
                    >
                      Reset Template
                    </button>
                    <button
                      type="button"
                      className="st-btn"
                      onClick={handleAddRow}
                    >
                      + Add Parameter
                    </button>
                  </div>
                </div>

                {activeItem.patient.allergies &&
                  activeItem.patient.allergies !== "None reported" &&
                  activeItem.patient.allergies !== "None listed" && (
                    <div className="st-allergy-banner">
                      <i className="fa-solid fa-triangle-exclamation" />
                      <span>
                        Recorded Allergy Alert: {activeItem.patient.allergies}
                      </span>
                    </div>
                  )}

                <div className="st-vitals-strip">
                  <div className="st-vital-chip">
                    <span>Specimen / Modality</span>
                    <strong>{activeItem.sampleType}</strong>
                  </div>
                  <div className="st-vital-chip">
                    <span>Diagnostic Bench</span>
                    <strong>{getLabBenchName(activeItem.lab.testCode)}</strong>
                  </div>
                  <div className="st-vital-chip">
                    <span>Collected By</span>
                    <strong>
                      {activeItem.lab.sampleCollectedBy || "Lab Tech Desk"}
                    </strong>
                  </div>
                  <div className="st-vital-chip">
                    <span>Collection Time</span>
                    <strong>
                      {activeItem.lab.sampleCollectedAt ||
                        activeItem.lab.orderedDate}
                    </strong>
                  </div>
                </div>

                {activeItem.lab.summary && (
                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: "0.83rem",
                      color: "var(--ink-secondary)",
                    }}
                  >
                    <strong>Specimen Log Note:</strong> {activeItem.lab.summary}
                  </div>
                )}

                <div className="st-finding-editor-list">
                  {findings.map((row, idx) => (
                    <div
                      key={`${activeItem.key}-finding-${idx}`}
                      className="st-finding-editor-row"
                    >
                      <div className="st-field">
                        <label htmlFor={`metric-${idx}`}>Parameter</label>
                        <input
                          id={`metric-${idx}`}
                          aria-label={`Parameter ${idx + 1}`}
                          type="text"
                          className="st-input"
                          value={row.metric}
                          onChange={(e) =>
                            handleFindingChange(idx, "metric", e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="st-field">
                        <label htmlFor={`value-${idx}`}>Measured Value</label>
                        <input
                          id={`value-${idx}`}
                          aria-label={`Measured Value ${idx + 1}`}
                          type="text"
                          className="st-input"
                          value={row.value}
                          onChange={(e) =>
                            handleFindingChange(idx, "value", e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="st-field">
                        <label htmlFor={`range-${idx}`}>Reference Range</label>
                        <input
                          id={`range-${idx}`}
                          aria-label={`Reference Range ${idx + 1}`}
                          type="text"
                          className="st-input"
                          value={row.range}
                          onChange={(e) =>
                            handleFindingChange(idx, "range", e.target.value)
                          }
                        />
                      </div>

                      <div className="st-field">
                        <label htmlFor={`flag-${idx}`}>Flag</label>
                        <select
                          id={`flag-${idx}`}
                          aria-label={`Flag ${idx + 1}`}
                          className="st-input"
                          value={row.flag}
                          onChange={(e) =>
                            handleFindingChange(idx, "flag", e.target.value)
                          }
                        >
                          <option value="Normal">Normal</option>
                          <option value="High">High</option>
                          <option value="Low">Low</option>
                        </select>
                      </div>

                      {findings.length > 1 && (
                        <button
                          type="button"
                          className="st-btn st-btn-danger"
                          aria-label={`Remove parameter ${idx + 1}`}
                          onClick={() => handleRemoveRow(idx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {hasAbnormalRows && (
                  <div
                    className="st-clinical-flag-box"
                    data-testid="lab-abnormal-guard"
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontWeight: 700,
                      }}
                    >
                      <i className="fa-solid fa-triangle-exclamation" />
                      <span>
                        Abnormal Result Guard ({abnormalRows.length} out-of-range
                        parameter{abnormalRows.length > 1 ? "s" : ""}):{" "}
                        {abnormalRows
                          .map((r) => `${r.metric || "Parameter"} (${r.flag})`)
                          .join(", ")}
                      </span>
                    </div>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginTop: "8px",
                        fontSize: "0.84rem",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label="Confirm out-of-range lab parameters"
                        checked={abnormalConfirmed}
                        onChange={(e) => setAbnormalConfirmed(e.target.checked)}
                      />
                      <span>
                        I have double-checked out-of-range readings for
                        physician release.
                      </span>
                    </label>
                  </div>
                )}

                <div className="st-field">
                  <label htmlFor="lab-clinical-summary">
                    Diagnostic Impression &amp; Pathologist Note
                  </label>
                  <div
                    className="st-preset-row"
                    aria-label="Quick impression presets"
                    style={{ marginBottom: "6px" }}
                  >
                    {LAB_IMPRESSION_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        className={`st-preset-btn ${summary === preset.text ? "is-active" : ""}`}
                        onClick={() => handleApplyPreset(preset.text)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="lab-clinical-summary"
                    className="st-textarea"
                    rows={3}
                    placeholder="Summarize key abnormal biomarkers, imaging observations, or normal clearance..."
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </div>

                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--ink-muted)",
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <span>
                    Ready to release: <strong>{findings.length}</strong>{" "}
                    parameter row(s) •{" "}
                    <strong>{abnormalRows.length}</strong> out-of-range flag(s)
                  </span>
                  <span>Target: Doctor, Nurse Return &amp; Patient Portals</span>
                </div>

                <div
                  className="st-routing-actions"
                  style={{
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                  }}
                >
                  <button type="submit" className="st-btn st-btn-primary">
                    <i className="fa-solid fa-file-circle-check" />
                    Verify &amp; Publish Lab Report
                  </button>

                  <button
                    type="button"
                    className="st-btn st-btn-danger"
                    onClick={() => setShowRejectBox((prev) => !prev)}
                  >
                    <i className="fa-solid fa-rotate-left" />
                    Reject Sample / Request Recollection
                  </button>
                </div>

                {showRejectBox && (
                  <div
                    data-testid="lab-reject-panel"
                    style={{
                      display: "grid",
                      gap: "10px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "var(--status-emergency-bg)",
                      border: "1px solid rgba(185, 28, 28, 0.25)",
                    }}
                  >
                    <strong style={{ color: "var(--status-emergency)" }}>
                      Return Specimen for Free Recollection
                    </strong>
                    <div className="st-field">
                      <label htmlFor="rejection-reason">
                        Rejection Cause
                      </label>
                      <select
                        id="rejection-reason"
                        className="st-input"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                      >
                        {REJECTION_REASONS.map((reason) => (
                          <option key={reason} value={reason}>
                            {reason}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="st-field">
                      <label htmlFor="rejection-notes">
                        Technician Instruction (Optional)
                      </label>
                      <input
                        id="rejection-notes"
                        type="text"
                        className="st-input"
                        placeholder="e.g. Redraw in fresh EDTA tube after morning fast"
                        value={rejectionNotes}
                        onChange={(e) => setRejectionNotes(e.target.value)}
                      />
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="st-btn st-btn-danger"
                        onClick={handleRejectSpecimen}
                      >
                        Confirm Reject &amp; Request Recollection
                      </button>
                      <button
                        type="button"
                        className="st-btn"
                        onClick={() => setShowRejectBox(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      </div>

      <PrintDocumentModal
        documentData={printLabelDoc}
        onClose={() => setPrintLabelDoc(null)}
      />
    </div>
  );
}

export default LabResultsEntryPage;
