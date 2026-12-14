import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffSidebarLayout from "../../staff/components/StaffSidebarLayout.jsx";
import { computeHospitalAnalytics } from "../adminUtils.js";

const ROUTE_META = {
  "/admin": {
    heading: "Hospital Command Overview & Escalations",
    description:
      "Monitor live OPD queues, multi-wing revenue, pharmacy/lab bottlenecks, and hospital-wide staffing.",
  },
  "/admin/departments": {
    heading: "Clinical Wings, Rooms & Doctor Schedules",
    description:
      "Inspect utilization across all 6 clinical wings and centrally adjust specialist room delays or slot holds.",
  },
  "/admin/staff": {
    heading: "Hospital Staff Roster & Shift Directory",
    description:
      "Provision new staff accounts across portals, reassign shift schedules, and toggle active duty availability.",
  },
  "/admin/revenue": {
    heading: "Hospital Revenue & Department Ledger",
    description:
      "Audit Reception consultation/lab collections and Pharmacy POS receipts by payment mode and counter.",
  },
  "/admin/audit": {
    heading: "Cross-Portal Operations Audit Log",
    description:
      "Review real-time activity across Triage Nursing, Doctor Consults, Diagnostics Lab, Pharmacy, and Admin.",
  },
};

function AdminLayout() {
  const location = useLocation();
  const {
    patientAccounts,
    hospitalQueue,
    pharmacyStock,
    staffRoster,
    specialists,
    leaveRequests,
    getDoctorScheduleStatus,
  } = useHospitalSession();

  const analytics = computeHospitalAnalytics({
    patientAccounts,
    hospitalQueue,
    pharmacyStock,
    staffRoster,
    specialists,
    leaveRequests,
    getDoctorScheduleStatus,
  });

  const navItems = [
    {
      to: "/admin",
      label: "Command Overview",
      icon: "fa-solid fa-gauge-high",
      end: true,
      badge:
        analytics.bottlenecks.length > 0 ? analytics.bottlenecks.length : null,
    },
    {
      to: "/admin/departments",
      label: "Departments & Rooms",
      icon: "fa-solid fa-hospital",
    },
    {
      to: "/admin/staff",
      label: "Staff & Shifts Directory",
      icon: "fa-solid fa-users-gear",
      badge:
        analytics.pendingLeaveCount > 0 ? analytics.pendingLeaveCount : null,
    },
    {
      to: "/admin/revenue",
      label: "Revenue & Ledger",
      icon: "fa-solid fa-chart-line",
    },
    {
      to: "/admin/audit",
      label: "Operations Audit Log",
      icon: "fa-solid fa-clipboard-check",
    },
  ];

  const meta = ROUTE_META[location.pathname] || ROUTE_META["/admin"];

  return (
    <StaffSidebarLayout
      portalTitle="Hospital Administration"
      portalSubtitle="MedAxis Operations Command"
      roleLabel="Hospital Admin"
      accentIcon="fa-solid fa-hospital"
      navLabel="Admin Sidebar"
      navItems={navItems}
      pageHeading={meta.heading}
      pageDescription={meta.description}
    />
  );
}

export default AdminLayout;
