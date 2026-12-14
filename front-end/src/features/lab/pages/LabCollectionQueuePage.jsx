import { useState } from "react";
import { Link } from "react-router-dom";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  buildLabWorklist,
  buildSpecimenLabelDoc,
  formatLabStatusLabel,
  matchesLabSearch,
} from "../labPortalUtils.js";

const FILTER_TABS = [
  { id: "READY_FOR_SAMPLE", label: "Ready for Sample" },
  { id: "AWAITING_PAYMENT", label: "Awaiting Payment" },
  { id: "SAMPLE_COLLECTED", label: "Sample Collected" },
  { id: "ALL", label: "All Orders" },
];

function LabCollectionQueuePage() {
  const { patientAccounts, hospitalQueue, collectLabSample } =
    useHospitalSession();

  const [activeFilter, setActiveFilter] = useState("READY_FOR_SAMPLE");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [specimenNotes, setSpecimenNotes] = useState("");
  const [banner, setBanner] = useState(null);
  const [printLabelDoc, setPrintLabelDoc] = useState(null);

  const worklist = buildLabWorklist(patientAccounts, hospitalQueue);

  const readyCount = worklist.filter(
    (item) => item.lab.status === "READY_FOR_SAMPLE",
  ).length;
  const collectedCount = worklist.filter(
    (item) => item.lab.status === "SAMPLE_COLLECTED",
  ).length;
  const unpaidCount = worklist.filter(
    (item) => !item.lab.isPaid || item.lab.status === "AWAITING_PAYMENT",
  ).length;
  const verifiedCount = worklist.filter(
    (item) => item.lab.status === "REPORT_READY",
  ).length;

  const filteredItems = worklist.filter((item) => {
    const statusOk =
      activeFilter === "ALL" ||
      (activeFilter === "AWAITING_PAYMENT"
        ? !item.lab.isPaid || item.lab.status === "AWAITING_PAYMENT"
        : item.lab.status === activeFilter);
    return statusOk && matchesLabSearch(item, searchQuery);
  });

  const activeItem =
    filteredItems.find((item) => item.key === selectedKey) ||
    filteredItems[0] ||
    null;

  function handleSelectFilter(tabId) {
    setActiveFilter(tabId);
    setSelectedKey("");
    setSpecimenNotes("");
  }

  function handleCollectSample(e) {
    e.preventDefault();
    if (!activeItem) return;

    const capturedPatient = activeItem.patient;
    const capturedLab = activeItem.lab;
    const capturedSampleType = activeItem.sampleType;

    const result = collectLabSample({
      patientMrn: capturedPatient.mrn,
      labId: capturedLab.id,
      specimenNotes,
    });

    if (!result.ok) {
      setBanner({ type: "error", text: result.error });
      return;
    }

    const labelDoc = buildSpecimenLabelDoc({
      patient: capturedPatient,
      lab: {
        ...capturedLab,
        sampleBarcode: result.sampleBarcode,
        sampleCollectedAt: result.collectedAt,
        sampleCollectedBy: "Lab Tech Desk",
      },
      sampleType: capturedSampleType,
    });

    setSpecimenNotes("");
    setSelectedKey("");
    setBanner({
      type: "success",
      text: `Sample barcode ${result.sampleBarcode} (${capturedSampleType}) logged for ${result.patientName} (${result.testCode} — ${result.testName}) at ${result.collectedAt}.`,
      showAnalysisLink: true,
      labelDoc,
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Paid • Ready Now</span>
          <strong className="st-kpi-value">{readyCount}</strong>
          <span className="st-kpi-sub">Cleared by Front Desk Reception</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">In Lab Analysis</span>
          <strong className="st-kpi-value">{collectedCount}</strong>
          <span className="st-kpi-sub">Barcoded awaiting result entry</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Fee Locked</span>
          <strong className="st-kpi-value">{unpaidCount}</strong>
          <span className="st-kpi-sub">Awaiting payment at Reception</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Published Reports</span>
          <strong className="st-kpi-value">{verifiedCount}</strong>
          <span className="st-kpi-sub">Synced with Doctor &amp; Patient</span>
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
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {banner.labelDoc && (
              <button
                type="button"
                className="st-btn"
                onClick={() => setPrintLabelDoc(banner.labelDoc)}
              >
                <i className="fa-solid fa-print" />
                Print Sample Label
              </button>
            )}
            {banner.showAnalysisLink && (
              <Link to="/lab/analysis" className="st-btn st-btn-primary">
                Go to Result Entry &amp; Verify
              </Link>
            )}
          </div>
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
            aria-label="Lab Queue Filters"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === tab.id}
                className={`st-tab-btn ${activeFilter === tab.id ? "is-active" : ""}`}
                onClick={() => handleSelectFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="st-input"
            style={{ maxWidth: "310px" }}
            placeholder="Search MRN, patient, test code, specimen..."
            aria-label="Search lab worklist"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="st-triage-split">
          <div className="st-queue-scroll" data-testid="lab-collection-list">
            {filteredItems.length === 0 ? (
              <div
                style={{
                  padding: "24px",
                  textAlign: "center",
                  color: "var(--ink-muted)",
                  border: "1px dashed var(--border-subtle)",
                  borderRadius: "12px",
                }}
              >
                No diagnostic test orders match this filter.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = activeItem?.key === item.key;
                const { patient, lab, priority, sampleType } = item;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => {
                      setSelectedKey(item.key);
                      setSpecimenNotes("");
                    }}
                  >
                    <div className="st-queue-item-top">
                      <span className="st-kicker">
                        {lab.testCode} • {patient.mrn}
                      </span>
                      <span className={`st-status-pill ${lab.status}`}>
                        {formatLabStatusLabel(lab.status)}
                      </span>
                    </div>
                    <h3>{patient.fullName}</h3>
                    <div className="st-queue-item-meta">
                      <span>{lab.testName}</span>
                      <span style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
                        Specimen: {sampleType}
                      </span>
                      <span>
                        {lab.orderedBy} • {lab.orderedDate}
                      </span>
                      <span
                        style={{
                          display: "flex",
                          gap: "8px",
                          alignItems: "center",
                          flexWrap: "wrap",
                          marginTop: "2px",
                        }}
                      >
                        <strong style={{ color: "var(--ink-primary)" }}>
                          ₹{lab.fee}
                        </strong>
                        {lab.isPaid ? (
                          <span
                            style={{
                              color: "var(--status-ready)",
                              fontWeight: 700,
                            }}
                          >
                            Fee Cleared
                          </span>
                        ) : (
                          <span
                            style={{
                              color: "var(--status-urgent)",
                              fontWeight: 700,
                            }}
                          >
                            Unpaid Hold
                          </span>
                        )}
                        {lab.recollectionReason && (
                          <span className="st-badge URGENT">Recollection</span>
                        )}
                        {["EMERGENCY", "URGENT"].includes(priority) && (
                          <span className={`st-badge ${priority}`}>
                            {priority}
                          </span>
                        )}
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
                Select a diagnostic test order on the left to inspect payment
                clearance and log specimen collection.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "14px" }}>
                <div className="st-card-head">
                  <div>
                    <span className="st-kicker">
                      {activeItem.lab.testCode} • {activeItem.patient.mrn}
                    </span>
                    <h2>{activeItem.patient.fullName}</h2>
                    <p
                      style={{
                        margin: "4px 0 0",
                        color: "var(--ink-muted)",
                        fontSize: "0.86rem",
                      }}
                    >
                      {activeItem.patient.age} yrs •{" "}
                      {activeItem.patient.gender} • Blood Group{" "}
                      {activeItem.patient.bloodGroup}
                    </p>
                  </div>
                  <span className={`st-status-pill ${activeItem.lab.status}`}>
                    {formatLabStatusLabel(activeItem.lab.status)}
                  </span>
                </div>

                {activeItem.patient.allergies &&
                  activeItem.patient.allergies !== "None reported" && (
                    <div className="st-allergy-banner">
                      <i className="fa-solid fa-triangle-exclamation" />
                      <span>
                        Recorded Allergy Alert: {activeItem.patient.allergies}
                      </span>
                    </div>
                  )}

                {activeItem.lab.recollectionReason && (
                  <div
                    className="st-locked-banner"
                    data-testid="lab-recollection-notice"
                  >
                    <i className="fa-solid fa-rotate-left" />
                    <div>
                      <strong>
                        Recollection Requested —{" "}
                        {activeItem.lab.recollectionReason}
                      </strong>
                      <p style={{ margin: "4px 0 0", fontSize: "0.84rem" }}>
                        {activeItem.lab.summary}
                      </p>
                    </div>
                  </div>
                )}

                <div className="st-vitals-strip">
                  <div className="st-vital-chip">
                    <span>Diagnostic Test</span>
                    <strong>{activeItem.lab.testName}</strong>
                  </div>
                  <div className="st-vital-chip">
                    <span>Specimen / Modality</span>
                    <strong>{activeItem.sampleType}</strong>
                  </div>
                  <div className="st-vital-chip">
                    <span>Ordered By</span>
                    <strong>{activeItem.lab.orderedBy}</strong>
                  </div>
                  <div className="st-vital-chip">
                    <span>Test Fee</span>
                    <strong>
                      ₹{activeItem.lab.fee}{" "}
                      {activeItem.lab.isPaid ? "(Paid)" : "(Unpaid)"}
                    </strong>
                  </div>
                </div>

                {!activeItem.lab.isPaid ||
                activeItem.lab.status === "AWAITING_PAYMENT" ? (
                  <div
                    className="st-locked-banner"
                    data-testid="lab-payment-lock"
                  >
                    <i className="fa-solid fa-lock" />
                    <div>
                      <strong>
                        Sample Collection Locked — Fee Unpaid (₹
                        {activeItem.lab.fee})
                      </strong>
                      <p style={{ margin: "4px 0 0", fontSize: "0.84rem" }}>
                        Billing policy requires payment clearance at{" "}
                        <strong>Front Desk Reception</strong> before a lab
                        specimen barcode can be generated or sample drawn.
                      </p>
                    </div>
                  </div>
                ) : activeItem.lab.status === "READY_FOR_SAMPLE" ? (
                  <form
                    onSubmit={handleCollectSample}
                    style={{ display: "grid", gap: "12px" }}
                  >
                    <div className="st-field">
                      <label htmlFor="specimen-notes">
                        Specimen &amp; Phlebotomy / Imaging Notes (Optional)
                      </label>
                      <textarea
                        id="specimen-notes"
                        className="st-textarea"
                        rows={3}
                        placeholder={`e.g. ${activeItem.sampleType} collected cleanly and barcoded...`}
                        value={specimenNotes}
                        onChange={(e) => setSpecimenNotes(e.target.value)}
                      />
                    </div>

                    <div className="st-routing-actions">
                      <button type="submit" className="st-btn st-btn-primary">
                        <i className="fa-solid fa-barcode" />
                        Confirm Sample Collected &amp; Generate Barcode
                      </button>
                    </div>
                  </form>
                ) : activeItem.lab.status === "SAMPLE_COLLECTED" ? (
                  <div
                    style={{
                      display: "grid",
                      gap: "10px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="st-barcode-chip">
                        <i className="fa-solid fa-barcode" />
                        {activeItem.lab.sampleBarcode}
                      </span>
                      <span
                        style={{
                          fontSize: "0.84rem",
                          color: "var(--ink-muted)",
                        }}
                      >
                        Collected {activeItem.lab.sampleCollectedAt} by{" "}
                        {activeItem.lab.sampleCollectedBy}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.86rem" }}>
                      {activeItem.lab.summary}
                    </p>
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
                      <Link to="/lab/analysis" className="st-btn st-btn-primary">
                        Open in Result Entry &amp; Verify
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gap: "10px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong style={{ color: "var(--status-ready)" }}>
                      Verified on {activeItem.lab.verifiedAt} by{" "}
                      {activeItem.lab.verifiedBy}
                    </strong>
                    <p style={{ margin: 0, fontSize: "0.86rem" }}>
                      {activeItem.lab.summary}
                    </p>
                    <div>
                      <Link to="/lab/verified" className="st-btn">
                        View Printable Report
                      </Link>
                    </div>
                  </div>
                )}
              </div>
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

export default LabCollectionQueuePage;
