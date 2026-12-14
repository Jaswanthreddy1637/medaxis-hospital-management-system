import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  ACTIVE_APPOINTMENT_STATUSES,
  GENERAL_TRIAGE_FEE,
  MAX_ACTIVE_APPOINTMENTS,
  MIN_BOOKING_DATE,
  TRIAGE_WALKIN_SLOTS,
  addMinutesToTimeString,
  computeDoctorLoadSummary,
  getBookingRestriction,
} from "../../shared/hospitalSessionHelpers.js";
import PastAppointmentsPanel from "../components/PastAppointmentsPanel.jsx";

function PatientAppointments() {
  const location = useLocation();
  const followUpDoctorId = location.state?.followUpDoctorId;

  const {
    patient,
    appointments,
    hospitalQueue,
    departments,
    specialists,
    pendingLandingSlot,
    clearPendingLandingSlot,
    bookAppointment,
    cancelAppointment,
    rescheduleAppointment,
    transferUpcomingAppointment,
    getDoctorSlots,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const CLINICAL_DOCS = specialists.filter(
    (d) => d.departmentId !== "diagnostics",
  );

  const initialDocId = followUpDoctorId || pendingLandingSlot?.doctorId;
  const initialDoc = initialDocId
    ? specialists.find((d) => d.id === initialDocId)
    : specialists[0];

  const [bookingMode, setBookingMode] = useState("specialist");
  const [selectedDeptId, setSelectedDeptId] = useState(
    initialDoc?.departmentId || departments[0]?.id || "cardiology",
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    initialDoc?.id || specialists[0].id,
  );
  const [selectedDate, setSelectedDate] = useState("2026-12-09");
  const [selectedSlot, setSelectedSlot] = useState(() => {
    if (pendingLandingSlot?.slot) return pendingLandingSlot.slot;
    const initSlots = initialDoc ? getDoctorSlots(initialDoc.id) : [];
    return initSlots.find((s) => s.available)?.time || "10:30 AM";
  });
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [rescheduleId, setRescheduleId] = useState(null);
  const [switchDoctorId, setSwitchDoctorId] = useState(null);
  const [switchDocChoiceByApt, setSwitchDocChoiceByApt] = useState({});

  useEffect(() => {
    if (!followUpDoctorId) return;
    setBookingMode("specialist");
    const doc = specialists.find((d) => d.id === followUpDoctorId);
    if (doc) {
      setSelectedDeptId(doc.departmentId);
      setSelectedDoctorId(doc.id);
      const firstOpen = doc.slots.find(
        (s) =>
          s.available &&
          !getBookingRestriction({
            appointments,
            hasEmergencyDebt: patient.hasEmergencyDebt,
            doctorId: doc.id,
            date: selectedDate,
            time: s.time,
          }).blocked,
      );
      setSelectedSlot(firstOpen?.time || "");
    }
  }, [followUpDoctorId]);

  useEffect(() => {
    if (!pendingLandingSlot?.doctorId) return;
    setBookingMode("specialist");
    const doc = specialists.find((d) => d.id === pendingLandingSlot.doctorId);
    if (doc) {
      setSelectedDeptId(doc.departmentId);
      setSelectedDoctorId(doc.id);
      if (pendingLandingSlot.slot) setSelectedSlot(pendingLandingSlot.slot);
    }
  }, [pendingLandingSlot]);

  const doctorsInDept = specialists.filter(
    (d) => d.departmentId === selectedDeptId,
  );
  const activeDoctor =
    specialists.find((d) => d.id === selectedDoctorId) ||
    doctorsInDept[0] ||
    specialists[0];

  function isSlotBlockedForPatient(docId, date, time, slotAvailable) {
    if (!slotAvailable) return true;
    return getBookingRestriction({
      appointments,
      hasEmergencyDebt: patient.hasEmergencyDebt,
      doctorId: docId,
      date,
      time,
    }).blocked;
  }

  function findFirstOpenSlotFor(doc, date) {
    if (!doc) return "";
    const liveDocSlots = getDoctorSlots(doc.id);
    const open = liveDocSlots.find(
      (s) => !isSlotBlockedForPatient(doc.id, date, s.time, s.available),
    );
    return open?.time || "";
  }

  function findFirstOpenTriageSlot(date) {
    const open = TRIAGE_WALKIN_SLOTS.find(
      (time) => !isSlotBlockedForPatient(null, date, time, true),
    );
    return open || "";
  }

  function handleBookingModeChange(mode) {
    setBookingMode(mode);
    setFeedback(null);
    if (mode === "triage") {
      setSelectedSlot(findFirstOpenTriageSlot(selectedDate));
    } else {
      setSelectedSlot(findFirstOpenSlotFor(activeDoctor, selectedDate));
    }
  }

  function handleDepartmentChange(deptId) {
    setSelectedDeptId(deptId);
    const firstDoc = specialists.find((d) => d.departmentId === deptId);
    if (firstDoc) {
      setSelectedDoctorId(firstDoc.id);
      setSelectedSlot(findFirstOpenSlotFor(firstDoc, selectedDate));
    }
  }

  function handleDateChange(nextDate) {
    setSelectedDate(nextDate);
    setSelectedSlot(
      bookingMode === "triage"
        ? findFirstOpenTriageSlot(nextDate)
        : findFirstOpenSlotFor(activeDoctor, nextDate),
    );
  }

  function handleBookSubmit(event) {
    event.preventDefault();
    const isTriage = bookingMode === "triage";
    const res = bookAppointment({
      bookingMode,
      doctorId: isTriage ? null : activeDoctor.id,
      date: selectedDate,
      time: selectedSlot,
      chiefComplaint,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error });
      return;
    }
    setChiefComplaint("");
    setSelectedSlot("");
    clearPendingLandingSlot();
    setFeedback({
      type: "success",
      text: isTriage
        ? `Booked General Triage slot (${res.appointment.token}) on ${selectedDate} at ${selectedSlot}. Our Triage Nurse will check your symptoms & assign the right specialist.`
        : `Booked ${activeDoctor.name} on ${selectedDate} at ${selectedSlot}. Please settle the ₹${activeDoctor.fee} consultation fee at Front Desk Reception upon check-in.`,
    });
  }

  const bookingGuard = getBookingRestriction({
    appointments,
    hasEmergencyDebt: patient.hasEmergencyDebt,
    doctorId: bookingMode === "triage" ? null : activeDoctor.id,
    date: selectedDate,
    time: null,
  });

  const activeDoctorSlots = activeDoctor
    ? getDoctorSlots(activeDoctor.id)
    : [];
  const activeDoctorDelay = activeDoctor
    ? getDoctorScheduleStatus(activeDoctor.id)
    : null;
  const activeDoctorSummary = activeDoctor
    ? computeDoctorLoadSummary({
        doctorId: activeDoctor.id,
        hospitalQueue,
        doctorDelays: { [activeDoctor.id]: activeDoctorDelay },
        getDoctorSlots,
      })
    : null;

  const activeSlotsList =
    bookingMode === "triage"
      ? TRIAGE_WALKIN_SLOTS.map((time) => ({ time, available: true }))
      : activeDoctorSlots;

  const isSelectedSlotValid =
    Boolean(selectedSlot) &&
    activeSlotsList.some(
      (s) =>
        s.time === selectedSlot &&
        !isSlotBlockedForPatient(
          bookingMode === "triage" ? null : activeDoctor.id,
          selectedDate,
          s.time,
          s.available,
        ),
    );

  const upcomingAppointments = appointments.filter((a) =>
    ACTIVE_APPOINTMENT_STATUSES.includes(a.status),
  );
  const pastAppointments = appointments.filter((a) =>
    ["COMPLETED", "CANCELLED", "NO_SHOW"].includes(a.status),
  );

  return (
    <div>
      <div className="pt-page-head">
        <div>
          <h1>Book &amp; Manage Appointments</h1>
        </div>
      </div>

      {feedback && (
        <div
          className={`pt-alert ${
            feedback.type === "error" ? "is-error" : "is-success"
          }`}
          role="status"
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="pt-btn"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="pt-grid-2">
        {/* ── Booking Form ── */}
        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Reserve a New Visit</h2>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span className="pt-badge pt-badge-neutral">
                {upcomingAppointments.length}/{MAX_ACTIVE_APPOINTMENTS} Active
              </span>
              <span className="pt-badge STANDARD">
                ₹
                {bookingMode === "triage"
                  ? GENERAL_TRIAGE_FEE
                  : activeDoctor.fee}{" "}
                fee
              </span>
            </div>
          </div>

          <div
            className="pt-filter-tabs"
            role="tablist"
            aria-label="Booking type"
            style={{ marginBottom: 14 }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={bookingMode === "specialist"}
              className={`pt-filter-tab ${
                bookingMode === "specialist" ? "is-active" : ""
              }`}
              onClick={() => handleBookingModeChange("specialist")}
            >
              Choose Specialist
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bookingMode === "triage"}
              className={`pt-filter-tab ${
                bookingMode === "triage" ? "is-active" : ""
              }`}
              onClick={() => handleBookingModeChange("triage")}
            >
              Not Sure? Nurse Assigns Doctor
            </button>
          </div>

          <form className="pt-form" onSubmit={handleBookSubmit}>
            {bookingMode === "specialist" ? (
              <>
                <div className="pt-form-row">
                  <div className="pt-field">
                    <label htmlFor="apt-dept">Department</label>
                    <select
                      id="apt-dept"
                      className="pt-input"
                      value={selectedDeptId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                    >
                      {departments.filter((d) => d.id !== "diagnostics").map(
                        (dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name} (₹{dept.fee})
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div className="pt-field">
                    <label htmlFor="apt-date">Preferred Date</label>
                    <input
                      id="apt-date"
                      type="date"
                      min={MIN_BOOKING_DATE}
                      className="pt-input"
                      value={selectedDate}
                      onChange={(e) => handleDateChange(e.target.value)}
                    />
                  </div>
                </div>

                <div className="pt-field">
                  <label htmlFor="apt-doctor">Specialist Doctor</label>
                  <select
                    id="apt-doctor"
                    className="pt-input"
                    value={activeDoctor.id}
                    onChange={(e) => {
                      const nextDoc = specialists.find(
                        (d) => d.id === e.target.value,
                      );
                      setSelectedDoctorId(e.target.value);
                      setSelectedSlot(
                        findFirstOpenSlotFor(nextDoc, selectedDate),
                      );
                    }}
                  >
                    {(doctorsInDept.length > 0 ? doctorsInDept : specialists).map(
                      (doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.name} — {doc.room} (₹{doc.fee})
                        </option>
                      ),
                    )}
                  </select>
                </div>

                {activeDoctor ? (
                  <div className="pt-doctor-preview">
                    <img
                      src={activeDoctor.imageUrl}
                      alt={activeDoctor.name}
                      className="pt-doctor-avatar"
                    />
                    <div className="pt-doctor-meta">
                      <strong>{activeDoctor.name}</strong>
                      <span>{activeDoctor.qualifications}</span>
                      <div className="pt-doctor-tags">
                        <span className="pt-badge pt-badge-info">
                          {activeDoctor.experience}
                        </span>
                        <span className="pt-badge pt-badge-neutral">
                          {activeDoctor.room} · {activeDoctor.casesServed}
                        </span>
                        {activeDoctorSummary && (
                          <span
                            className={`pt-badge ${
                              activeDoctorSummary.delayInfo.isDelayed
                                ? "URGENT"
                                : "PAID"
                            }`}
                          >
                            {activeDoctorSummary.delayInfo.status === "PAUSED"
                              ? `Paused (+${activeDoctorSummary.delayInfo.delayMinutes}m)`
                              : activeDoctorSummary.delayInfo.isDelayed
                                ? `Running +${activeDoctorSummary.delayInfo.delayMinutes}m Late`
                                : "On Time"}{" "}
                            · ~{activeDoctorSummary.estNextWaitMinutes}m wait
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <div className="pt-alert is-info" style={{ marginBottom: 0 }}>
                  <span>
                    <i className="fa-solid fa-user-nurse"></i> Unsure what is
                    causing your pain or symptoms? Describe what hurts below —
                    our <strong>Triage Nurse</strong> will check your vitals on
                    arrival and assign you to the right specialist.
                  </span>
                </div>

                <div className="pt-field">
                  <label htmlFor="apt-date">Preferred Date</label>
                  <input
                    id="apt-date"
                    type="date"
                    min={MIN_BOOKING_DATE}
                    className="pt-input"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                  />
                </div>
              </>
            )}

            {bookingGuard.blocked && (
              <div
                className="pt-alert is-warning"
                style={{ marginBottom: 0 }}
                data-testid="booking-limit-notice"
                role="note"
              >
                <span>{bookingGuard.reason}</span>
              </div>
            )}

            <div className="pt-field">
              <span>
                {bookingMode === "triage"
                  ? "Available Triage Check-In Slots"
                  : "Available Time Slots"}
              </span>
              <div className="pt-slot-grid">
                {activeSlotsList.map((slot) => {
                  const taken = isSlotBlockedForPatient(
                    bookingMode === "triage" ? null : activeDoctor.id,
                    selectedDate,
                    slot.time,
                    slot.available,
                  );
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={taken}
                      className={`pt-slot-btn ${
                        selectedSlot === slot.time && !taken ? "is-selected" : ""
                      }`}
                      onClick={() => setSelectedSlot(slot.time)}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-field">
              <label htmlFor="apt-reason">
                {bookingMode === "triage"
                  ? "Describe Pain / Symptoms (Required for Nurse Assignment)"
                  : "Reason for Visit / Symptoms"}
              </label>
              <input
                id="apt-reason"
                type="text"
                required={bookingMode === "triage"}
                className="pt-input"
                placeholder={
                  bookingMode === "triage"
                    ? "e.g., Sharp pain under left ribcage & dizziness for 1 day"
                    : "e.g., Follow-up checkup, persistent headache"
                }
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="pt-btn pt-btn-primary"
              disabled={!isSelectedSlotValid}
            >
              <i className="fa-regular fa-calendar-check"></i>
              Confirm Appointment (
              {isSelectedSlotValid ? selectedSlot : "No open slot"})
            </button>
          </form>
        </section>

        {/* ── Upcoming Appointments List ── */}
        <section className="pt-card pt-upcoming-card">
          <div className="pt-card-head">
            <h2>Upcoming Appointments ({upcomingAppointments.length})</h2>
            <span className="pt-badge pt-badge-info">Active Visits</span>
          </div>

          <div
            className="pt-list-stack pt-upcoming-scroll"
            data-testid="upcoming-appointments-scroll"
          >
            {upcomingAppointments.length === 0 ? (
              <p className="pt-past-muted">
                No upcoming appointments scheduled. Use the form on the left to
                book a visit.
              </p>
            ) : (
              upcomingAppointments.map((apt) => {
                const doc = specialists.find((d) => d.id === apt.doctorId);
                const docDelay = apt.doctorId
                  ? getDoctorScheduleStatus(apt.doctorId)
                  : null;
                const isPreCheckIn = ["BOOKED", "CONFIRMED"].includes(
                  apt.status,
                );
                const shiftedTime =
                  docDelay?.isDelayed && apt.time
                    ? addMinutesToTimeString(apt.time, docDelay.delayMinutes)
                    : null;
                const colleagueAlternatives = CLINICAL_DOCS.filter(
                  (d) =>
                    d.id !== apt.doctorId &&
                    getDoctorSlots(d.id).some((s) => s.available),
                );
                const pickedSwitchDocId =
                  switchDocChoiceByApt[apt.id] ||
                  colleagueAlternatives[0]?.id ||
                  "";
                const pickedSwitchDoc = specialists.find(
                  (d) => d.id === pickedSwitchDocId,
                );
                const pickedSwitchSlots = pickedSwitchDoc
                  ? getDoctorSlots(pickedSwitchDoc.id).filter((s) => s.available)
                  : [];

                return (
                  <div className="pt-item-row" key={apt.id}>
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <strong>{apt.doctorName}</strong>
                        <span className={`pt-badge ${apt.status}`}>
                          {apt.status.replace("_", " ")}
                        </span>
                        {apt.needsDoctorAssignment && (
                          <span className="pt-badge pt-badge-info">
                            Awaiting Triage Assignment
                          </span>
                        )}
                        <span
                          className={`pt-badge ${
                            apt.consultationPaid ? "PAID" : "UNPAID"
                          }`}
                        >
                          {apt.consultationPaid
                            ? "Paid"
                            : `Fee Due (₹${apt.fee})`}
                        </span>
                      </div>
                      <p
                        style={{
                          fontSize: "0.82rem",
                          color: "var(--brand-primary)",
                        }}
                      >
                        {apt.departmentName} • {apt.room}
                      </p>
                      <p
                        className="mono-code"
                        style={{ fontSize: "0.8rem", marginTop: 4 }}
                      >
                        {apt.date} • {apt.time}
                        {apt.token ? ` • Token ${apt.token}` : ""}
                      </p>
                      {isPreCheckIn && docDelay?.isDelayed && (
                        <div className="pt-delay-banner-inline" role="note">
                          <i className="fa-regular fa-clock" aria-hidden="true"></i>
                          <span>
                            {apt.doctorName} is running{" "}
                            <strong>+{docDelay.delayMinutes}m</strong> late
                            {docDelay.reason ? ` (${docDelay.reason})` : ""}.{" "}
                            {shiftedTime ? `Expected window ~${shiftedTime}.` : ""}
                          </span>
                          {colleagueAlternatives.length > 0 && (
                            <button
                              type="button"
                              className="pt-btn"
                              style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                              aria-expanded={switchDoctorId === apt.id}
                              onClick={() => {
                                setRescheduleId(null);
                                setSwitchDoctorId(
                                  switchDoctorId === apt.id ? null : apt.id,
                                );
                              }}
                            >
                              Switch to Available Doctor
                            </button>
                          )}
                        </div>
                      )}
                      <p
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--ink-muted)",
                          marginTop: 4,
                        }}
                      >
                        {apt.chiefComplaint}
                      </p>
                    </div>

                    {(isPreCheckIn || !apt.consultationPaid) && (
                      <div className="pt-item-actions">
                        {!apt.consultationPaid && (
                          <Link
                            to="/patient/billing"
                            className="pt-btn"
                          >
                            View Invoice
                          </Link>
                        )}
                        {isPreCheckIn && (
                          <>
                            <button
                              type="button"
                              className="pt-btn"
                              onClick={() => {
                                setSwitchDoctorId(null);
                                setRescheduleId(
                                  rescheduleId === apt.id ? null : apt.id,
                                );
                              }}
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              className="pt-btn pt-btn-danger"
                              onClick={() => {
                                cancelAppointment(apt.id);
                                setFeedback({
                                  type: "success",
                                  text: `Cancelled appointment with ${apt.doctorName} (${apt.time}). Slot released.`,
                                });
                              }}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {rescheduleId === apt.id && (
                      <div style={{ width: "100%", marginTop: 6 }}>
                        <p
                          style={{
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            marginBottom: 6,
                          }}
                        >
                          Pick a new time slot:
                        </p>
                        <div className="pt-slot-grid">
                          {(doc
                            ? getDoctorSlots(doc.id)
                            : TRIAGE_WALKIN_SLOTS.map((time) => ({
                                time,
                                available: true,
                              }))
                          )
                            .filter((s) => s.available && s.time !== apt.time)
                            .map((s) => {
                              const slotConflict = appointments.some(
                                (other) =>
                                  other.id !== apt.id &&
                                  ACTIVE_APPOINTMENT_STATUSES.includes(
                                    other.status,
                                  ) &&
                                  other.date === apt.date &&
                                  other.time === s.time,
                              );
                              return (
                                <button
                                  key={s.time}
                                  type="button"
                                  disabled={slotConflict}
                                  className="pt-slot-btn"
                                  onClick={() => {
                                    const res = rescheduleAppointment(
                                      apt.id,
                                      s.time,
                                    );
                                    setRescheduleId(null);
                                    if (res.ok) {
                                      setFeedback({
                                        type: "success",
                                        text: `Rescheduled ${apt.doctorName} to ${s.time}.`,
                                      });
                                    } else {
                                      setFeedback({
                                        type: "error",
                                        text: res.error,
                                      });
                                    }
                                  }}
                                >
                                  {s.time}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {switchDoctorId === apt.id && pickedSwitchDoc && (
                      <div
                        style={{
                          width: "100%",
                          marginTop: 6,
                          padding: 10,
                          borderRadius: 10,
                          border: "1px solid var(--border-subtle)",
                          background: "var(--bg-canvas)",
                          display: "grid",
                          gap: 8,
                        }}
                      >
                        <label
                          htmlFor={`switch-doc-${apt.id}`}
                          style={{ fontSize: "0.76rem", fontWeight: 700 }}
                        >
                          Select available specialist to avoid delay:
                        </label>
                        <select
                          id={`switch-doc-${apt.id}`}
                          className="pt-input"
                          value={pickedSwitchDoc.id}
                          onChange={(e) =>
                            setSwitchDocChoiceByApt((prev) => ({
                              ...prev,
                              [apt.id]: e.target.value,
                            }))
                          }
                        >
                          {colleagueAlternatives.map((altDoc) => {
                            const altDel = getDoctorScheduleStatus(altDoc.id);
                            return (
                              <option key={altDoc.id} value={altDoc.id}>
                                {altDoc.name} — {altDoc.departmentName} (₹
                                {altDoc.fee} •{" "}
                                {altDel.isDelayed
                                  ? `+${altDel.delayMinutes}m`
                                  : "On Time"}
                                )
                              </option>
                            );
                          })}
                        </select>
                        <div className="pt-slot-grid">
                          {pickedSwitchSlots.map((s) => (
                            <button
                              key={s.time}
                              type="button"
                              className="pt-slot-btn"
                              onClick={() => {
                                const res = transferUpcomingAppointment({
                                  appointmentId: apt.id,
                                  nextDoctorId: pickedSwitchDoc.id,
                                  nextTime: s.time,
                                });
                                setSwitchDoctorId(null);
                                setFeedback({
                                  type: res.ok ? "success" : "error",
                                  text: res.ok
                                    ? `Switched visit to ${res.doctorName} (${res.room}) at ${res.time}.`
                                    : res.error,
                                });
                              }}
                            >
                              {s.time}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      <PastAppointmentsPanel pastAppointments={pastAppointments} />
    </div>
  );
}

export default PatientAppointments;
