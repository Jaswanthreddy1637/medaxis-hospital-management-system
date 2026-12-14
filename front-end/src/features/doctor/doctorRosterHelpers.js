export { sortDoctorQueue } from "../shared/hospitalSessionHelpers.js";

export function getDoctorPatientRoster({
  staffUser,
  hospitalQueue = [],
  patientAccounts = [],
}) {
  const doctorMrns = new Set([
    ...hospitalQueue
      .filter((q) => q.doctorId === staffUser?.doctorId)
      .map((q) => q.patientMrn),
    ...patientAccounts
      .filter(
        (acc) =>
          acc.appointments.some((apt) => apt.doctorId === staffUser?.doctorId) ||
          acc.labOrders.some((lab) => lab.orderedBy === staffUser?.name) ||
          acc.prescriptions.some((rx) => rx.doctorName === staffUser?.name),
      )
      .map((acc) => acc.patient.mrn),
  ]);

  return patientAccounts.filter((acc) => doctorMrns.has(acc.patient.mrn));
}
