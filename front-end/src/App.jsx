import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./features/homepage/HomePage.jsx";
import { useHospitalSession } from "./features/shared/hospitalSessionContext.jsx";
import PatientLayout from "./features/patient/components/PatientLayout.jsx";
import PatientDashboard from "./features/patient/pages/PatientDashboard.jsx";
import PatientAppointments from "./features/patient/pages/PatientAppointments.jsx";
import PatientVisitDetails from "./features/patient/pages/PatientVisitDetails.jsx";
import PatientRecords from "./features/patient/pages/PatientRecords.jsx";
import PatientPrescriptions from "./features/patient/pages/PatientPrescriptions.jsx";
import PatientBilling from "./features/patient/pages/PatientBilling.jsx";
import PatientProfile from "./features/patient/pages/PatientProfile.jsx";
import NurseLayout from "./features/nurse/components/NurseLayout.jsx";
import NurseTriageQueuePage from "./features/nurse/pages/NurseTriageQueuePage.jsx";
import NurseRoutingBoardPage from "./features/nurse/pages/NurseRoutingBoardPage.jsx";
import NursePostLabReturnPage from "./features/nurse/pages/NursePostLabReturnPage.jsx";
import NurseVitalsLogPage from "./features/nurse/pages/NurseVitalsLogPage.jsx";
import DoctorLayout from "./features/doctor/components/DoctorLayout.jsx";
import DoctorOverviewQueuePage from "./features/doctor/pages/DoctorOverviewQueuePage.jsx";
import DoctorConsultationPadPage from "./features/doctor/pages/DoctorConsultationPadPage.jsx";
import DoctorPatientChartsPage from "./features/doctor/pages/DoctorPatientChartsPage.jsx";
import DoctorPrescriptionsPage from "./features/doctor/pages/DoctorPrescriptionsPage.jsx";
import DoctorOrdersLabsPage from "./features/doctor/pages/DoctorOrdersLabsPage.jsx";
import DoctorCompletedVisitsPage from "./features/doctor/pages/DoctorCompletedVisitsPage.jsx";
import ReceptionLayout from "./features/receptionist/components/ReceptionLayout.jsx";
import ReceptionCheckInPage from "./features/receptionist/pages/ReceptionCheckInPage.jsx";
import ReceptionWalkInPage from "./features/receptionist/pages/ReceptionWalkInPage.jsx";
import ReceptionBillingPage from "./features/receptionist/pages/ReceptionBillingPage.jsx";
import ReceptionPatientRecordsPage from "./features/receptionist/pages/ReceptionPatientRecordsPage.jsx";
import ReceptionDoctorSlotsPage from "./features/receptionist/pages/ReceptionDoctorSlotsPage.jsx";
import LabLayout from "./features/lab/components/LabLayout.jsx";
import LabCollectionQueuePage from "./features/lab/pages/LabCollectionQueuePage.jsx";
import LabResultsEntryPage from "./features/lab/pages/LabResultsEntryPage.jsx";
import LabVerifiedReportsPage from "./features/lab/pages/LabVerifiedReportsPage.jsx";
import LabTestCatalogPage from "./features/lab/pages/LabTestCatalogPage.jsx";
import PharmacistLayout from "./features/pharmacist/components/PharmacistLayout.jsx";
import PharmacyDispenseQueuePage from "./features/pharmacist/pages/PharmacyDispenseQueuePage.jsx";
import PharmacyRefillsPage from "./features/pharmacist/pages/PharmacyRefillsPage.jsx";
import PharmacyPosBillingPage from "./features/pharmacist/pages/PharmacyPosBillingPage.jsx";
import PharmacyInventoryPage from "./features/pharmacist/pages/PharmacyInventoryPage.jsx";
import AdminLayout from "./features/admin/components/AdminLayout.jsx";
import AdminOverviewPage from "./features/admin/pages/AdminOverviewPage.jsx";
import AdminDepartmentsPage from "./features/admin/pages/AdminDepartmentsPage.jsx";
import AdminStaffDirectoryPage from "./features/admin/pages/AdminStaffDirectoryPage.jsx";
import AdminRevenueLedgerPage from "./features/admin/pages/AdminRevenueLedgerPage.jsx";
import AdminAuditLogPage from "./features/admin/pages/AdminAuditLogPage.jsx";

