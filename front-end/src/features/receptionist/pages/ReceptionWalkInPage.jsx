import { useState } from "react";
import PrintDocumentModal from "../../patient/components/PrintDocumentModal.jsx";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  GENERAL_TRIAGE_FEE,
  MIN_BOOKING_DATE,
  TRIAGE_WALKIN_SLOTS,
} from "../../shared/hospitalSessionHelpers.js";

function ReceptionWalkInPage() {
  const {
    patientAccounts,
    specialists,
    registerWalkInAndCheckIn,
    bookScheduledAppointmentByReceptionist,
    getDoctorSlots,
  } = useHospitalSession();

  const CLINICAL_DOCS = specialists.filter((d) => d.departmentId !== "diagnostics");

  const [patientType, setPatientType] = useState("new");
  const [intakeTiming, setIntakeTiming] = useState("walkin");
  const [existingMrn, setExistingMrn] = useState(
    () => patientAccounts[0]?.patient.mrn || "",
  );

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Female");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [allergies, setAllergies] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");

  const [bookingMode, setBookingMode] = useState("specialist");
  const [doctorId, setDoctorId] = useState(CLINICAL_DOCS[0].id);
  const [scheduledDate, setScheduledDate] = useState("2026-12-10");
  const [scheduledTime, setScheduledTime] = useState(
    () =>
      getDoctorSlots(CLINICAL_DOCS[0].id).find((s) => s.available)?.time || "",
  );
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [markPaid, setMarkPaid] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [printSlipDoc, setPrintSlipDoc] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const selectedDoc = CLINICAL_DOCS.find((d) => d.id === doctorId) || CLINICAL_DOCS[0];
  const payableAmount =
    bookingMode === "triage" ? GENERAL_TRIAGE_FEE : selectedDoc.fee;
  const availableScheduledSlots =
    bookingMode === "triage"
      ? TRIAGE_WALKIN_SLOTS.map((time) => ({ time, available: true }))
      : getDoctorSlots(doctorId);

  function handleSubmitWalkIn(event) {
    event.preventDefault();

    if (intakeTiming === "scheduled") {
      const res = bookScheduledAppointmentByReceptionist({
        mode: patientType,
        existingMrn,
        fullName,
        phone,
        email,
        dob,
        gender,
        bloodGroup,
        allergies,
        emergencyContact,
        bookingMode,
        doctorId,
        date: scheduledDate,
        time: scheduledTime,
        chiefComplaint,
      });

      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({
        type: "success",
        text: `Booked scheduled appointment for ${res.patientName} (${res.mrn}) with ${res.appointment.doctorName} on ${res.appointment.date} at ${res.appointment.time}.`,
      });

      if (patientType === "new") {
        setFullName("");
        setPhone("");
        setEmail("");
        setDob("");
        setAllergies("");
        setEmergencyContact("");
      }
      setChiefComplaint("");
      return;
    }

    const res = registerWalkInAndCheckIn({
      mode: patientType,
      existingMrn,
      fullName,
      phone,
      email,
      dob,
      gender,
      bloodGroup,
      allergies,
      emergencyContact,
      bookingMode,
      doctorId,
      chiefComplaint,
      markPaid,
      paymentMethod,
    });

    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }

    setFeedback({
      type: "success",
      text: `Walk-in registered & checked in: ${res.patientName} (${res.mrn}) — Token ${res.token} sent to Nurse Triage Desk.`,
      tokenSlip: {
        type: "token",
        title: `OPD Queue Token (${res.token})`,
        patient: res.patient,
        payload: res.queueEntry,
      },
    });

    if (patientType === "new") {
      setFullName("");
      setPhone("");
      setEmail("");
      setDob("");
      setAllergies("");
      setEmergencyContact("");
    }
    setChiefComplaint("");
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
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {feedback.tokenSlip && (
              <button
                type="button"
                className="st-btn st-btn-primary"
                onClick={() => setPrintSlipDoc(feedback.tokenSlip)}
              >
                <i className="fa-solid fa-print" aria-hidden="true"></i>
                Print Token Slip
              </button>
            )}
            <button
              type="button"
              className="st-btn"
              onClick={() => setFeedback(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <section className="st-card">
        <div className="st-card-head">
          <div>
            <h2>Walk-In Patient Registration &amp; Queue Check-In</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Create a new patient MRN or check in a returning patient directly
              into Triage.
            </p>
          </div>

          <div className="st-tab-bar" role="tablist" aria-label="Walk-in mode">
            <button
              type="button"
              role="tab"
              aria-selected={patientType === "new"}
              className={`st-tab-btn ${patientType === "new" ? "is-active" : ""}`}
              onClick={() => setPatientType("new")}
            >
              New Walk-In Patient
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={patientType === "existing"}
              className={`st-tab-btn ${
                patientType === "existing" ? "is-active" : ""
              }`}
              onClick={() => setPatientType("existing")}
            >
              Returning Registered Patient
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitWalkIn} style={{ display: "grid", gap: 14 }}>
          {patientType === "new" ? (
            <>
              <div className="st-vitals-form-grid">
                <div className="st-field">
                  <label htmlFor="walkin-name">Full Name *</label>
                  <input
                    id="walkin-name"
                    type="text"
                    required
                    className="st-input"
                    placeholder="e.g. Kavita Reddy"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="st-field">
                  <label htmlFor="walkin-phone">Phone Number *</label>
                  <input
                    id="walkin-phone"
                    type="tel"
                    required
                    className="st-input"
                    placeholder="+91 98455 12345"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="st-field">
                  <label htmlFor="walkin-dob">Date of Birth *</label>
                  <input
                    id="walkin-dob"
                    type="date"
                    required
                    max="2026-12-09"
                    className="st-input"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </div>

                <div className="st-field">
                  <label htmlFor="walkin-gender">Gender</label>
                  <select
                    id="walkin-gender"
                    className="st-input"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="st-field">
                  <label htmlFor="walkin-blood">Blood Group</label>
                  <select
                    id="walkin-blood"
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
                  <label htmlFor="walkin-email">Email (Optional)</label>
                  <input
                    id="walkin-email"
                    type="email"
                    className="st-input"
                    placeholder="kavita@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="st-assign-grid">
                <div className="st-field">
                  <label htmlFor="walkin-allergies">Known Allergies</label>
                  <input
                    id="walkin-allergies"
                    type="text"
                    className="st-input"
                    placeholder="e.g. Penicillin or leave blank for None listed"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                  />
                </div>
                <div className="st-field">
                  <label htmlFor="walkin-emergency">Emergency Contact</label>
                  <input
                    id="walkin-emergency"
                    type="text"
                    className="st-input"
                    placeholder="Name & phone number"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="st-field">
              <label htmlFor="walkin-existing-mrn">
                Select Registered Patient (MRN / Phone / Name)
              </label>
              <select
                id="walkin-existing-mrn"
                className="st-input"
                value={existingMrn}
                onChange={(e) => setExistingMrn(e.target.value)}
              >
                {patientAccounts.map((acc) => (
                  <option key={acc.patient.mrn} value={acc.patient.mrn}>
                    {acc.patient.fullName} ({acc.patient.mrn}) •{" "}
                    {acc.patient.phone}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="st-assign-box">
            <div className="st-queue-item-top">
              <strong style={{ fontSize: "0.86rem" }}>
                Department &amp; Consultation Routing
              </strong>
              <div className="st-tab-bar">
                <button
                  type="button"
                  className={`st-tab-btn ${
                    intakeTiming === "walkin" ? "is-active" : ""
                  }`}
                  onClick={() => setIntakeTiming("walkin")}
                >
                  Check In Now (Walk-In Token)
                </button>
                <button
                  type="button"
                  className={`st-tab-btn ${
                    intakeTiming === "scheduled" ? "is-active" : ""
                  }`}
                  onClick={() => setIntakeTiming("scheduled")}
                >
                  Schedule Future Slot (Phone / Desk)
                </button>
              </div>
            </div>

            <div className="st-tab-bar">
              <button
                type="button"
                className={`st-tab-btn ${
                  bookingMode === "specialist" ? "is-active" : ""
                }`}
                onClick={() => {
                  setBookingMode("specialist");
                  setScheduledTime(
                    getDoctorSlots(doctorId).find((s) => s.available)?.time || "",
                  );
                }}
              >
                Specific Specialist
              </button>
              <button
                type="button"
                className={`st-tab-btn ${
                  bookingMode === "triage" ? "is-active" : ""
                }`}
                onClick={() => {
                  setBookingMode("triage");
                  setScheduledTime(TRIAGE_WALKIN_SLOTS[0]);
                }}
              >
                Unsure — Nurse Triage Assigns (₹{GENERAL_TRIAGE_FEE})
              </button>
            </div>

            {bookingMode === "specialist" && (
              <div className="st-field">
                <label htmlFor="walkin-doctor">Select Doctor</label>
                <select
                  id="walkin-doctor"
                  className="st-input"
                  value={doctorId}
                  onChange={(e) => {
                    const nextDocId = e.target.value;
                    setDoctorId(nextDocId);
                    setScheduledTime(
                      getDoctorSlots(nextDocId).find((s) => s.available)
                        ?.time || "",
                    );
                  }}
                >
                  {CLINICAL_DOCS.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({doc.departmentName} • {doc.room}) — ₹{doc.fee}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {intakeTiming === "scheduled" && (
              <div className="st-assign-grid">
                <div className="st-field">
                  <label htmlFor="desk-book-date">Appointment Date</label>
                  <input
                    id="desk-book-date"
                    type="date"
                    min={MIN_BOOKING_DATE}
                    className="st-input"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                  />
                </div>
                <div className="st-field">
                  <label htmlFor="desk-book-time">Open Time Slot</label>
                  <select
                    id="desk-book-time"
                    className="st-input"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  >
                    {availableScheduledSlots
                      .filter((s) => s.available)
                      .map((s) => (
                        <option key={s.time} value={s.time}>
                          {s.time}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            )}

            <div className="st-field">
              <label htmlFor="walkin-complaint">Presenting Symptoms</label>
              <input
                id="walkin-complaint"
                type="text"
                className="st-input"
                placeholder="Brief walk-in or scheduled reason for visit..."
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
              />
            </div>

            {intakeTiming === "walkin" ? (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.84rem",
                    fontWeight: 700,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={markPaid}
                    onChange={(e) => setMarkPaid(e.target.checked)}
                  />
                  Collect Counter Fee Now (₹{payableAmount})
                </label>

                {markPaid && (
                  <select
                    aria-label="Walk-in fee payment method"
                    className="st-input"
                    style={{ width: 120, padding: "6px 10px" }}
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                  </select>
                )}
              </div>
            ) : (
              <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)", margin: 0 }}>
                Consultation fee (<strong>₹{payableAmount}</strong>) will be
                collected at Front Desk Reception upon arrival.
              </p>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="st-btn st-btn-primary">
              <i
                className={
                  intakeTiming === "walkin"
                    ? "fa-solid fa-ticket"
                    : "fa-regular fa-calendar-check"
                }
                aria-hidden="true"
              ></i>
              {intakeTiming === "walkin"
                ? "Register Walk-In & Issue Queue Token"
                : `Schedule Future Visit (${scheduledTime || "Pick Slot"})`}
            </button>
          </div>
        </form>
      </section>

      <PrintDocumentModal
        documentData={printSlipDoc}
        onClose={() => setPrintSlipDoc(null)}
      />
    </div>
  );
}

export default ReceptionWalkInPage;
