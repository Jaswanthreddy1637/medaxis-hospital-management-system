import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  ACTIVE_APPOINTMENT_STATUSES,
  MAX_ACTIVE_APPOINTMENTS,
} from "../../shared/hospitalSessionHelpers.js";

function ReceptionPatientRecordsPage() {
  const { patientAccounts, updatePatientRecordByReceptionist } =
    useHospitalSession();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMrn, setSelectedMrn] = useState(
    () => patientAccounts[0]?.patient.mrn || null,
  );

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Male");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [allergies, setAllergies] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [feedback, setFeedback] = useState(null);

  const query = searchTerm.trim().toLowerCase();
  const visiblePatients = patientAccounts.filter(
    (acc) =>
      !query ||
      acc.patient.fullName.toLowerCase().includes(query) ||
      acc.patient.mrn.toLowerCase().includes(query) ||
      acc.patient.phone.toLowerCase().includes(query),
  );

  const selectedAccount =
    patientAccounts.find((acc) => acc.patient.mrn === selectedMrn) ||
    visiblePatients[0] ||
    null;

  useEffect(() => {
    if (!selectedAccount) return;
    setFullName(selectedAccount.patient.fullName || "");
    setPhone(selectedAccount.patient.phone || "");
    setEmail(selectedAccount.patient.email || "");
    setDob(selectedAccount.patient.dob || "");
    setGender(selectedAccount.patient.gender || "Male");
    setBloodGroup(selectedAccount.patient.bloodGroup || "Unknown");
    setAllergies(selectedAccount.patient.allergies || "None listed");
    setEmergencyContact(selectedAccount.patient.emergencyContact || "");
  }, [selectedAccount?.patient.mrn]);

  function handleSaveProfile(event) {
    event.preventDefault();
    if (!selectedAccount) return;
    const res = updatePatientRecordByReceptionist({
      patientMrn: selectedAccount.patient.mrn,
      updates: {
        fullName,
        phone,
        email,
        dob,
        gender,
        bloodGroup,
        allergies,
        emergencyContact,
      },
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    setFeedback({
      type: "success",
      text: `Updated registered profile for ${res.patientName} (${selectedAccount.patient.mrn}). Synced to Patient Portal, Nurse Triage, and Doctor Charts.`,
    });
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {feedback && (
        <div
          className={
            feedback.type === "error"
              ? "st-clinical-flag-box"
              : "st-banner-success"
          }
          role="status"
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="st-btn"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="st-charts-split">
        <div className="st-charts-left">
          <section className="st-card">
            <div className="st-card-head">
              <h2>Registered Patients</h2>
              <span className="st-kicker">{visiblePatients.length} Records</span>
            </div>

            <div className="st-field" style={{ marginBottom: 12 }}>
              <label htmlFor="rec-patient-search">
                Find by Name, MRN, or Phone
              </label>
              <input
                id="rec-patient-search"
                type="search"
                className="st-input"
                placeholder="e.g. Aarav, MRN-2026-0418, 98765"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div
              className="st-queue-scroll"
              style={{ maxHeight: 460 }}
              data-testid="rec-patient-dir"
            >
              {visiblePatients.map((acc) => {
                const isSelected =
                  selectedAccount?.patient.mrn === acc.patient.mrn;
                return (
                  <button
                    key={acc.patient.mrn}
                    type="button"
                    className={`st-queue-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => {
                      setSelectedMrn(acc.patient.mrn);
                      setFeedback(null);
                    }}
                  >
                    <div className="st-queue-item-top">
                      <span className="mono-code" style={{ fontWeight: 800 }}>
                        {acc.patient.mrn}
                      </span>
                      <span className="st-badge STANDARD">
                        Blood {acc.patient.bloodGroup}
                      </span>
                    </div>
                    <div className="st-queue-name">{acc.patient.fullName}</div>
                    <div className="st-queue-meta">
                      <span>{acc.patient.phone}</span>
                      <span>{acc.appointments.length} Visit(s)</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <section className="st-card">
          {!selectedAccount ? (
            <p style={{ color: "var(--ink-muted)" }}>
              Select a patient from the directory to verify or update registration details.
            </p>
          ) : (
            <div>
              <div className="st-card-head">
                <div>
                  <h2>Edit Patient Record</h2>
                  <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                    Permanent MRN:{" "}
                    <strong className="mono-code">
                      {selectedAccount.patient.mrn}
                    </strong>{" "}
                    • Verify phone, emergency contact, and documented allergies.
                  </p>
                </div>
                <span className="st-badge STANDARD">Front Desk Intake</span>
              </div>

              {(() => {
                const unpaidDesk = (selectedAccount.invoices || []).filter(
                  (inv) =>
                    inv.status === "UNPAID" && inv.category !== "PHARMACY",
                );
                const unpaidDeskTotal = unpaidDesk.reduce(
                  (sum, inv) => sum + inv.amount,
                  0,
                );
                const activeBookingsCount = (
                  selectedAccount.appointments || []
                ).filter((apt) =>
                  ACTIVE_APPOINTMENT_STATUSES.includes(apt.status),
                ).length;

                return (
                  <div
                    data-testid="rec-patient-billing-summary"
                    style={{
                      marginBottom: 14,
                      padding: "11px 13px",
                      borderRadius: 11,
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-canvas)",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                      <span
                        className={`st-badge ${
                          unpaidDeskTotal > 0 ? "URGENT" : "FOLLOW_UP"
                        }`}
                      >
                        Counter Due: ₹{unpaidDeskTotal} ({unpaidDesk.length})
                      </span>
                      <span
                        className={`st-badge ${
                          selectedAccount.patient.hasEmergencyDebt
                            ? "EMERGENCY"
                            : "STANDARD"
                        }`}
                      >
                        {selectedAccount.patient.hasEmergencyDebt
                          ? "Emergency Debt Hold Active"
                          : "Clearance: Active"}
                      </span>
                      <span className="st-badge PENDING">
                        Bookings: {activeBookingsCount}/{MAX_ACTIVE_APPOINTMENTS}
                      </span>
                    </div>
                    <Link
                      to="/receptionist/billing"
                      className="st-btn"
                      style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                    >
                      Open Fee Counter →
                    </Link>
                  </div>
                );
              })()}

              <form onSubmit={handleSaveProfile} style={{ display: "grid", gap: 14 }}>
                <div className="st-vitals-form-grid">
                  <div className="st-field">
                    <label htmlFor="rec-edit-name">Full Name *</label>
                    <input
                      id="rec-edit-name"
                      type="text"
                      required
                      className="st-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>

                  <div className="st-field">
                    <label htmlFor="rec-edit-phone">Phone Number *</label>
                    <input
                      id="rec-edit-phone"
                      type="tel"
                      required
                      className="st-input"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div className="st-field">
                    <label htmlFor="rec-edit-dob">Date of Birth</label>
                    <input
                      id="rec-edit-dob"
                      type="date"
                      max="2026-12-09"
                      className="st-input"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                    />
                  </div>

                  <div className="st-field">
                    <label htmlFor="rec-edit-gender">Gender</label>
                    <select
                      id="rec-edit-gender"
                      className="st-input"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>

                  <div className="st-field">
                    <label htmlFor="rec-edit-blood">Blood Group</label>
                    <select
                      id="rec-edit-blood"
                      className="st-input"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                    >
                      {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-", "Unknown"].map(
                        (bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div className="st-field">
                    <label htmlFor="rec-edit-email">Email</label>
                    <input
                      id="rec-edit-email"
                      type="email"
                      className="st-input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="st-assign-grid">
                  <div className="st-field">
                    <label htmlFor="rec-edit-allergies">Verified Allergies</label>
                    <input
                      id="rec-edit-allergies"
                      type="text"
                      className="st-input"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                    />
                  </div>

                  <div className="st-field">
                    <label htmlFor="rec-edit-emergency">Emergency Contact</label>
                    <input
                      id="rec-edit-emergency"
                      type="text"
                      className="st-input"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button type="submit" className="st-btn st-btn-primary">
                    <i className="fa-solid fa-floppy-disk" aria-hidden="true"></i>
                    Save Patient Record
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default ReceptionPatientRecordsPage;
