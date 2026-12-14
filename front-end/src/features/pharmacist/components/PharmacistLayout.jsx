import { useLocation } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffSidebarLayout from "../../staff/components/StaffSidebarLayout.jsx";
import {
  buildPharmacyOrders,
  isActionablePharmacyOrder,
} from "../pharmacistUtils.js";

const ROUTE_META = {
  "/pharmacist": {
    heading: "Prescription Dispensing & Safety Verification",
    description:
      "Verify patient allergies, settle Pharmacy POS bills, check formulary stock, and dispense prescribed medications.",
  },
  "/pharmacist/refills": {
    heading: "Direct Refill Desk & Chronic Care",
    description:
      "Process patient-initiated chronic prescription refills without extra physician visits and verify refill limits.",
  },
  "/pharmacist/pos": {
    heading: "Pharmacy Counter POS & Official Receipts",
    description:
      "Collect medication charges via UPI, Cash, or Card and print stamped hospital pharmacy receipts.",
  },
  "/pharmacist/inventory": {
    heading: "Medicine Stock & Hospital Formulary",
    description:
      "Monitor shelf quantities, batch codes, low-stock reorder alerts, and restock hospital pharmacy inventory.",
  },
};

function PharmacistLayout() {
  const location = useLocation();
  const { patientAccounts, pharmacyStock } = useHospitalSession();

  const orders = buildPharmacyOrders(patientAccounts, pharmacyStock);
  const pendingCount = orders.filter(isActionablePharmacyOrder).length;

  const navItems = [
    {
      to: "/pharmacist",
      label: "Dispensing Queue",
      icon: "fa-solid fa-prescription-bottle-medical",
      end: true,
      badge: pendingCount > 0 ? pendingCount : null,
    },
    {
      to: "/pharmacist/refills",
      label: "Direct Refill Desk",
      icon: "fa-solid fa-rotate",
    },
    {
      to: "/pharmacist/pos",
      label: "Pharmacy POS & Receipts",
      icon: "fa-solid fa-cash-register",
    },
    {
      to: "/pharmacist/inventory",
      label: "Medicine Stock & Formulary",
      icon: "fa-solid fa-boxes-stacked",
    },
  ];

  const meta = ROUTE_META[location.pathname] || ROUTE_META["/pharmacist"];

  return (
    <StaffSidebarLayout
      portalTitle="Pharmacy & Refill POS"
      portalSubtitle="Outpatient Dispensing & Inventory"
      roleLabel="Pharmacist"
      accentIcon="fa-solid fa-pills"
      navLabel="Pharmacist Sidebar"
      navItems={navItems}
      pageHeading={meta.heading}
      pageDescription={meta.description}
    />
  );
}

export default PharmacistLayout;
