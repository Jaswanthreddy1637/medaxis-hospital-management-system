import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffSidebarLayout from "../../staff/components/StaffSidebarLayout.jsx";

const ROUTE_META = {
  "/nurse": {
    heading: "Triage Queue & Vitals Desk",
    description:
      "Record arrival vitals, verify allergy alerts, and assign specialists before doctor consultation.",
  },
  "/nurse/queue": {
    heading: "Priority & Room Routing",
    description:
      "Monitor department waiting queues and escalate urgent or emergency tokens directly to rooms.",
  },
  "/nurse/returns": {
    heading: "Post-Lab Return & Doctor Availability",
    description:
      "Route returning patients with completed lab reports directly to an available doctor (₹0 post-lab review).",
  },
  "/nurse/log": {
    heading: "Completed Triage Log",
    description:
      "Review recorded vital signs, abnormal flags, and shift triage assessments.",
  },
};

function NurseLayout() {
  const location = useLocation();
  const { hospitalQueue } = useHospitalSession();
  const awaitingCount = hospitalQueue.filter(
    (q) => q.triageStatus === "AWAITING_TRIAGE",
  ).length;

  const navItems = [
    {
      to: "/nurse",
      label: "Triage Queue & Vitals",
      icon: "fa-solid fa-heart-pulse",
      end: true,
      badge: awaitingCount > 0 ? awaitingCount : null,
    },
    {
      to: "/nurse/queue",
      label: "Priority & Room Routing",
      icon: "fa-solid fa-sliders",
    },
    {
      to: "/nurse/returns",
      label: "Post-Lab Return Desk",
      icon: "fa-solid fa-file-medical",
    },
    {
      to: "/nurse/log",
      label: "Completed Triage Log",
      icon: "fa-solid fa-clipboard-list",
    },
  ];

  const meta = ROUTE_META[location.pathname] || ROUTE_META["/nurse"];

  return (
    <StaffSidebarLayout
      portalTitle="Triage & Nursing Desk"
      portalSubtitle="Arrival Vitals & Clinical Triage"
      roleLabel="Triage Nurse"
      accentIcon="fa-solid fa-user-nurse"
      navLabel="Triage Nurse Sidebar"
      navItems={navItems}
      pageHeading={meta.heading}
      pageDescription={meta.description}
    />
  );
}

export default NurseLayout;
