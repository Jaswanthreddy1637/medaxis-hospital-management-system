import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffSidebarLayout from "../../staff/components/StaffSidebarLayout.jsx";

const ROUTE_META = {
  "/receptionist": {
    heading: "Check-In Desk & Scheduled Arrivals",
    description:
      "Check in booked patients, issue queue tokens to Nurse Triage, or reschedule & cancel slots.",
  },
  "/receptionist/walkin": {
    heading: "Walk-In Registration & Token Desk",
    description:
      "Generate new hospital MRNs or check in returning walk-in visitors directly into OPD triage.",
  },
  "/receptionist/billing": {
    heading: "Front Desk Fee Counter & Receipts",
    description:
      "Collect consultation and diagnostic lab fees in Cash, UPI, or Card and print official receipts.",
  },
  "/receptionist/patients": {
    heading: "Registered Patient Profiles",
    description:
      "Look up permanent patient MRNs and update contact details, allergies, and emergency contacts.",
  },
  "/receptionist/doctors": {
    heading: "Doctor Schedules & Consultation Rooms",
    description:
      "Check live specialist room numbers, consultation fees, and open slot availability for visitors.",
  },
};

function ReceptionLayout() {
  const location = useLocation();
  const { patientAccounts } = useHospitalSession();

  const pendingArrivalCount = patientAccounts.reduce(
    (sum, acc) =>
      sum +
      acc.appointments.filter((apt) =>
        ["BOOKED", "CONFIRMED"].includes(apt.status),
      ).length,
    0,
  );

  const navItems = [
    {
      to: "/receptionist",
      label: "Check-In & Arrivals",
      icon: "fa-solid fa-clipboard-check",
      end: true,
      badge: pendingArrivalCount > 0 ? pendingArrivalCount : null,
    },
    {
      to: "/receptionist/walkin",
      label: "Walk-In Registration",
      icon: "fa-solid fa-user-plus",
    },
    {
      to: "/receptionist/billing",
      label: "Fee Counter & Billing",
      icon: "fa-solid fa-receipt",
    },
    {
      to: "/receptionist/patients",
      label: "Patient Profiles",
      icon: "fa-solid fa-address-book",
    },
    {
      to: "/receptionist/doctors",
      label: "Doctor Slots & Rooms",
      icon: "fa-solid fa-hospital",
    },
  ];

  const meta =
    ROUTE_META[location.pathname] || ROUTE_META["/receptionist"];

  return (
    <StaffSidebarLayout
      portalTitle="Front Desk & Billing"
      portalSubtitle="OPD Reception & Counter POS"
      roleLabel="Receptionist"
      accentIcon="fa-solid fa-desktop"
      navLabel="Receptionist Sidebar"
      navItems={navItems}
      pageHeading={meta.heading}
      pageDescription={meta.description}
    />
  );
}

export default ReceptionLayout;
