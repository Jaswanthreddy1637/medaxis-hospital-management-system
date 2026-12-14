import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffSidebarLayout from "../../staff/components/StaffSidebarLayout.jsx";

const ROUTE_META = {
  "/doctor": {
    heading: "Overview & Room Queue",
    description:
      "Monitor ready patients, clinical priority flags, and jump straight into consultation or today's records.",
  },
  "/doctor/consult": {
    heading: "Active Consultation Desk",
    description:
      "Examine triage vitals, enter clinical diagnosis, prescribe medications, and order diagnostic labs.",
  },
  "/doctor/patients": {
    heading: "Today's Visiting Patient Records",
    description:
      "Review full clinical history, documented allergies, and prior lab results for patients visiting today.",
  },
  "/doctor/directory": {
    heading: "All Hospital Patient Directory",
    description:
      "Browse permanent MRN archives, historical visits, and lab findings across all registered hospital patients.",
  },
  "/doctor/prescriptions": {
    heading: "Issued Prescriptions & Refills",
    description:
      "Review active outpatient medications and remaining Pharmacy refill authorizations.",
  },
  "/doctor/orders": {
    heading: "Lab Orders & Diagnostic Results",
    description:
      "Track pending diagnostic tests and review incoming verified biochemistry or ECG findings.",
  },
  "/doctor/schedule": {
    heading: "Completed Visits & OPD Schedule",
    description:
      "Manage consultation slot availability, review physician credentials, and audit finalized visits.",
  },
};

function DoctorLayout() {
  const location = useLocation();
  const { hospitalQueue, staffUser } = useHospitalSession();

  const readyQueueCount = hospitalQueue.filter(
    (q) =>
      q.doctorId === staffUser?.doctorId &&
      ["READY_FOR_DOCTOR", "IN_CONSULTATION"].includes(q.triageStatus),
  ).length;

  const navItems = [
    {
      to: "/doctor",
      label: "Overview & Queue",
      icon: "fa-solid fa-house-medical",
      end: true,
      badge: readyQueueCount > 0 ? readyQueueCount : null,
    },
    {
      to: "/doctor/consult",
      label: "Active Consultation",
      icon: "fa-solid fa-stethoscope",
    },
    {
      to: "/doctor/patients",
      label: "Today's Patient Records",
      icon: "fa-solid fa-clipboard-user",
    },
    {
      to: "/doctor/directory",
      label: "All Patient Directory",
      icon: "fa-solid fa-folder-open",
    },
    {
      to: "/doctor/prescriptions",
      label: "Prescriptions",
      icon: "fa-solid fa-prescription-bottle-medical",
    },
    {
      to: "/doctor/orders",
      label: "Lab Orders & Results",
      icon: "fa-solid fa-flask-vial",
    },
    {
      to: "/doctor/schedule",
      label: "Visits & Schedule",
      icon: "fa-solid fa-calendar-days",
    },
  ];

  const meta = ROUTE_META[location.pathname] || ROUTE_META["/doctor"];

  return (
    <StaffSidebarLayout
      portalTitle="Doctor Consultation Desk"
      portalSubtitle={staffUser?.room ? `${staffUser.room} • OPD` : "OPD Clinic"}
      roleLabel="Attending Physician"
      accentIcon="fa-solid fa-user-doctor"
      navLabel="Doctor Workspace Sidebar"
      navItems={navItems}
      pageHeading={meta.heading}
      pageDescription={meta.description}
    />
  );
}

export default DoctorLayout;
