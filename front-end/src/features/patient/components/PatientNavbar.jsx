import { NavLink, useNavigate } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

const NAV_ITEMS = [
  { to: "/patient", label: "Overview", icon: "fa-solid fa-house-medical", end: true },
  { to: "/patient/appointments", label: "Appointments", icon: "fa-regular fa-calendar-check" },
  { to: "/patient/records", label: "History & Labs", icon: "fa-solid fa-flask-vial" },
  { to: "/patient/prescriptions", label: "Prescriptions", icon: "fa-solid fa-prescription-bottle-medical" },
  { to: "/patient/billing", label: "Billing", icon: "fa-solid fa-receipt" },
  { to: "/patient/profile", label: "Profile", icon: "fa-regular fa-user" },
];

function PatientNavbar() {
  const { patient, signOut } = useHospitalSession();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate("/");
  }

  return (
    <header className="pt-topbar no-print">
      <div className="pt-container pt-topbar-inner">
        <NavLink to="/patient" className="pt-brand">
          <span className="pt-logo" aria-hidden="true">
            <i className="fa-solid fa-staff-snake"></i>
          </span>
          <div>
            <strong>MedAxis Hospital</strong>
            <span>Patient Portal</span>
          </div>
        </NavLink>

        <nav className="pt-nav" aria-label="Patient portal navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `pt-nav-link ${isActive ? "is-active" : ""}`
              }
            >
              <i className={item.icon}></i>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-user-actions">
          <span className="pt-mrn-chip">{patient.mrn}</span>
          <button
            type="button"
            className="pt-btn pt-btn-primary"
            onClick={() => navigate("/patient/appointments")}
          >
            <i className="fa-regular fa-calendar-plus"></i>
            Book Visit
          </button>
          <button
            type="button"
            className="pt-btn"
            onClick={handleSignOut}
          >
            <i className="fa-solid fa-right-from-bracket"></i>
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}

export default PatientNavbar;
