import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffSidebarLayout from "../../staff/components/StaffSidebarLayout.jsx";

const ROUTE_META = {
  "/lab": {
    heading: "Sample Collection & Payment Gate",
    description:
      "Verify Reception fee clearance, barcode patient specimens, and move paid tests into lab analysis.",
  },
  "/lab/analysis": {
    heading: "Diagnostic Result Entry & Verification",
    description:
      "Enter biomarker measurements, flag High/Low values, and verify reports for Doctor and Nurse review.",
  },
  "/lab/verified": {
    heading: "Verified Lab Reports Archive",
    description:
      "Review published diagnostic results synced across OPD portals and print official paper lab reports.",
  },
  "/lab/catalog": {
    heading: "Diagnostic Test Catalog & Panels",
    description:
      "Inspect standard hospital lab fee schedules, expected reference parameters, and live test load.",
  },
};

function LabLayout() {
  const location = useLocation();
  const { patientAccounts } = useHospitalSession();

  const readyForSampleCount = patientAccounts.reduce(
    (sum, acc) =>
      sum +
      acc.labOrders.filter((lab) => lab.status === "READY_FOR_SAMPLE").length,
    0,
  );

  const navItems = [
    {
      to: "/lab",
      label: "Sample Collection",
      icon: "fa-solid fa-vial",
      end: true,
      badge: readyForSampleCount > 0 ? readyForSampleCount : null,
    },
    {
      to: "/lab/analysis",
      label: "Result Entry & Verify",
      icon: "fa-solid fa-microscope",
    },
    {
      to: "/lab/verified",
      label: "Verified Reports",
      icon: "fa-solid fa-file-medical",
    },
    {
      to: "/lab/catalog",
      label: "Lab Test Catalog",
      icon: "fa-solid fa-list-check",
    },
  ];

  const meta = ROUTE_META[location.pathname] || ROUTE_META["/lab"];

  return (
    <StaffSidebarLayout
      portalTitle="Diagnostics & Lab"
      portalSubtitle="Specimen & Pathology Wing"
      roleLabel="Lab Tech"
      accentIcon="fa-solid fa-flask-vial"
      navLabel="Diagnostic Lab Sidebar"
      navItems={navItems}
      pageHeading={meta.heading}
      pageDescription={meta.description}
    />
  );
}

export default LabLayout;