function RequireRole({ allowedRole, children }) {
  const { isAuthenticated, role } = useHospitalSession();
  if (!isAuthenticated || role !== allowedRole) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route
        path="/patient"
        element={
          <RequireRole allowedRole="patient">
            <PatientLayout />
          </RequireRole>
        }
      >
        <Route index element={<PatientDashboard />} />
        <Route path="appointments" element={<PatientAppointments />} />
        <Route
          path="appointments/:appointmentId"
          element={<PatientVisitDetails />}
        />
        <Route path="records" element={<PatientRecords />} />
        <Route path="prescriptions" element={<PatientPrescriptions />} />
        <Route path="billing" element={<PatientBilling />} />
        <Route path="profile" element={<PatientProfile />} />
      </Route>

      <Route
        path="/nurse"
        element={
          <RequireRole allowedRole="nurse">
            <NurseLayout />
          </RequireRole>
        }
      >
        <Route index element={<NurseTriageQueuePage />} />
        <Route path="queue" element={<NurseRoutingBoardPage />} />
        <Route path="returns" element={<NursePostLabReturnPage />} />
        <Route path="log" element={<NurseVitalsLogPage />} />
      </Route>

      <Route
        path="/doctor"
        element={
          <RequireRole allowedRole="doctor">
            <DoctorLayout />
          </RequireRole>
        }
      >
        <Route index element={<DoctorOverviewQueuePage />} />
        <Route path="consult" element={<DoctorConsultationPadPage />} />
        <Route
          path="patients"
          element={<DoctorPatientChartsPage key="today" mode="today" />}
        />
        <Route
          path="directory"
          element={<DoctorPatientChartsPage key="all" mode="all" />}
        />
        <Route path="prescriptions" element={<DoctorPrescriptionsPage />} />
        <Route path="orders" element={<DoctorOrdersLabsPage />} />
        <Route path="schedule" element={<DoctorCompletedVisitsPage />} />
      </Route>

      <Route
        path="/receptionist"
        element={
          <RequireRole allowedRole="receptionist">
            <ReceptionLayout />
          </RequireRole>
        }
      >
        <Route index element={<ReceptionCheckInPage />} />
        <Route path="walkin" element={<ReceptionWalkInPage />} />
        <Route path="billing" element={<ReceptionBillingPage />} />
        <Route path="patients" element={<ReceptionPatientRecordsPage />} />
        <Route path="doctors" element={<ReceptionDoctorSlotsPage />} />
      </Route>

      <Route
        path="/lab"
        element={
          <RequireRole allowedRole="lab">
            <LabLayout />
          </RequireRole>
        }
      >
        <Route index element={<LabCollectionQueuePage />} />
        <Route path="analysis" element={<LabResultsEntryPage />} />
        <Route path="verified" element={<LabVerifiedReportsPage />} />
        <Route path="catalog" element={<LabTestCatalogPage />} />
      </Route>

      <Route
        path="/pharmacist"
        element={
          <RequireRole allowedRole="pharmacist">
            <PharmacistLayout />
          </RequireRole>
        }
      >
        <Route index element={<PharmacyDispenseQueuePage />} />
        <Route path="refills" element={<PharmacyRefillsPage />} />
        <Route path="pos" element={<PharmacyPosBillingPage />} />
        <Route path="inventory" element={<PharmacyInventoryPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireRole allowedRole="admin">
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<AdminOverviewPage />} />
        <Route path="departments" element={<AdminDepartmentsPage />} />
        <Route path="staff" element={<AdminStaffDirectoryPage />} />
        <Route path="revenue" element={<AdminRevenueLedgerPage />} />
        <Route path="audit" element={<AdminAuditLogPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
