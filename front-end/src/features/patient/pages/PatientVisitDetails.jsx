import { Link, useParams } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

function findVisitPrescription(apt, prescriptions) {
  return prescriptions.find(
    (rx) => rx.issuedDate === apt.date && rx.doctorName === apt.doctorName,
  );
}

function findVisitMedicines(apt, matchedRx) {
  if (matchedRx?.items?.length) return matchedRx.items;
  return apt.prescribedMedicines || [];
}

function findVisitVitals(apt, vitalsHistory) {
  return vitalsHistory.find(
    (v) =>
      (apt.token && v.visitRef === apt.token) ||
      v.date.startsWith(apt.date),
  );
}

function findVisitLabs(apt, labOrders) {
  return labOrders.filter(
    (lab) => lab.orderedDate === apt.date && lab.orderedBy === apt.doctorName,
  );
}

function PatientVisitDetails() {
  const { appointmentId } = useParams();
  const {
    patient,
    appointments,
    prescriptions,
    labOrders,
    vitalsHistory,
    specialists,
  } = useHospitalSession();

  const appointment = appointments.find((apt) => apt.id === appointmentId);

  if (!appointment) {
    return (
      <section className="pt-card">
        <div className="pt-past-empty">
          <div className="pt-past-empty-icon" aria-hidden="true">
            <i className="fa-solid fa-calendar-xmark"></i>
          </div>
          <h2>Past Visit Not Found</h2>
          <p>
            The requested appointment summary could not be found in your patient
            records.
          </p>
          <Link to="/patient/appointments" className="pt-btn pt-btn-primary">
            ← Back to Appointments
          </Link>
        </div>
      </section>
    );
  }

  const doc = specialists.find((d) => d.id === appointment.doctorId);
  const matchedRx = findVisitPrescription(appointment, prescriptions);
  const medicines = findVisitMedicines(appointment, matchedRx);
  const visitVitals = findVisitVitals(appointment, vitalsHistory);
  const visitLabs = findVisitLabs(appointment, labOrders);

  return (
    <div data-testid="past-visit-details-page">
      <div className="pt-visit-topbar no-print">
        <Link to="/patient/appointments" className="pt-btn">
          <i className="fa-solid fa-arrow-left"></i>
          Back to Appointments
        </Link>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            to="/patient/appointments"
            state={{ followUpDoctorId: appointment.doctorId }}
            className="pt-btn"
          >
            <i className="fa-regular fa-calendar-plus"></i>
            Book Follow-Up with {appointment.doctorName}
          </Link>

          <button
            type="button"
            className="pt-btn pt-btn-primary"
            onClick={() => window.print()}
          >
            <i className="fa-solid fa-print"></i>
            Print Visit Summary
          </button>
        </div>
      </div>

      <div className="pt-page-head">
        <div>
          <span className="pt-kicker">Past Consultation Summary</span>
          <h1>
            {appointment.departmentName} — {appointment.date}
          </h1>
          <p>
            Patient: <strong>{patient.fullName}</strong> ({patient.mrn}) •{" "}
            {appointment.time}
            {appointment.token ? ` • Token ${appointment.token}` : ""}
          </p>
        </div>
        <span className={`pt-badge ${appointment.status}`}>
          {appointment.status.replace("_", " ")}
        </span>
      </div>

      <div className="pt-grid-2">
        {/* ── Left Column: Attending Doctor, Diagnosis & Recommendations ── */}
        <section className="pt-card pt-visit-col">
          <div className="pt-doctor-preview">
            {doc?.imageUrl && (
              <img
                src={doc.imageUrl}
                alt={appointment.doctorName}
                className="pt-doctor-avatar"
              />
            )}
            <div className="pt-doctor-meta">
              <strong>{appointment.doctorName}</strong>
              <span>{doc?.qualifications || appointment.departmentName}</span>
              <div className="pt-doctor-tags">
                <span className="pt-badge pt-badge-info">
                  {appointment.room}
                </span>
                {doc?.experience && (
                  <span className="pt-badge pt-badge-neutral">
                    {doc.experience}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-past-block">
            <h2>Reason &amp; Clinical Diagnosis</h2>
            <p className="pt-past-complaint">
              <strong>Chief Complaint:</strong> {appointment.chiefComplaint}
            </p>
            {appointment.status === "CANCELLED" ? (
              <p className="pt-past-muted">
                This appointment was cancelled prior to consultation. No doctor
                recommendations or prescriptions were issued.
              </p>
            ) : (
              <>
                <p className="pt-past-diagnosis">
                  <strong>Diagnosis:</strong>{" "}
                  {appointment.diagnosis ||
                    "Outpatient clinical evaluation completed."}
                </p>
                {appointment.clinicalNotes && (
                  <p className="pt-past-notes">{appointment.clinicalNotes}</p>
                )}
              </>
            )}
          </div>

          {appointment.status === "COMPLETED" && (
            <div className="pt-past-block">
              <h2>Doctor Recommendations &amp; Follow-Up</h2>
              {appointment.recommendations?.length ? (
                <ul className="pt-past-rec-list">
                  {appointment.recommendations.map((rec) => (
                    <li key={rec}>
                      <i className="fa-solid fa-circle-check"></i>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pt-past-notes">
                  {appointment.clinicalNotes ||
                    "Follow prescribed treatment schedule and contact OPD if symptoms persist."}
                </p>
              )}

              {appointment.followUpNote && (
                <p className="pt-past-followup">
                  <i className="fa-regular fa-calendar"></i>{" "}
                  {appointment.followUpNote}
                </p>
              )}
            </div>
          )}
        </section>

        {/* ── Right Column: Prescribed Medicines, Vitals & Lab Findings ── */}
        <section className="pt-card pt-visit-col">
          {appointment.status !== "COMPLETED" ? (
            <div className="pt-past-empty">
              <div className="pt-past-empty-icon" aria-hidden="true">
                <i className="fa-regular fa-note-sticky"></i>
              </div>
              <h3>No Clinical Orders Recorded</h3>
              <p>
                Prescriptions, nurse vitals, and lab findings are generated once
                a consultation is completed.
              </p>
            </div>
          ) : (
            <>
              <div className="pt-past-subhead">
                <h2>Prescribed Medicines</h2>
                {matchedRx && (
                  <Link
                    to="/patient/prescriptions"
                    className="pt-inline-link no-print"
                  >
                    Open Prescriptions &amp; Refills →
                  </Link>
                )}
              </div>

              {medicines.length > 0 ? (
                <div className="pt-past-med-list">
                  {medicines.map((med) => (
                    <div className="pt-past-med-item" key={med.name}>
                      <div>
                        <strong>{med.name}</strong>
                        <span>
                          {med.dosage} • {med.frequency}
                        </span>
                      </div>
                      <span className="pt-badge STANDARD">{med.duration}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="pt-past-muted">
                  No medications were prescribed during this visit.
                </p>
              )}

              <div className="pt-past-block">
                <div className="pt-past-subhead">
                  <h2>Nurse Triage Vitals</h2>
                  {visitVitals?.nurseName && (
                    <span className="pt-past-muted">
                      Logged by {visitVitals.nurseName}
                    </span>
                  )}
                </div>

                {visitVitals ? (
                  <>
                    <div className="pt-vitals-grid">
                      <div className="pt-vital-box">
                        <span>Blood Pressure</span>
                        <strong>{visitVitals.bp}</strong>
                      </div>
                      <div className="pt-vital-box">
                        <span>Heart Rate</span>
                        <strong>{visitVitals.heartRate}</strong>
                      </div>
                      <div className="pt-vital-box">
                        <span>Temperature</span>
                        <strong>{visitVitals.tempC}</strong>
                      </div>
                      <div className="pt-vital-box">
                        <span>SpO2</span>
                        <strong>{visitVitals.spo2}</strong>
                      </div>
                      <div className="pt-vital-box">
                        <span>Weight</span>
                        <strong>{visitVitals.weightKg}</strong>
                      </div>
                      <div className="pt-vital-box">
                        <span>Pain Score</span>
                        <strong>{visitVitals.painScore}</strong>
                      </div>
                    </div>
                    {visitVitals.notes && (
                      <p className="pt-past-notes">{visitVitals.notes}</p>
                    )}
                  </>
                ) : (
                  <p className="pt-past-muted">
                    No triage vitals recorded on file for this visit.
                  </p>
                )}
              </div>

              <div className="pt-past-block">
                <div className="pt-past-subhead">
                  <h2>Ordered Lab Tests</h2>
                  <Link to="/patient/records" className="pt-inline-link no-print">
                    Open History &amp; Labs →
                  </Link>
                </div>

                {visitLabs.length > 0 ? (
                  visitLabs.map((lab) => (
                    <div className="pt-visit-lab-card" key={lab.id}>
                      <div className="pt-past-lab-box">
                        <div>
                          <strong>{lab.testName}</strong>
                          <span>{lab.summary}</span>
                        </div>
                        <span className={`pt-badge ${lab.status}`}>
                          {lab.status.replaceAll("_", " ")}
                        </span>
                      </div>

                      {lab.findings?.length > 0 && (
                        <div className="pt-table-wrap">
                          <table className="pt-table">
                            <thead>
                              <tr>
                                <th>Parameter</th>
                                <th>Result</th>
                                <th>Range</th>
                                <th>Flag</th>
                              </tr>
                            </thead>
                            <tbody>
                              {lab.findings.map((row) => (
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
                      )}
                    </div>
                  ))
                ) : (
                  <p className="pt-past-muted">
                    No laboratory tests were ordered during this visit.
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default PatientVisitDetails;
