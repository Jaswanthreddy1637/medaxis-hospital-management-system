import { Outlet } from "react-router-dom";
import PatientNavbar from "./PatientNavbar.jsx";
import "../patient.css";

function PatientLayout() {
  return (
    <div className="patient-shell">
      <PatientNavbar />
      <main className="pt-main">
        <div className="pt-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default PatientLayout;
