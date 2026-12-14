import { Link } from "react-router-dom";
import { SPECIALISTS } from "../../homepage/hospitalData.js";
import { useOptionalHospitalSession } from "../../shared/hospitalSessionContext.jsx";

function PastAppointmentsPanel({ pastAppointments }) {
  const session = useOptionalHospitalSession();
  const specialists = session?.specialists ?? SPECIALISTS;
  return (
    <section
      className="pt-card pt-past-section"
      aria-labelledby="past-appointments-heading"
    >
      <div className="pt-card-head">
        <div>
          <h2 id="past-appointments-heading">
            Past &amp; Cancelled Appointments ({pastAppointments.length})
          </h2>
          <p className="pt-past-subtitle">
            Press any past visit to open its full summary page with doctor
            recommendations, medicines, vitals, and lab tests.
          </p>
        </div>
      </div>

      {pastAppointments.length === 0 ? (
        <p className="pt-past-muted">No past appointments recorded yet.</p>
      ) : (
        <div
          className={`pt-past-grid ${
            pastAppointments.length > 4 ? "pt-past-scroll" : ""
          }`}
          data-testid="past-appointments-scroll"
        >
          {pastAppointments.map((apt) => {
            const doc = specialists.find((d) => d.id === apt.doctorId);
            return (
              <Link
                key={apt.id}
                to={`/patient/appointments/${apt.id}`}
                className="pt-past-row"
              >
                <div className="pt-past-row-top">
                  <div className="pt-past-row-doc">
                    {doc?.imageUrl && (
                      <img
                        src={doc.imageUrl}
                        alt={apt.doctorName}
                        className="pt-doctor-avatar-sm"
                      />
                    )}
                    <div>
                      <strong>{apt.doctorName}</strong>
                      <span>{apt.departmentName}</span>
                    </div>
                  </div>
                  <span className={`pt-badge ${apt.status}`}>
                    {apt.status.replace("_", " ")}
                  </span>
                </div>

                <p className="pt-past-row-date mono-code">
                  {apt.date} • {apt.time}
                  {apt.token ? ` • ${apt.token}` : ""}
                </p>
                <p className="pt-past-row-reason">{apt.chiefComplaint}</p>
                <span className="pt-past-row-cta">
                  View Previous Visit Details →
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default PastAppointmentsPanel;
