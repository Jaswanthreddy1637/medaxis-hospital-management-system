import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DEPARTMENTS, SPECIALISTS } from "../homepage/hospitalData.js";
import {
  apiRequest,
  isBackendSyncEnabled,
  setStoredAuthToken,
  syncBackendInBackground,
} from "./apiClient.js";
import {
  ACCOUNTS_STORAGE_KEY,
  ACTIVE_APPOINTMENT_STATUSES,
  ADMIN_AUDIT_STORAGE_KEY,
  CONSULTATIONS_STORAGE_KEY,
  CUSTOM_SLOTS_STORAGE_KEY,
  DEFAULT_PATIENT_LOGIN,
  DEPT_FEES_STORAGE_KEY,
  DOCTOR_DELAYS_STORAGE_KEY,
  GENERAL_TRIAGE_FEE,
  INITIAL_PATIENT,
  LAB_TEST_CATALOG,
  LEAVE_REQUESTS_STORAGE_KEY,
  PHARMACY_STOCK_STORAGE_KEY,
  PRIORITY_OPTIONS,
  QUEUE_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  STAFF_ROSTER_STORAGE_KEY,
  TRIAGE_LOG_STORAGE_KEY,
  applyPaymentToAccount,
  applyPaymentsToAccount,
  computeAgeLabel,
  computeQueueWaitMetrics,
  findAllergyMedConflicts,
  findMatchingPatientAccount,
  formatClockMinutes,
  generateQueueToken,
  generateUniqueMrn,
  getBookingRestriction,
  getDoctorScheduleStatus as readDoctorScheduleStatus,
  loadInitialAccounts,
  loadInitialAdminAuditLog,
  loadInitialConsultations,
  loadInitialLeaveRequests,
  loadInitialPharmacyStock,
  loadInitialQueue,
  loadInitialSession,
  loadInitialStaffRoster,
  loadInitialTriageLog,
  parseClockMinutes,
  safeReadStorage,
  safeWriteStorage,
  validateAndBuildVitalEntry,
  validateMedicineRows,
} from "./hospitalSessionHelpers.js";

const SLOT_OVERRIDES_STORAGE_KEY = "medaxis_doctor_slot_overrides_v1";

const HospitalSessionContext = createContext(null);

export function HospitalSessionProvider({ children }) {
  const [accounts, setAccounts] = useState(loadInitialAccounts);
  const [hospitalQueue, setHospitalQueue] = useState(loadInitialQueue);
  const [triageLog, setTriageLog] = useState(loadInitialTriageLog);
  const [doctorConsultations, setDoctorConsultations] = useState(
    loadInitialConsultations,
  );
  const [slotOverrides, setSlotOverrides] = useState(() =>
    safeReadStorage(SLOT_OVERRIDES_STORAGE_KEY, {}),
  );
  const [customDoctorSlots, setCustomDoctorSlots] = useState(() =>
    safeReadStorage(CUSTOM_SLOTS_STORAGE_KEY, {}),
  );
  const [doctorDelays, setDoctorDelays] = useState(() =>
    safeReadStorage(DOCTOR_DELAYS_STORAGE_KEY, {}),
  );
  const [pharmacyStock, setPharmacyStock] = useState(loadInitialPharmacyStock);
  const [staffRoster, setStaffRoster] = useState(loadInitialStaffRoster);
  const [adminAuditLog, setAdminAuditLog] = useState(loadInitialAdminAuditLog);
  const [leaveRequests, setLeaveRequests] = useState(loadInitialLeaveRequests);
  const [departmentFees, setDepartmentFees] = useState(() =>
    safeReadStorage(DEPT_FEES_STORAGE_KEY, {}),
  );
  const [session, setSession] = useState(() => loadInitialSession(accounts));
  const [pendingLandingSlot, setPendingLandingSlot] = useState(null);
  const [doctorFocusedQueueId, setDoctorFocusedQueueId] = useState(null);

  useEffect(() => {
    safeWriteStorage(PHARMACY_STOCK_STORAGE_KEY, pharmacyStock);
  }, [pharmacyStock]);

  useEffect(() => {
    safeWriteStorage(STAFF_ROSTER_STORAGE_KEY, staffRoster);
  }, [staffRoster]);

  useEffect(() => {
    safeWriteStorage(ADMIN_AUDIT_STORAGE_KEY, adminAuditLog);
  }, [adminAuditLog]);

  useEffect(() => {
    safeWriteStorage(LEAVE_REQUESTS_STORAGE_KEY, leaveRequests);
  }, [leaveRequests]);

  useEffect(() => {
    safeWriteStorage(DEPT_FEES_STORAGE_KEY, departmentFees);
  }, [departmentFees]);

  useEffect(() => {
    safeWriteStorage(ACCOUNTS_STORAGE_KEY, accounts);
  }, [accounts]);

  useEffect(() => {
    safeWriteStorage(QUEUE_STORAGE_KEY, hospitalQueue);
  }, [hospitalQueue]);

  useEffect(() => {
    safeWriteStorage(TRIAGE_LOG_STORAGE_KEY, triageLog);
  }, [triageLog]);

  useEffect(() => {
    safeWriteStorage(CONSULTATIONS_STORAGE_KEY, doctorConsultations);
  }, [doctorConsultations]);

  useEffect(() => {
    safeWriteStorage(SLOT_OVERRIDES_STORAGE_KEY, slotOverrides);
  }, [slotOverrides]);

  useEffect(() => {
    safeWriteStorage(CUSTOM_SLOTS_STORAGE_KEY, customDoctorSlots);
  }, [customDoctorSlots]);

  useEffect(() => {
    safeWriteStorage(DOCTOR_DELAYS_STORAGE_KEY, doctorDelays);
  }, [doctorDelays]);

  useEffect(() => {
    safeWriteStorage(
      SESSION_STORAGE_KEY,
      session.isAuthenticated ? session : null,
    );
  }, [session]);

  function applyBackendSnapshot(data) {
    if (!data || !data.ok) return;
    if (Array.isArray(data.departments)) {
      const overrides = {};
      for (const d of data.departments) {
        if (Number(d.fee) > 0) overrides[d.id] = Number(d.fee);
      }
      setDepartmentFees(overrides);
    }
    if (data.doctorDelays) setDoctorDelays(data.doctorDelays);
    if (data.slotOverrides) setSlotOverrides(data.slotOverrides);
    if (data.customDoctorSlots) setCustomDoctorSlots(data.customDoctorSlots);
    if (Array.isArray(data.pharmacyStock)) setPharmacyStock(data.pharmacyStock);
    if (Array.isArray(data.hospitalQueue)) setHospitalQueue(data.hospitalQueue);
    if (Array.isArray(data.triageLog)) setTriageLog(data.triageLog);
    if (Array.isArray(data.doctorConsultations)) {
      setDoctorConsultations(data.doctorConsultations);
    }
    if (Array.isArray(data.leaveRequests)) setLeaveRequests(data.leaveRequests);
    if (Array.isArray(data.adminAuditLog)) setAdminAuditLog(data.adminAuditLog);
    if (Array.isArray(data.patientAccounts) && data.patientAccounts.length > 0) {
      setAccounts((prev) =>
        data.patientAccounts.map((remoteAcc) => {
          const localMatch = prev.find(
            (p) => p.patient.mrn === remoteAcc.patient.mrn,
          );
          return {
            ...remoteAcc,
            password: localMatch?.password || DEFAULT_PATIENT_LOGIN.password,
          };
        }),
      );
    }
    if (data.account) {
      setAccounts((prev) => {
        const exists = prev.some(
          (a) => a.patient.mrn === data.account.patient.mrn,
        );
        if (!exists) {
          return [
            ...prev,
            { ...data.account, password: DEFAULT_PATIENT_LOGIN.password },
          ];
        }
        return prev.map((a) =>
          a.patient.mrn === data.account.patient.mrn
            ? { ...data.account, password: a.password }
            : a,
        );
      });
    }
  }

  useEffect(() => {
    if (!isBackendSyncEnabled()) return;
    let cancelled = false;
    apiRequest("/api/bootstrap").then((res) => {
      if (!cancelled && res?.ok && res.data) {
        applyBackendSnapshot(res.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const liveHospitalQueue = useMemo(
    () =>
      hospitalQueue.map((entry) => ({
        ...entry,
        ...computeQueueWaitMetrics({
          entry,
          hospitalQueue,
          doctorDelays,
        }),
      })),
    [hospitalQueue, doctorDelays],
  );

  const departments = useMemo(
    () =>
      DEPARTMENTS.map((dept) => {
        const overrideFee = Number(departmentFees[dept.id]);
        return overrideFee > 0 ? { ...dept, fee: overrideFee } : dept;
      }),
    [departmentFees],
  );

  const specialists = useMemo(() => {
    const baseSpecialists = SPECIALISTS.map((sp) => {
      const rosterMatch = staffRoster.find(
        (m) => m.role === "doctor" && m.doctorId === sp.id,
      );
      const nextDeptId = rosterMatch?.departmentId || sp.departmentId;
      const nextDept = departments.find((d) => d.id === nextDeptId);
      const overrideDeptFee = Number(departmentFees[nextDeptId]);
      const resolvedFee =
        Number(rosterMatch?.fee) > 0
          ? Number(rosterMatch.fee)
          : overrideDeptFee > 0
            ? overrideDeptFee
            : sp.fee;
      return {
        ...sp,
        departmentId: nextDeptId,
        departmentName:
          nextDept?.name?.split("&")[0]?.trim() || sp.departmentName,
        room: rosterMatch?.room || sp.room,
        fee: resolvedFee,
      };
    });

    const addedDoctors = staffRoster
      .filter(
        (member) =>
          member.role === "doctor" &&
          member.active !== false &&
          !SPECIALISTS.some((sp) => sp.id === member.doctorId),
      )
      .map((member) => {
        const dept = departments.find((d) => d.id === member.departmentId);
        return {
          id: member.doctorId,
          name: member.name,
          imageUrl: "/doctors/dr-rao.jpg",
          qualifications: member.qualifications || "MBBS, MD",
          departmentId: member.departmentId || "general-medicine",
          departmentName:
            dept?.name?.split("&")[0]?.trim() ||
            member.department ||
            "General Medicine",
          specialization: member.department || "Attending Consultant",
          room: member.room || "Room 109",
          experience: "Attending Consultant",
          casesServed: "Accepting OPD Visits",
          languages: "English, Hindi",
          bio: `Attending specialist provisioned via Hospital Administration (${member.shift}).`,
          fee: Number(member.fee) || dept?.fee || 600,
          slots: [
            { time: "10:00 AM", available: true },
            { time: "10:30 AM", available: true },
            { time: "11:00 AM", available: true },
            { time: "11:30 AM", available: true },
          ],
        };
      });
    return [...baseSpecialists, ...addedDoctors];
  }, [staffRoster, departments, departmentFees]);

  const enrichedAccounts = useMemo(() => {
    const queueByToken = new Map(
      liveHospitalQueue.map((item) => [item.token, item]),
    );
    return accounts.map((acc) => {
      if (!acc.liveQueue) return acc;
      const matched = queueByToken.get(acc.liveQueue.token);
      if (!matched) {
        const matchedDoc = specialists.find(
          (d) => d.name === acc.liveQueue.doctorName,
        );
        const delayInfo = readDoctorScheduleStatus(doctorDelays, matchedDoc?.id);
        return {
          ...acc,
          liveQueue: {
            ...acc.liveQueue,
            doctorDelayMinutes: delayInfo.delayMinutes,
            doctorDelayReason: delayInfo.reason,
            doctorStatus: delayInfo.status,
          },
        };
      }
      return {
        ...acc,
        liveQueue: {
          ...acc.liveQueue,
          patientsAhead: matched.patientsAhead,
          estimatedWaitMinutes: matched.waitMinutes,
          expectedCallTime: matched.expectedCallTime,
          doctorDelayMinutes: matched.doctorDelayMinutes,
          doctorDelayReason: matched.doctorDelayReason,
          doctorStatus: matched.doctorStatus,
        },
      };
    });
  }, [accounts, liveHospitalQueue, doctorDelays]);

  const activeAccount =
    session.isAuthenticated && session.role === "patient"
      ? enrichedAccounts.find((acc) => acc.patient.mrn === session.activeMrn) ||
        null
      : null;

  const staffUser =
    session.isAuthenticated && session.role !== "patient"
      ? staffRoster.find(
          (staff) =>
            staff.staffId === session.staffId &&
            staff.role === session.role &&
            staff.active !== false,
        ) || null
      : null;

  const patient = activeAccount?.patient || INITIAL_PATIENT;
  const appointments = activeAccount?.appointments || [];
  const liveQueue = activeAccount?.liveQueue || null;
  const vitalsHistory = activeAccount?.vitalsHistory || [];
  const labOrders = activeAccount?.labOrders || [];
  const prescriptions = activeAccount?.prescriptions || [];
  const invoices = activeAccount?.invoices || [];

  function updateActiveAccount(updaterFn) {
    if (!session.activeMrn) return;
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === session.activeMrn ? updaterFn(acc) : acc,
      ),
    );
  }

  function signInAsPatient({
    identifier,
    emailOrPhone,
    password,
    pendingBooking,
  }) {
    const lookupKey = String(identifier ?? emailOrPhone ?? "").trim();
    const matched = findMatchingPatientAccount(accounts, lookupKey);

    if (!matched || matched.password !== password) {
      return {
        ok: false,
        error:
          "Invalid email, phone/MRN, or password. Please verify your credentials or register a new patient account.",
      };
    }

    const nextSession = {
      isAuthenticated: true,
      role: "patient",
      activeMrn: matched.patient.mrn,
      staffId: null,
    };
    safeWriteStorage(SESSION_STORAGE_KEY, nextSession);
    setPendingLandingSlot(pendingBooking || null);
    setSession(nextSession);
    syncBackendInBackground(
      "/api/auth/patient/login",
      { method: "POST", body: { identifier: lookupKey, password } },
      (data) => {
        if (data?.token) setStoredAuthToken(data.token);
        applyBackendSnapshot(data);
      },
    );
    return { ok: true, patient: matched.patient };
  }

  function signInAsStaff({ role, identifier, password }) {
    const cleaned = String(identifier || "").trim().toLowerCase();
    const matched = staffRoster.find(
      (staff) =>
        staff.role === role &&
        (staff.email.toLowerCase() === cleaned ||
          staff.staffId.toLowerCase() === cleaned),
    );

    if (!matched || matched.password !== password) {
      return {
        ok: false,
        error:
          "Invalid staff ID, email, or password. Please verify your credentials.",
      };
    }

    if (matched.active === false) {
      return {
        ok: false,
        error:
          "This staff account is currently marked On Leave / Inactive by Hospital Administration.",
      };
    }

    const nextSession = {
      isAuthenticated: true,
      role: matched.role,
      activeMrn: null,
      staffId: matched.staffId,
    };
    safeWriteStorage(SESSION_STORAGE_KEY, nextSession);
    setPendingLandingSlot(null);
    setSession(nextSession);
    syncBackendInBackground(
      "/api/auth/staff/login",
      { method: "POST", body: { role, identifier, password } },
      (data) => {
        if (data?.token) setStoredAuthToken(data.token);
        if (data?.snapshot) applyBackendSnapshot(data.snapshot);
      },
    );
    return { ok: true, staff: matched };
  }

  function registerPatient({
    fullName,
    phone,
    email,
    dob,
    gender,
    bloodGroup,
    allergies,
    emergencyContact,
    password,
    pendingBooking,
  }) {
    const cleanedName = String(fullName || "").trim();
    const cleanedPhone = String(phone || "").trim();
    const cleanedEmail = String(email || "").trim();

    if (!cleanedName || !cleanedPhone || !cleanedEmail || !dob) {
      return {
        ok: false,
        error: "Please fill in your full name, phone number, email, and date of birth.",
      };
    }

    if (!password || password.length < 6) {
      return {
        ok: false,
        error: "Please create a password with at least 6 characters.",
      };
    }

    const existingEmail = findMatchingPatientAccount(accounts, cleanedEmail);
    const existingPhone = findMatchingPatientAccount(accounts, cleanedPhone);
    if (existingEmail || existingPhone) {
      return {
        ok: false,
        error:
          "An account with this email or phone number already exists. Please sign in instead.",
      };
    }

    const generatedMrn = generateUniqueMrn(accounts);

    const newAccount = {
      password,
      patient: {
        mrn: generatedMrn,
        fullName: cleanedName,
        phone: cleanedPhone,
        email: cleanedEmail,
        dob,
        gender: gender || "Prefer not to say",
        bloodGroup: bloodGroup || "Unknown",
        allergies: String(allergies || "").trim() || "None listed",
        emergencyContact:
          String(emergencyContact || "").trim() || "Not added yet",
        hasEmergencyDebt: false,
      },
      appointments: [],
      liveQueue: null,
      vitalsHistory: [],
      labOrders: [],
      prescriptions: [],
      invoices: [],
    };

    const nextAccounts = [...accounts, newAccount];
    const nextSession = {
      isAuthenticated: true,
      role: "patient",
      activeMrn: newAccount.patient.mrn,
      staffId: null,
    };

    safeWriteStorage(ACCOUNTS_STORAGE_KEY, nextAccounts);
    safeWriteStorage(SESSION_STORAGE_KEY, nextSession);
    setAccounts(nextAccounts);
    setPendingLandingSlot(pendingBooking || null);
    setSession(nextSession);
    syncBackendInBackground(
      "/api/auth/patient/register",
      {
        method: "POST",
        body: {
          fullName: cleanedName,
          phone: cleanedPhone,
          email: cleanedEmail,
          dob,
          gender,
          bloodGroup,
          password,
        },
      },
      (data) => {
        if (data?.token) setStoredAuthToken(data.token);
      },
    );
    return { ok: true, patient: newAccount.patient };
  }

  function signOut() {
    safeWriteStorage(SESSION_STORAGE_KEY, null);
    setStoredAuthToken(null);
    setSession({
      isAuthenticated: false,
      role: null,
      activeMrn: null,
      staffId: null,
    });
    setPendingLandingSlot(null);
  }

  function selectPendingLandingSlot(slotSelection) {
    setPendingLandingSlot(slotSelection || null);
  }

  function clearPendingLandingSlot() {
    setPendingLandingSlot(null);
  }

  function setLiveQueue(nextQueue) {
    updateActiveAccount((acc) => ({
      ...acc,
      liveQueue:
        typeof nextQueue === "function" ? nextQueue(acc.liveQueue) : nextQueue,
    }));
  }

  function recordTriageAssessment({
    queueId,
    assignedDoctorId,
    bp,
    heartRate,
    tempC,
    spo2,
    weightKg,
    painScore,
    allergies,
    priority,
    notes,
  }) {
    if (!staffUser || staffUser.role !== "nurse") {
      return {
        ok: false,
        error: "Only an authenticated Triage Nurse can record vitals.",
      };
    }

    const entry = hospitalQueue.find((item) => item.id === queueId);
    if (!entry) {
      return { ok: false, error: "Selected patient visit not found in queue." };
    }
    if (entry.triageStatus !== "AWAITING_TRIAGE") {
      return {
        ok: false,
        error:
          "Triage assessment is already cleared and locked for clinical audit.",
      };
    }

    const vitalBuild = validateAndBuildVitalEntry({
      bp,
      heartRate,
      tempC,
      spo2,
      weightKg,
      painScore,
      notes,
      defaultNote: "Triage assessment completed.",
      nurseName: staffUser.name,
      visitRef: entry.token,
    });
    if (!vitalBuild.ok) {
      return vitalBuild;
    }

    const resolvedDoctorId = assignedDoctorId || entry.doctorId;
    const assignedDoc = resolvedDoctorId
      ? specialists.find((d) => d.id === resolvedDoctorId)
      : null;

    if (!assignedDoc) {
      return {
        ok: false,
        error:
          "Please select a Specialist Doctor before saving vitals and routing this patient.",
      };
    }

    const assignedDept = departments.find(
      (d) => d.id === assignedDoc.departmentId,
    );
    const assignedDeptName = assignedDept?.name || assignedDoc.departmentName;

    if (!priority || !PRIORITY_OPTIONS.includes(priority)) {
      return {
        ok: false,
        error:
          "Please assign a Triage Priority (Emergency, Urgent, Standard, or Follow-Up) after reviewing vitals.",
      };
    }

    const { stampLabel, vitalEntry } = vitalBuild;
    const nextPriority = priority;
    const nextAllergies = String(allergies || "").trim() || "None listed";
    const nextStage =
      nextPriority === "EMERGENCY"
        ? `Emergency Priority • ${assignedDoc.room} Immediate`
        : nextPriority === "URGENT"
          ? `Triage Vitals Logged • Urgent for ${assignedDoc.name}`
          : `Triage Cleared • Ready for ${assignedDoc.name}`;

    const nextWait =
      nextPriority === "EMERGENCY" ? 2 : nextPriority === "URGENT" ? 6 : 12;

    setHospitalQueue((prev) =>
      prev.map((item) =>
        item.id === queueId
          ? {
              ...item,
              departmentId: assignedDoc.departmentId,
              departmentName: assignedDeptName,
              doctorId: assignedDoc.id,
              doctorName: assignedDoc.name,
              room: assignedDoc.room,
              needsDoctorAssignment: false,
              priority: nextPriority,
              allergies: nextAllergies,
              triageStatus: "READY_FOR_DOCTOR",
              stage: nextStage,
              waitMinutes: nextWait,
              latestVitals: vitalEntry,
            }
          : item,
      ),
    );

    const logItem = {
      id: `tlog-${Date.now()}`,
      patientMrn: entry.patientMrn,
      patientName: entry.patientName,
      token: entry.token,
      departmentName: assignedDeptName,
      doctorName: assignedDoc.name,
      priority: nextPriority,
      allergies: nextAllergies,
      recordedAt: stampLabel,
      nurseName: staffUser.name,
      bp: vitalEntry.bp,
      heartRate: vitalEntry.heartRate,
      tempC: vitalEntry.tempC,
      spo2: vitalEntry.spo2,
      weightKg: vitalEntry.weightKg,
      painScore: vitalEntry.painScore,
      notes: vitalEntry.notes,
    };

    setTriageLog((prev) => [logItem, ...prev]);

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === entry.patientMrn
          ? {
              ...acc,
              patient: { ...acc.patient, allergies: nextAllergies },
              vitalsHistory: [vitalEntry, ...acc.vitalsHistory],
              appointments: acc.appointments.map((apt) =>
                apt.id === entry.appointmentId ||
                (entry.token && apt.token === entry.token)
                  ? {
                      ...apt,
                      doctorId: assignedDoc.id,
                      doctorName: assignedDoc.name,
                      departmentId: assignedDoc.departmentId,
                      departmentName: assignedDeptName,
                      room: assignedDoc.room,
                      fee: assignedDoc.fee,
                      needsDoctorAssignment: false,
                    }
                  : apt,
              ),
              invoices: acc.invoices.map((inv) =>
                entry.appointmentId &&
                inv.linkedAppointmentId === entry.appointmentId &&
                inv.status === "UNPAID"
                  ? {
                      ...inv,
                      amount: assignedDoc.fee,
                      description: `${assignedDeptName} Consultation — ${assignedDoc.name} (${entry.checkedInAt})`,
                    }
                  : inv,
              ),
              liveQueue: acc.liveQueue
                ? {
                    ...acc.liveQueue,
                    departmentName: assignedDeptName,
                    doctorName: assignedDoc.name,
                    room: assignedDoc.room,
                    priority: nextPriority,
                    stage: nextStage,
                    estimatedWaitMinutes: nextWait,
                  }
                : {
                    token: entry.token,
                    departmentName: assignedDeptName,
                    doctorName: assignedDoc.name,
                    room: assignedDoc.room,
                    priority: nextPriority,
                    stage: nextStage,
                    patientsAhead: nextPriority === "EMERGENCY" ? 0 : 1,
                    estimatedWaitMinutes: nextWait,
                    checkedInAt: entry.checkedInAt,
                  },
            }
          : acc,
      ),
    );

    return { ok: true, vitalEntry, logItem };
  }

  function updateQueuePriorityAndRouting({
    queueId,
    priority,
    stage,
    waitMinutes,
  }) {
    const entry = hospitalQueue.find((item) => item.id === queueId);
    if (!entry) return { ok: false, error: "Queue entry not found." };
    if (entry.triageStatus === "IN_CONSULTATION") {
      return {
        ok: false,
        error: "Patient is already in consultation — queue routing is locked.",
      };
    }

    const nextPriority = priority || entry.priority;
    const nextStage = stage || entry.stage;
    const nextWait =
      typeof waitMinutes === "number" ? waitMinutes : entry.waitMinutes;
    const isClaimingNext = Boolean(
      nextStage && nextStage.startsWith("Next for Doctor"),
    );
    const demotedMrns = new Set();

    if (isClaimingNext) {
      hospitalQueue.forEach((item) => {
        if (
          item.id !== queueId &&
          item.room === entry.room &&
          item.triageStatus === "READY_FOR_DOCTOR" &&
          item.stage?.startsWith("Next for Doctor")
        ) {
          demotedMrns.add(item.patientMrn);
        }
      });
    }

    setHospitalQueue((prev) =>
      prev.map((item) => {
        if (item.id === queueId) {
          return {
            ...item,
            priority: nextPriority,
            stage: nextStage,
            waitMinutes: nextWait,
          };
        }
        if (
          isClaimingNext &&
          item.room === entry.room &&
          item.triageStatus === "READY_FOR_DOCTOR" &&
          item.stage?.startsWith("Next for Doctor")
        ) {
          return {
            ...item,
            stage: `Waiting • Ready for ${item.doctorName}`,
            waitMinutes: Math.max(item.waitMinutes || 9, 9),
          };
        }
        return item;
      }),
    );

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.patient.mrn === entry.patientMrn && acc.liveQueue) {
          return {
            ...acc,
            liveQueue: {
              ...acc.liveQueue,
              priority: nextPriority,
              stage: nextStage,
              estimatedWaitMinutes: nextWait,
            },
          };
        }
        if (demotedMrns.has(acc.patient.mrn) && acc.liveQueue) {
          return {
            ...acc,
            liveQueue: {
              ...acc.liveQueue,
              stage: `Waiting • Ready for ${acc.liveQueue.doctorName}`,
              estimatedWaitMinutes: Math.max(
                acc.liveQueue.estimatedWaitMinutes || 9,
                9,
              ),
            },
          };
        }
        return acc;
      }),
    );

    return { ok: true };
  }

  function startDoctorConsultation({ queueId }) {
    if (!staffUser || staffUser.role !== "doctor") {
      return {
        ok: false,
        error: "Only an authenticated Physician can start a consultation.",
      };
    }

    const entry = hospitalQueue.find((item) => item.id === queueId);
    if (!entry) {
      return { ok: false, error: "Patient visit not found in clinic queue." };
    }
    if (entry.doctorId !== staffUser.doctorId) {
      return {
        ok: false,
        error: `This token is assigned to ${entry.doctorName} (${entry.room}).`,
      };
    }
    if (entry.triageStatus === "AWAITING_TRIAGE") {
      return {
        ok: false,
        error:
          "Vitals have not been cleared by the Triage Nurse yet. Complete triage first.",
      };
    }
    if (entry.triageStatus === "IN_CONSULTATION") {
      return { ok: true };
    }

    const activeInRoom = hospitalQueue.find(
      (item) =>
        item.id !== queueId &&
        item.doctorId === staffUser.doctorId &&
        item.triageStatus === "IN_CONSULTATION",
    );
    if (activeInRoom) {
      return {
        ok: false,
        error: `Complete active consultation for ${activeInRoom.patientName} (${activeInRoom.token}) before calling another patient.`,
      };
    }

    const nextStage = `${entry.room} • Consulting ${staffUser.name}`;

    setHospitalQueue((prev) =>
      prev.map((item) =>
        item.id === queueId
          ? {
              ...item,
              triageStatus: "IN_CONSULTATION",
              stage: nextStage,
              waitMinutes: 0,
            }
          : item,
      ),
    );

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.patient.mrn !== entry.patientMrn) return acc;
        return {
          ...acc,
          appointments: acc.appointments.map((apt) =>
            apt.id === entry.appointmentId ||
            (entry.token && apt.token === entry.token)
              ? { ...apt, status: "IN_CONSULTATION" }
              : apt,
          ),
          liveQueue: acc.liveQueue
            ? {
                ...acc.liveQueue,
                stage: nextStage,
                patientsAhead: 0,
                estimatedWaitMinutes: 0,
              }
            : acc.liveQueue,
        };
      }),
    );

    return { ok: true };
  }

  function completeDoctorConsultation({
    queueId,
    diagnosis,
    clinicalNotes,
    recommendationsText,
    followUpNote,
    medicines = [],
    labTestCodes = [],
    rxMaxRefills = 2,
  }) {
    if (!staffUser || staffUser.role !== "doctor") {
      return {
        ok: false,
        error: "Only an authenticated Physician can complete a consultation.",
      };
    }

    const entry = hospitalQueue.find((item) => item.id === queueId);
    if (!entry) {
      return { ok: false, error: "Patient visit not found in active queue." };
    }
    if (entry.doctorId !== staffUser.doctorId) {
      return {
        ok: false,
        error: `Cannot complete a consultation assigned to ${entry.doctorName}.`,
      };
    }
    if (entry.triageStatus === "AWAITING_TRIAGE") {
      return {
        ok: false,
        error:
          "Triage vitals must be cleared by the Nurse Desk before finalizing consultation.",
      };
    }

    const cleanedDiagnosis = String(diagnosis || "").trim();
    if (!cleanedDiagnosis) {
      return {
        ok: false,
        error:
          "Please enter a primary clinical diagnosis before completing the consultation.",
      };
    }

    const medValidation = validateMedicineRows(medicines);
    if (!medValidation.ok) {
      return medValidation;
    }

    const cleanedMedicines = medValidation.items;

    const selectedTests = (labTestCodes || [])
      .map((code) => LAB_TEST_CATALOG.find((t) => t.code === code))
      .filter(Boolean);

    const cleanedNotes =
      String(clinicalNotes || "").trim() ||
      "Outpatient clinical evaluation completed.";
    const recommendations = String(recommendationsText || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const cleanedFollowUp = String(followUpNote || "").trim();

    const stamp = Date.now();
    const completedTime = `2026-12-09 ${new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
    const docMeta = specialists.find((d) => d.id === staffUser.doctorId);
    const shortDept = docMeta?.departmentName || staffUser.department;

    const existingAcc = accounts.find(
      (acc) => acc.patient.mrn === entry.patientMrn,
    );
    const matchingApt = existingAcc?.appointments?.find(
      (apt) =>
        apt.id === entry.appointmentId ||
        (entry.token && apt.token === entry.token),
    );
    const visitDate = matchingApt?.date || "2026-12-09";

    const newLabOrders = selectedTests.map((test, idx) => ({
      id: `lab-${stamp + idx}`,
      testCode: test.code,
      testName: test.name,
      orderedBy: staffUser.name,
      orderedDate: visitDate,
      status: "AWAITING_PAYMENT",
      fee: test.fee,
      isPaid: false,
      verifiedBy: null,
      verifiedAt: null,
      findings: [],
      summary: `Ordered by ${staffUser.name}. Sample collection unlocks once test fee is paid at Front Desk Reception.`,
    }));

    const totalLabFee = newLabOrders.reduce((sum, lab) => sum + lab.fee, 0);
    const newLabInvoices =
      newLabOrders.length > 0
        ? [
            {
              id: `INV-2026-L${stamp % 10000}`,
              date: visitDate,
              category: "LAB",
              description:
                newLabOrders.length === 1
                  ? `${newLabOrders[0].testName} (Ordered by ${staffUser.name})`
                  : `Diagnostic Lab Panel (${newLabOrders
                      .map((l) => l.testName)
                      .join(", ")}) — Ordered by ${staffUser.name}`,
              amount: totalLabFee,
              status: "UNPAID",
              counter: "Front Desk Reception",
              linkedLabId: newLabOrders[0].id,
              linkedLabIds: newLabOrders.map((l) => l.id),
            },
          ]
        : [];

    const rxId = cleanedMedicines.length > 0 ? `rx-${stamp}` : null;
    const newPrescription = rxId
      ? {
          id: rxId,
          issuedDate: visitDate,
          doctorName: staffUser.name,
          department: shortDept,
          diagnosis: cleanedDiagnosis,
          validUntil: "2027-03-09",
          maxRefills: Math.max(0, Math.min(3, Number(rxMaxRefills ?? 2))),
          refillsUsed: 0,
          status: "ACTIVE",
          dispenseStatus: "PENDING_DISPENSE",
          dispensedBy: null,
          dispensedAt: null,
          items: cleanedMedicines,
        }
      : null;

    const newRxInvoice = rxId
      ? {
          id: `INV-2026-R${stamp % 10000}`,
          date: visitDate,
          category: "PHARMACY",
          description: `Prescription Medicines (${cleanedMedicines
            .map((m) => m.name)
            .slice(0, 2)
            .join(", ")})`,
          amount: cleanedMedicines.length * 240,
          status: "UNPAID",
          counter: "Pharmacy POS Counter",
          linkedRxId: rxId,
        }
      : null;

    setHospitalQueue((prev) => prev.filter((item) => item.id !== queueId));

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.patient.mrn !== entry.patientMrn) return acc;

        let updatedExistingApt = false;
        const nextAppointments = acc.appointments.map((apt) => {
          if (
            apt.id === entry.appointmentId ||
            (entry.token && apt.token === entry.token)
          ) {
            updatedExistingApt = true;
            return {
              ...apt,
              status: "COMPLETED",
              diagnosis: cleanedDiagnosis,
              clinicalNotes: cleanedNotes,
              recommendations,
              followUpNote: cleanedFollowUp,
              prescribedMedicines: cleanedMedicines,
            };
          }
          return apt;
        });

        if (!updatedExistingApt) {
          nextAppointments.unshift({
            id: entry.appointmentId || `apt-${stamp}`,
            doctorId: staffUser.doctorId,
            doctorName: staffUser.name,
            departmentId: entry.departmentId || staffUser.departmentId,
            departmentName: entry.departmentName || staffUser.department,
            room: entry.room || staffUser.room,
            date: visitDate,
            time: entry.checkedInAt || "10:30 AM",
            visitType: "WALK_IN",
            status: "COMPLETED",
            token: entry.token,
            chiefComplaint: entry.chiefComplaint,
            diagnosis: cleanedDiagnosis,
            clinicalNotes: cleanedNotes,
            recommendations,
            followUpNote: cleanedFollowUp,
            prescribedMedicines: cleanedMedicines,
            fee: docMeta?.fee || 600,
            consultationPaid: true,
          });
        }

        const nextLiveQueue =
          acc.liveQueue && acc.liveQueue.token === entry.token
            ? null
            : acc.liveQueue;

        return {
          ...acc,
          appointments: nextAppointments,
          prescriptions: newPrescription
            ? [newPrescription, ...acc.prescriptions]
            : acc.prescriptions,
          labOrders: [...newLabOrders, ...acc.labOrders],
          invoices: [
            ...newLabInvoices,
            ...(newRxInvoice ? [newRxInvoice] : []),
            ...acc.invoices,
          ],
          liveQueue: nextLiveQueue,
        };
      }),
    );

    const consultationLog = {
      id: `cons-${stamp}`,
      appointmentId: matchingApt?.id || entry.appointmentId || `apt-${stamp}`,
      token: entry.token,
      patientMrn: entry.patientMrn,
      patientName: entry.patientName,
      doctorId: staffUser.doctorId,
      doctorName: staffUser.name,
      departmentName: entry.departmentName || staffUser.department,
      room: entry.room || staffUser.room,
      completedAt: completedTime,
      diagnosis: cleanedDiagnosis,
      clinicalNotes: cleanedNotes,
      recommendations,
      followUpNote: cleanedFollowUp,
      medicines: cleanedMedicines,
      orderedLabs: selectedTests.map((t) => t.name),
    };

    setDoctorConsultations((prev) => [consultationLog, ...prev]);

    return {
      ok: true,
      consultationLog,
      prescription: newPrescription,
      labOrders: newLabOrders,
    };
  }

  function getDoctorSlots(doctorId) {
    const doc = specialists.find((d) => d.id === doctorId);
    if (!doc) return [];
    const customTimes = customDoctorSlots[doctorId] || [];
    const combined = [
      ...doc.slots.map((slot) => ({ ...slot, isCustom: false })),
      ...customTimes.map((time) => ({ time, available: true, isCustom: true })),
    ];
    return combined
      .map((slot) => {
        const overrideKey = `${doctorId}|${slot.time}`;
        const available =
          slotOverrides[overrideKey] !== undefined
            ? slotOverrides[overrideKey]
            : slot.available;
        return { ...slot, available };
      })
      .sort(
        (a, b) =>
          (parseClockMinutes(a.time) ?? 9999) -
          (parseClockMinutes(b.time) ?? 9999),
      );
  }

  function getDoctorScheduleStatus(doctorId) {
    return readDoctorScheduleStatus(doctorDelays, doctorId);
  }

  function resolveAuthorizedDoctorForSchedule(doctorId) {
    if (!staffUser || !["doctor", "admin"].includes(staffUser.role)) {
      return {
        ok: false,
        error:
          "Only Attending Physicians or Hospital Administrators can manage room schedules or slots.",
      };
    }
    const targetId =
      staffUser.role === "admin"
        ? doctorId
        : doctorId || staffUser.doctorId;
    if (staffUser.role === "doctor" && targetId !== staffUser.doctorId) {
      return {
        ok: false,
        error: "Physicians can only update their own consultation room schedule.",
      };
    }
    const doc = specialists.find((d) => d.id === targetId);
    if (!doc || doc.departmentId === "diagnostics") {
      return { ok: false, error: "Selected clinical specialist not found." };
    }
    return { ok: true, doc };
  }

  function toggleDoctorSlot({ doctorId, time }) {
    const auth = resolveAuthorizedDoctorForSchedule(doctorId);
    if (!auth.ok) return { ok: false, error: auth.error };
    const slotMatch = getDoctorSlots(auth.doc.id).find((s) => s.time === time);
    if (!slotMatch) return { ok: false };

    const key = `${auth.doc.id}|${time}`;
    setSlotOverrides((prev) => ({
      ...prev,
      [key]: !slotMatch.available,
    }));
    return { ok: true };
  }

  function updateDoctorScheduleStatus({ doctorId, status, delayMinutes, reason }) {
    const auth = resolveAuthorizedDoctorForSchedule(doctorId);
    if (!auth.ok) return auth;

    const nextStatus = ["ON_TIME", "DELAYED", "PAUSED"].includes(status)
      ? status
      : Number(delayMinutes) > 0
        ? "DELAYED"
        : "ON_TIME";
    const nextDelay =
      nextStatus === "ON_TIME"
        ? 0
        : Math.max(5, Math.min(180, Number(delayMinutes) || (nextStatus === "PAUSED" ? 20 : 15)));
    const cleanedReason =
      nextStatus === "ON_TIME"
        ? ""
        : String(reason || "").trim() ||
          (nextStatus === "PAUSED"
            ? "Temporary emergency / rounding pause"
            : "Consultation overrun");
    const stampLabel = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    setDoctorDelays((prev) => ({
      ...prev,
      [auth.doc.id]: {
        status: nextStatus,
        delayMinutes: nextDelay,
        reason: cleanedReason,
        updatedAt: stampLabel,
        updatedBy: staffUser.name,
      },
    }));

    return {
      ok: true,
      doctorName: auth.doc.name,
      room: auth.doc.room,
      status: nextStatus,
      delayMinutes: nextDelay,
      reason: cleanedReason,
    };
  }

  function holdNextOpenSlotAsBuffer({ doctorId }) {
    const auth = resolveAuthorizedDoctorForSchedule(doctorId);
    if (!auth.ok) return auth;
    const nextOpen = getDoctorSlots(auth.doc.id).find((slot) => slot.available);
    if (!nextOpen) {
      return {
        ok: false,
        error: `No open booking slots remain for ${auth.doc.name} to convert into a catch-up buffer.`,
      };
    }
    const key = `${auth.doc.id}|${nextOpen.time}`;
    setSlotOverrides((prev) => ({ ...prev, [key]: false }));
    return {
      ok: true,
      heldTime: nextOpen.time,
      doctorName: auth.doc.name,
      room: auth.doc.room,
    };
  }

  function holdAllOpenSlots({ doctorId }) {
    const auth = resolveAuthorizedDoctorForSchedule(doctorId);
    if (!auth.ok) return auth;
    const openSlots = getDoctorSlots(auth.doc.id).filter((slot) => slot.available);
    if (openSlots.length === 0) {
      return {
        ok: false,
        error: `All consultation slots for ${auth.doc.name} are already held or booked.`,
      };
    }
    setSlotOverrides((prev) => {
      const next = { ...prev };
      openSlots.forEach((slot) => {
        next[`${auth.doc.id}|${slot.time}`] = false;
      });
      return next;
    });
    return {
      ok: true,
      count: openSlots.length,
      doctorName: auth.doc.name,
    };
  }

  function releaseHeldSlots({ doctorId }) {
    const auth = resolveAuthorizedDoctorForSchedule(doctorId);
    if (!auth.ok) return auth;

    const currentSlots = getDoctorSlots(auth.doc.id);
    const heldByDoctor = currentSlots.filter((slot) => {
      if (slot.available) return false;
      if (slot.isCustom) return true;
      const base = auth.doc.slots.find((b) => b.time === slot.time);
      return Boolean(base?.available);
    });

    if (heldByDoctor.length === 0) {
      return {
        ok: false,
        error: `No held slots to reopen for ${auth.doc.name}.`,
      };
    }

    setSlotOverrides((prev) => {
      const next = { ...prev };
      heldByDoctor.forEach((slot) => {
        next[`${auth.doc.id}|${slot.time}`] = true;
      });
      return next;
    });
    return {
      ok: true,
      count: heldByDoctor.length,
      doctorName: auth.doc.name,
    };
  }

  function addOverflowSlot({ doctorId, time }) {
    const auth = resolveAuthorizedDoctorForSchedule(doctorId);
    if (!auth.ok) return auth;
    const mins = parseClockMinutes(time);
    if (mins === null) {
      return {
        ok: false,
        error: "Enter a valid slot time in HH:MM AM/PM format (e.g. 12:30 PM).",
      };
    }
    const normalized = formatClockMinutes(mins);
    const existing = getDoctorSlots(auth.doc.id).some(
      (s) => s.time === normalized,
    );
    if (existing) {
      return {
        ok: false,
        error: `Slot ${normalized} already exists on ${auth.doc.name}'s schedule.`,
      };
    }

    setCustomDoctorSlots((prev) => ({
      ...prev,
      [auth.doc.id]: [...(prev[auth.doc.id] || []), normalized],
    }));
    setSlotOverrides((prev) => ({
      ...prev,
      [`${auth.doc.id}|${normalized}`]: true,
    }));

    return {
      ok: true,
      time: normalized,
      doctorName: auth.doc.name,
    };
  }

  function createBookingArtifacts({
    targetPatient,
    existingAppointments,
    bookingMode = "specialist",
    doctorId,
    date,
    time,
    chiefComplaint,
  }) {
    const isTriageBooking = bookingMode === "triage" || !doctorId;

    const restriction = getBookingRestriction({
      appointments: existingAppointments,
      hasEmergencyDebt: targetPatient.hasEmergencyDebt,
      doctorId: isTriageBooking ? null : doctorId,
      date,
      time,
    });

    if (restriction.blocked) {
      return { ok: false, error: restriction.reason };
    }

    if (isTriageBooking) {
      const triageToken = `TRI-${Math.floor(100 + Math.random() * 899)}`;
      const aptId = `apt-${Date.now()}`;
      const symptomSummary =
        String(chiefComplaint || "").trim() ||
        "Unsure of specialist — general symptom triage";

      const newApt = {
        id: aptId,
        doctorId: null,
        doctorName: "Triage Nurse Will Assign",
        departmentId: null,
        departmentName: "General Symptom Triage",
        room: "Triage Desk A",
        needsDoctorAssignment: true,
        date,
        time,
        visitType: "TRIAGE_ASSESSMENT",
        status: "CONFIRMED",
        token: triageToken,
        chiefComplaint: symptomSummary,
        fee: GENERAL_TRIAGE_FEE,
        consultationPaid: false,
      };

      const newInvoice = {
        id: `INV-2026-${Math.floor(900 + Math.random() * 99)}`,
        date,
        category: "CONSULTATION",
        description: `General Triage & Specialist Assignment (${time})`,
        amount: GENERAL_TRIAGE_FEE,
        status: "UNPAID",
        counter: "Front Desk Reception",
        linkedAppointmentId: aptId,
      };

      const birthYear = Number(String(targetPatient.dob || "").slice(0, 4));
      const ageLabel =
        Number.isFinite(birthYear) && birthYear > 1900
          ? `${Math.max(1, 2026 - birthYear)} yrs`
          : "Adult";

      const triageQueueItem = {
        id: `q-${Date.now()}`,
        appointmentId: aptId,
        token: triageToken,
        patientMrn: targetPatient.mrn,
        patientName: targetPatient.fullName,
        ageGender: `${ageLabel} • ${targetPatient.gender || "Unspecified"}`,
        bloodGroup: targetPatient.bloodGroup || "Unknown",
        departmentId: null,
        departmentName: "Unassigned / Symptom Triage",
        doctorId: null,
        doctorName: "Pending Nurse Assignment",
        room: "Triage Desk A",
        needsDoctorAssignment: true,
        priority: "PENDING",
        triageStatus: "AWAITING_TRIAGE",
        stage: "Awaiting Vitals & Specialist Assignment",
        chiefComplaint: symptomSummary,
        allergies: targetPatient.allergies || "None listed",
        checkedInAt: time,
        waitMinutes: 12,
        latestVitals: null,
      };

      return { ok: true, newApt, newInvoice, triageQueueItem };
    }

    const doc = specialists.find((d) => d.id === doctorId);
    if (!doc) {
      return { ok: false, error: "Selected specialist not found." };
    }

    const newApt = {
      id: `apt-${Date.now()}`,
      doctorId: doc.id,
      doctorName: doc.name,
      departmentId: doc.departmentId,
      departmentName: doc.departmentName,
      room: doc.room,
      needsDoctorAssignment: false,
      date,
      time,
      visitType: "SCHEDULED",
      status: "CONFIRMED",
      token: null,
      chiefComplaint: chiefComplaint || "Outpatient consultation",
      fee: doc.fee,
      consultationPaid: false,
    };

    const newInvoice = {
      id: `INV-2026-${Math.floor(900 + Math.random() * 99)}`,
      date,
      category: "CONSULTATION",
      description: `${doc.departmentName} Consultation — ${doc.name} (${time})`,
      amount: doc.fee,
      status: "UNPAID",
      counter: "Front Desk Reception",
      linkedAppointmentId: newApt.id,
    };

    return { ok: true, newApt, newInvoice, triageQueueItem: null };
  }

  function bookAppointment({
    bookingMode = "specialist",
    doctorId,
    date,
    time,
    chiefComplaint,
  }) {
    if (!activeAccount) {
      return { ok: false, error: "Please sign in as a patient to book a visit." };
    }

    const build = createBookingArtifacts({
      targetPatient: patient,
      existingAppointments: appointments,
      bookingMode,
      doctorId,
      date,
      time,
      chiefComplaint,
    });
    if (!build.ok) return build;

    updateActiveAccount((acc) => ({
      ...acc,
      appointments: [build.newApt, ...acc.appointments],
      invoices: [build.newInvoice, ...acc.invoices],
    }));
    if (build.triageQueueItem) {
      setHospitalQueue((prev) => [build.triageQueueItem, ...prev]);
    }
    setPendingLandingSlot(null);

    return { ok: true, appointment: build.newApt };
  }

  function closeAccountAppointment(
    patientMrn,
    appointmentId,
    targetStatus = "CANCELLED",
  ) {
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              appointments: acc.appointments.map((apt) =>
                apt.id === appointmentId &&
                ["BOOKED", "CONFIRMED"].includes(apt.status)
                  ? { ...apt, status: targetStatus }
                  : apt,
              ),
              invoices: acc.invoices.map((inv) =>
                inv.linkedAppointmentId === appointmentId
                  ? {
                      ...inv,
                      status: inv.status === "PAID" ? "REFUNDED" : "CANCELLED",
                    }
                  : inv,
              ),
            }
          : acc,
      ),
    );
    setHospitalQueue((prev) =>
      prev.filter((item) => item.appointmentId !== appointmentId),
    );
  }

  function rescheduleAccountAppointment(patientMrn, appointmentId, newTime) {
    const targetAcc = accounts.find((a) => a.patient.mrn === patientMrn);
    const accAppointments = targetAcc?.appointments || [];
    const target = accAppointments.find((a) => a.id === appointmentId);
    if (!target) return { ok: false, error: "Appointment not found." };

    const sameDoctorSlotTaken =
      Boolean(target.doctorId) &&
      accAppointments.some(
        (apt) =>
          apt.id !== appointmentId &&
          apt.doctorId === target.doctorId &&
          apt.date === target.date &&
          apt.time === newTime &&
          ACTIVE_APPOINTMENT_STATUSES.includes(apt.status),
      );

    if (sameDoctorSlotTaken) {
      return { ok: false, error: "That slot is already reserved." };
    }

    const sameTimeConflict = accAppointments.find(
      (apt) =>
        apt.id !== appointmentId &&
        apt.date === target.date &&
        apt.time === newTime &&
        ACTIVE_APPOINTMENT_STATUSES.includes(apt.status),
    );

    if (sameTimeConflict) {
      return {
        ok: false,
        error: `Time conflict: patient already has a visit with ${sameTimeConflict.doctorName} on ${target.date} at ${newTime}.`,
      };
    }

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              appointments: acc.appointments.map((apt) =>
                apt.id === appointmentId ? { ...apt, time: newTime } : apt,
              ),
            }
          : acc,
      ),
    );
    return { ok: true };
  }

  function cancelAppointment(appointmentId) {
    if (!session.activeMrn) return;
    closeAccountAppointment(session.activeMrn, appointmentId, "CANCELLED");
  }

  function rescheduleAppointment(appointmentId, newTime) {
    if (!session.activeMrn) {
      return { ok: false, error: "Please sign in to reschedule." };
    }
    return rescheduleAccountAppointment(session.activeMrn, appointmentId, newTime);
  }

  function cancelAppointmentForPatient({ patientMrn, appointmentId }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can cancel desk appointments.",
      };
    }
    closeAccountAppointment(patientMrn, appointmentId, "CANCELLED");
    return { ok: true };
  }

  function markAppointmentNoShow({ patientMrn, appointmentId }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can mark appointments as No-Show.",
      };
    }
    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const targetApt = targetAcc?.appointments.find(
      (apt) => apt.id === appointmentId,
    );
    if (!targetAcc || !targetApt) {
      return { ok: false, error: "Appointment not found." };
    }
    if (!["BOOKED", "CONFIRMED"].includes(targetApt.status)) {
      return {
        ok: false,
        error: "Only booked or confirmed appointments awaiting check-in can be marked No-Show.",
      };
    }
    closeAccountAppointment(patientMrn, appointmentId, "NO_SHOW");
    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      date: targetApt.date,
      time: targetApt.time,
    };
  }

  function rescheduleAppointmentForPatient({
    patientMrn,
    appointmentId,
    newTime,
  }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can reschedule desk slots.",
      };
    }
    return rescheduleAccountAppointment(patientMrn, appointmentId, newTime);
  }

  function payInvoice(invoiceId, paymentMethod = "UPI") {
    const inv = invoices.find((item) => item.id === invoiceId);
    if (!inv || inv.status !== "UNPAID") return;

    updateActiveAccount((acc) =>
      applyPaymentToAccount(acc, invoiceId, paymentMethod),
    );
  }

  function collectReceptionPayment({
    patientMrn,
    invoiceId,
    paymentMethod = "Cash",
  }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only an authenticated Front Desk Receptionist can settle counter bills.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const inv = targetAcc?.invoices.find((item) => item.id === invoiceId);
    if (!targetAcc || !inv) {
      return { ok: false, error: "Invoice not found." };
    }
    if (inv.status !== "UNPAID") {
      return { ok: false, error: "This invoice is already settled." };
    }
    if (inv.category === "PHARMACY") {
      return {
        ok: false,
        error: "Medicine bills are collected at the Hospital Pharmacy POS counter.",
      };
    }

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? applyPaymentToAccount(
              acc,
              invoiceId,
              paymentMethod,
              "Front Desk Reception",
            )
          : acc,
      ),
    );

    const unlockedLabCount = Array.isArray(inv.linkedLabIds)
      ? inv.linkedLabIds.length
      : inv.linkedLabId
        ? 1
        : 0;

    return {
      ok: true,
      invoiceId,
      patientName: targetAcc.patient.fullName,
      amount: inv.amount,
      paymentMethod,
      unlockedLabCount,
    };
  }

  function collectAllPatientReceptionBills({
    patientMrn,
    paymentMethod = "UPI",
    categoryFilter = "ALL",
  }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only an authenticated Front Desk Receptionist can settle counter bills.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    if (!targetAcc) {
      return { ok: false, error: "Patient record not found." };
    }

    const pendingCounter = targetAcc.invoices.filter(
      (inv) =>
        inv.status === "UNPAID" &&
        inv.category !== "PHARMACY" &&
        (categoryFilter === "ALL" || inv.category === categoryFilter),
    );
    if (pendingCounter.length === 0) {
      return {
        ok: false,
        error: `No pending Front Desk bills found for ${targetAcc.patient.fullName}.`,
      };
    }

    const invoiceIds = pendingCounter.map((inv) => inv.id);
    const totalAmount = pendingCounter.reduce((sum, inv) => sum + inv.amount, 0);
    const unlockedLabCount = new Set(
      pendingCounter.flatMap((inv) => [
        ...(Array.isArray(inv.linkedLabIds) ? inv.linkedLabIds : []),
        ...(inv.linkedLabId ? [inv.linkedLabId] : []),
      ]),
    ).size;

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? applyPaymentsToAccount(
              acc,
              invoiceIds,
              paymentMethod,
              "Front Desk Reception",
            )
          : acc,
      ),
    );

    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      count: pendingCounter.length,
      totalAmount,
      unlockedLabCount,
      paymentMethod,
    };
  }

  function checkInScheduledAppointment({
    patientMrn,
    appointmentId,
    collectPaymentFirst = false,
    paymentMethod = "Cash",
  }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can check in scheduled arrivals.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const targetApt = targetAcc?.appointments.find(
      (apt) => apt.id === appointmentId,
    );
    if (!targetAcc || !targetApt) {
      return { ok: false, error: "Appointment not found." };
    }
    if (!["BOOKED", "CONFIRMED"].includes(targetApt.status)) {
      return {
        ok: false,
        error: "Only upcoming booked or confirmed visits can be checked in.",
      };
    }

    const assignedDoc = targetApt.doctorId
      ? specialists.find((d) => d.id === targetApt.doctorId)
      : null;
    const deptId = targetApt.departmentId || assignedDoc?.departmentId || null;
    const token =
      targetApt.token || generateQueueToken(deptId, hospitalQueue);
    const awaitingCount = hospitalQueue.filter(
      (q) => q.triageStatus === "AWAITING_TRIAGE",
    ).length;

    const unpaidLinkedInv = collectPaymentFirst
      ? targetAcc.invoices.find(
          (inv) =>
            inv.linkedAppointmentId === appointmentId &&
            inv.status === "UNPAID",
        )
      : null;

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.patient.mrn !== patientMrn) return acc;
        let updated = unpaidLinkedInv
          ? applyPaymentToAccount(
              acc,
              unpaidLinkedInv.id,
              paymentMethod,
              "Front Desk Reception",
            )
          : acc;

        return {
          ...updated,
          appointments: updated.appointments.map((apt) =>
            apt.id === appointmentId
              ? {
                  ...apt,
                  status: "CHECKED_IN",
                  token,
                  consultationPaid:
                    apt.consultationPaid || Boolean(collectPaymentFirst),
                }
              : apt,
          ),
          liveQueue: {
            token,
            departmentName: targetApt.departmentName,
            doctorName: targetApt.doctorName,
            room: targetApt.room,
            priority: "PENDING",
            stage: "Waiting at Nurse Triage Desk",
            patientsAhead: awaitingCount,
            estimatedWaitMinutes: 12,
            checkedInAt: targetApt.time,
          },
        };
      }),
    );

    const existingQueueMatch = hospitalQueue.find(
      (item) => item.appointmentId === appointmentId,
    );

    if (!existingQueueMatch) {
      const newQueueEntry = {
        id: `q-${Date.now()}`,
        appointmentId,
        token,
        patientMrn: targetAcc.patient.mrn,
        patientName: targetAcc.patient.fullName,
        ageGender: `${computeAgeLabel(targetAcc.patient.dob)} • ${targetAcc.patient.gender}`,
        bloodGroup: targetAcc.patient.bloodGroup || "Unknown",
        departmentId: deptId,
        departmentName: targetApt.departmentName,
        doctorId: targetApt.doctorId || null,
        doctorName: targetApt.doctorName,
        room: targetApt.room,
        needsDoctorAssignment: Boolean(targetApt.needsDoctorAssignment),
        priority: "PENDING",
        triageStatus: "AWAITING_TRIAGE",
        stage: "Waiting at Nurse Triage Desk",
        chiefComplaint: targetApt.chiefComplaint,
        allergies: targetAcc.patient.allergies || "None listed",
        checkedInAt: targetApt.time,
        waitMinutes: 10,
        latestVitals: null,
      };
      setHospitalQueue((prev) => [newQueueEntry, ...prev]);
    }

    return {
      ok: true,
      token,
      patientName: targetAcc.patient.fullName,
      settledAmount: unpaidLinkedInv?.amount || 0,
    };
  }

  function resolveReceptionTargetAccount({
    mode = "new",
    existingMrn,
    fullName,
    phone,
    email,
    dob,
    gender,
    bloodGroup,
    allergies,
    emergencyContact,
  }) {
    if (mode === "new") {
      const cleanedName = String(fullName || "").trim();
      const cleanedPhone = String(phone || "").trim();
      const cleanedEmail =
        String(email || "").trim() ||
        `${cleanedName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@walkin.medaxis.local`;

      if (!cleanedName || !cleanedPhone || !dob) {
        return {
          ok: false,
          error: "Enter Patient Full Name, Phone Number, and Date of Birth.",
        };
      }

      const duplicate = findMatchingPatientAccount(accounts, cleanedPhone);
      if (duplicate) {
        return {
          ok: false,
          error: `Existing record found for ${duplicate.patient.fullName} (${duplicate.patient.mrn}). Switch to Returning Registered Patient to proceed.`,
        };
      }

      return {
        ok: true,
        isNewAccount: true,
        account: {
          password: DEFAULT_PATIENT_LOGIN.password,
          patient: {
            mrn: generateUniqueMrn(accounts),
            fullName: cleanedName,
            phone: cleanedPhone,
            email: cleanedEmail,
            dob,
            gender: gender || "Prefer not to say",
            bloodGroup: bloodGroup || "Unknown",
            allergies: String(allergies || "").trim() || "None listed",
            emergencyContact:
              String(emergencyContact || "").trim() || "Not added yet",
            hasEmergencyDebt: false,
          },
          appointments: [],
          liveQueue: null,
          vitalsHistory: [],
          labOrders: [],
          prescriptions: [],
          invoices: [],
        },
      };
    }

    const existingAcc = accounts.find((acc) => acc.patient.mrn === existingMrn);
    if (!existingAcc) {
      return { ok: false, error: "Selected returning patient record not found." };
    }
    if (existingAcc.patient.hasEmergencyDebt) {
      return {
        ok: false,
        error: "Patient has pending emergency dues requiring Billing settlement first.",
      };
    }
    return { ok: true, isNewAccount: false, account: existingAcc };
  }

  function registerWalkInAndCheckIn({
    mode = "new",
    existingMrn,
    fullName,
    phone,
    email,
    dob,
    gender,
    bloodGroup,
    allergies,
    emergencyContact,
    bookingMode = "specialist",
    doctorId,
    chiefComplaint,
    markPaid = true,
    paymentMethod = "Cash",
  }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can register walk-in visits.",
      };
    }

    const isTriage = bookingMode === "triage" || !doctorId;
    const doc = isTriage ? null : specialists.find((d) => d.id === doctorId);
    if (!isTriage && !doc) {
      return { ok: false, error: "Selected specialist not found." };
    }

    const resolved = resolveReceptionTargetAccount({
      mode,
      existingMrn,
      fullName,
      phone,
      email,
      dob,
      gender,
      bloodGroup,
      allergies,
      emergencyContact,
    });
    if (!resolved.ok) return resolved;

    const targetPatientAccount = resolved.account;

    const stamp = Date.now();
    const visitTime = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const deptId = isTriage ? null : doc.departmentId;
    const token = generateQueueToken(deptId, hospitalQueue);
    const fee = isTriage ? GENERAL_TRIAGE_FEE : doc.fee;
    const aptId = `apt-${stamp}`;
    const deptName = isTriage
      ? "General Symptom Triage"
      : departments.find((d) => d.id === doc.departmentId)?.name ||
        doc.departmentName;
    const doctorName = isTriage ? "Pending Nurse Assignment" : doc.name;
    const room = isTriage ? "Triage Desk A" : doc.room;
    const complaint =
      String(chiefComplaint || "").trim() ||
      (isTriage
        ? "Walk-in general symptom triage assessment"
        : `Walk-in consultation (${deptName})`);

    const newApt = {
      id: aptId,
      doctorId: isTriage ? null : doc.id,
      doctorName: isTriage ? "Triage Nurse Will Assign" : doc.name,
      departmentId: deptId,
      departmentName: deptName,
      room,
      needsDoctorAssignment: isTriage,
      date: "2026-12-09",
      time: visitTime,
      visitType: "WALK_IN",
      status: "CHECKED_IN",
      token,
      chiefComplaint: complaint,
      fee,
      consultationPaid: Boolean(markPaid),
    };

    const newInvoice = {
      id: `INV-2026-W${stamp % 10000}`,
      date: "2026-12-09",
      category: "CONSULTATION",
      description: isTriage
        ? `Walk-In General Triage (${visitTime})`
        : `Walk-In ${deptName} — ${doc.name} (${visitTime})`,
      amount: fee,
      status: markPaid ? "PAID" : "UNPAID",
      counter: "Front Desk Reception",
      paidMethod: markPaid ? paymentMethod : undefined,
      linkedAppointmentId: aptId,
    };

    const liveQueueObj = {
      token,
      departmentName: deptName,
      doctorName,
      room,
      priority: "PENDING",
      stage: isTriage
        ? "Awaiting Vitals & Specialist Assignment"
        : "Waiting at Nurse Triage Desk",
      patientsAhead: hospitalQueue.filter(
        (q) => q.triageStatus === "AWAITING_TRIAGE",
      ).length,
      estimatedWaitMinutes: 12,
      checkedInAt: visitTime,
    };

    const queueEntry = {
      id: `q-${stamp}`,
      appointmentId: aptId,
      token,
      patientMrn: targetPatientAccount.patient.mrn,
      patientName: targetPatientAccount.patient.fullName,
      ageGender: `${computeAgeLabel(targetPatientAccount.patient.dob)} • ${targetPatientAccount.patient.gender}`,
      bloodGroup: targetPatientAccount.patient.bloodGroup || "Unknown",
      departmentId: deptId,
      departmentName: isTriage ? "Unassigned / Symptom Triage" : deptName,
      doctorId: isTriage ? null : doc.id,
      doctorName,
      room,
      needsDoctorAssignment: isTriage,
      priority: "PENDING",
      triageStatus: "AWAITING_TRIAGE",
      stage: liveQueueObj.stage,
      chiefComplaint: complaint,
      allergies: targetPatientAccount.patient.allergies || "None listed",
      checkedInAt: visitTime,
      waitMinutes: 10,
      latestVitals: null,
    };

    setAccounts((prev) => {
      if (mode === "new") {
        return [
          ...prev,
          {
            ...targetPatientAccount,
            appointments: [newApt],
            invoices: [newInvoice],
            liveQueue: liveQueueObj,
          },
        ];
      }
      return prev.map((acc) =>
        acc.patient.mrn === targetPatientAccount.patient.mrn
          ? {
              ...acc,
              appointments: [newApt, ...acc.appointments],
              invoices: [newInvoice, ...acc.invoices],
              liveQueue: liveQueueObj,
            }
          : acc,
      );
    });
    setHospitalQueue((prev) => [queueEntry, ...prev]);

    return {
      ok: true,
      mrn: targetPatientAccount.patient.mrn,
      patientName: targetPatientAccount.patient.fullName,
      patient: targetPatientAccount.patient,
      token,
      queueEntry,
    };
  }

  function bookScheduledAppointmentByReceptionist({
    mode = "existing",
    existingMrn,
    fullName,
    phone,
    email,
    dob,
    gender,
    bloodGroup,
    allergies,
    emergencyContact,
    bookingMode = "specialist",
    doctorId,
    date,
    time,
    chiefComplaint,
  }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can book scheduled appointments.",
      };
    }

    const isTriage = bookingMode === "triage" || !doctorId;
    if (!isTriage) {
      const openSlot = getDoctorSlots(doctorId).find(
        (s) => s.time === time && s.available,
      );
      if (!openSlot) {
        return {
          ok: false,
          error: "Please select an open specialist time slot.",
        };
      }
    }

    const resolved = resolveReceptionTargetAccount({
      mode,
      existingMrn,
      fullName,
      phone,
      email,
      dob,
      gender,
      bloodGroup,
      allergies,
      emergencyContact,
    });
    if (!resolved.ok) return resolved;

    const targetAccount = resolved.account;
    const build = createBookingArtifacts({
      targetPatient: targetAccount.patient,
      existingAppointments: targetAccount.appointments,
      bookingMode,
      doctorId,
      date,
      time,
      chiefComplaint,
    });
    if (!build.ok) return build;

    setAccounts((prev) => {
      if (resolved.isNewAccount) {
        return [
          ...prev,
          {
            ...targetAccount,
            appointments: [build.newApt],
            invoices: [build.newInvoice],
          },
        ];
      }
      return prev.map((acc) =>
        acc.patient.mrn === targetAccount.patient.mrn
          ? {
              ...acc,
              appointments: [build.newApt, ...acc.appointments],
              invoices: [build.newInvoice, ...acc.invoices],
            }
          : acc,
      );
    });

    if (build.triageQueueItem) {
      setHospitalQueue((prev) => [build.triageQueueItem, ...prev]);
    }

    return {
      ok: true,
      mrn: targetAccount.patient.mrn,
      patientName: targetAccount.patient.fullName,
      appointment: build.newApt,
    };
  }

  function updatePatientRecordByReceptionist({ patientMrn, updates }) {
    if (!staffUser || staffUser.role !== "receptionist") {
      return {
        ok: false,
        error: "Only Front Desk Receptionists can update registered patient profiles.",
      };
    }

    const cleanedName = String(updates.fullName || "").trim();
    const cleanedPhone = String(updates.phone || "").trim();
    if (!cleanedName || !cleanedPhone) {
      return {
        ok: false,
        error: "Patient full name and phone number are required.",
      };
    }

    const nextAllergies = String(updates.allergies || "").trim() || "None listed";
    const nextEmergency =
      String(updates.emergencyContact || "").trim() || "Not added yet";

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              patient: {
                ...acc.patient,
                ...updates,
                fullName: cleanedName,
                phone: cleanedPhone,
                allergies: nextAllergies,
                emergencyContact: nextEmergency,
              },
            }
          : acc,
      ),
    );

    setHospitalQueue((prev) =>
      prev.map((item) =>
        item.patientMrn === patientMrn
          ? {
              ...item,
              patientName: cleanedName,
              bloodGroup: updates.bloodGroup || item.bloodGroup,
              allergies: nextAllergies,
            }
          : item,
      ),
    );

    return { ok: true, patientName: cleanedName };
  }

  function requestPrescriptionRefill(prescriptionId) {
    const rx = prescriptions.find((item) => item.id === prescriptionId);
    if (!rx) return { ok: false, error: "Prescription not found." };
    if (rx.refillsUsed >= rx.maxRefills) {
      return {
        ok: false,
        error: "No refills remaining. Please book a doctor follow-up.",
      };
    }

    const refillInvoice = {
      id: `INV-2026-${Math.floor(900 + Math.random() * 99)}`,
      date: "2026-12-08",
      category: "PHARMACY",
      description: `Direct Pharmacy Refill Request — ${rx.diagnosis}`,
      amount: 420,
      status: "UNPAID",
      counter: "Pharmacy POS Counter",
      linkedRxId: prescriptionId,
      isRefill: true,
    };

    updateActiveAccount((acc) => ({
      ...acc,
      prescriptions: acc.prescriptions.map((item) =>
        item.id === prescriptionId
          ? {
              ...item,
              refillsUsed: item.refillsUsed + 1,
              dispenseStatus: "REFILL_QUEUED",
              refillRequestedAt: "2026-12-08",
            }
          : item,
      ),
      invoices: [refillInvoice, ...acc.invoices],
    }));

    return {
      ok: true,
      message:
        "Refill queued at Hospital Pharmacy. Pay & collect directly at the Pharmacy counter without a doctor visit.",
    };
  }

  function updatePatientProfile(updates) {
    updateActiveAccount((acc) => ({
      ...acc,
      patient: { ...acc.patient, ...updates },
    }));
  }

  function routePostLabReturnToDoctor({
    patientMrn,
    doctorId,
    bp,
    heartRate,
    tempC,
    spo2,
    weightKg,
    painScore,
    priority,
    notes,
  }) {
    if (!staffUser || staffUser.role !== "nurse") {
      return {
        ok: false,
        error: "Only an authenticated Triage Nurse can route post-lab return visits.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    if (!targetAcc) {
      return { ok: false, error: "Registered patient record not found." };
    }

    const existingQueueItem = hospitalQueue.find(
      (item) => item.patientMrn === patientMrn,
    );
    if (existingQueueItem) {
      return {
        ok: false,
        error: `${targetAcc.patient.fullName} already holds active queue token ${existingQueueItem.token}.`,
      };
    }

    const assignedDoc = specialists.find((d) => d.id === doctorId);
    if (!assignedDoc) {
      return {
        ok: false,
        error: "Select an available Doctor to route this post-lab review.",
      };
    }

    if (!priority || !PRIORITY_OPTIONS.includes(priority)) {
      return {
        ok: false,
        error: "Select a clinical priority before routing to the Doctor.",
      };
    }

    const assignedDept = departments.find(
      (d) => d.id === assignedDoc.departmentId,
    );
    const assignedDeptName = assignedDept?.name || assignedDoc.departmentName;
    const token = generateQueueToken(assignedDoc.departmentId, hospitalQueue);

    const vitalBuild = validateAndBuildVitalEntry({
      bp,
      heartRate,
      tempC,
      spo2,
      weightKg,
      painScore,
      notes,
      defaultNote: "Post-lab report review vitals verified.",
      nurseName: staffUser.name,
      visitRef: token,
    });
    if (!vitalBuild.ok) {
      return vitalBuild;
    }

    const { stampLabel, vitalEntry } = vitalBuild;
    const stamp = Date.now();
    const visitTime = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const aptId = `apt-rev-${stamp}`;
    const nextWait =
      priority === "EMERGENCY" ? 2 : priority === "URGENT" ? 5 : 8;
    const nextStage = `Post-Lab Review • Ready for ${assignedDoc.name}`;

    const reviewApt = {
      id: aptId,
      doctorId: assignedDoc.id,
      doctorName: assignedDoc.name,
      departmentId: assignedDoc.departmentId,
      departmentName: assignedDeptName,
      room: assignedDoc.room,
      needsDoctorAssignment: false,
      date: "2026-12-09",
      time: visitTime,
      visitType: "POST_LAB_REVIEW",
      status: "CHECKED_IN",
      token,
      chiefComplaint: "Post-Lab Report Review",
      fee: 0,
      consultationPaid: true,
    };

    const reviewQueueItem = {
      id: `q-${stamp}`,
      appointmentId: aptId,
      token,
      patientMrn: targetAcc.patient.mrn,
      patientName: targetAcc.patient.fullName,
      ageGender: `${computeAgeLabel(targetAcc.patient.dob)} • ${targetAcc.patient.gender}`,
      bloodGroup: targetAcc.patient.bloodGroup || "Unknown",
      departmentId: assignedDoc.departmentId,
      departmentName: assignedDeptName,
      doctorId: assignedDoc.id,
      doctorName: assignedDoc.name,
      room: assignedDoc.room,
      needsDoctorAssignment: false,
      returnReason: "Post-Lab Report Review",
      priority,
      triageStatus: "READY_FOR_DOCTOR",
      stage: nextStage,
      chiefComplaint: "Post-Lab Report Review",
      allergies: targetAcc.patient.allergies || "None listed",
      checkedInAt: visitTime,
      waitMinutes: nextWait,
      latestVitals: vitalEntry,
    };

    const logItem = {
      id: `tlog-${stamp}`,
      patientMrn: targetAcc.patient.mrn,
      patientName: targetAcc.patient.fullName,
      token,
      departmentName: assignedDeptName,
      doctorName: assignedDoc.name,
      priority,
      allergies: targetAcc.patient.allergies || "None listed",
      recordedAt: stampLabel,
      nurseName: staffUser.name,
      bp: vitalEntry.bp,
      heartRate: vitalEntry.heartRate,
      tempC: vitalEntry.tempC,
      spo2: vitalEntry.spo2,
      weightKg: vitalEntry.weightKg,
      painScore: vitalEntry.painScore,
      notes: vitalEntry.notes,
    };

    const sameDoctorAhead = hospitalQueue.filter(
      (q) =>
        q.doctorId === assignedDoc.id &&
        ["READY_FOR_DOCTOR", "IN_CONSULTATION"].includes(q.triageStatus),
    ).length;

    setHospitalQueue((prev) => [reviewQueueItem, ...prev]);
    setTriageLog((prev) => [logItem, ...prev]);
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              appointments: [reviewApt, ...acc.appointments],
              vitalsHistory: [vitalEntry, ...acc.vitalsHistory],
              liveQueue: {
                token,
                departmentName: assignedDeptName,
                doctorName: assignedDoc.name,
                room: assignedDoc.room,
                priority,
                stage: nextStage,
                patientsAhead: sameDoctorAhead,
                estimatedWaitMinutes: nextWait,
                checkedInAt: visitTime,
              },
            }
          : acc,
      ),
    );

    return {
      ok: true,
      token,
      patientName: targetAcc.patient.fullName,
      doctorName: assignedDoc.name,
      departmentName: assignedDeptName,
      room: assignedDoc.room,
    };
  }

  function reassignQueueDoctor({ queueId, nextDoctorId, reason }) {
    if (!staffUser || !["nurse", "receptionist"].includes(staffUser.role)) {
      return {
        ok: false,
        error: "Only Triage Nurses or Receptionists can transfer queued patients to another physician.",
      };
    }

    const entry = hospitalQueue.find((item) => item.id === queueId);
    if (!entry) {
      return { ok: false, error: "Queue entry not found." };
    }
    if (entry.triageStatus === "IN_CONSULTATION") {
      return {
        ok: false,
        error: "Patient is already in consultation — doctor reassignment is locked.",
      };
    }

    const nextDoc = specialists.find(
      (d) => d.id === nextDoctorId && d.departmentId !== "diagnostics",
    );
    if (!nextDoc) {
      return { ok: false, error: "Target clinical physician not found." };
    }
    if (nextDoc.id === entry.doctorId) {
      return {
        ok: false,
        error: `${entry.patientName} is already assigned to ${nextDoc.name}.`,
      };
    }

    const nextDept = departments.find((d) => d.id === nextDoc.departmentId);
    const nextDeptName = nextDept?.name || nextDoc.departmentName;
    const reasonNote = String(reason || "").trim();
    const nextStage =
      entry.triageStatus === "AWAITING_TRIAGE"
        ? `Transferred to ${nextDoc.name} • Awaiting Vitals`
        : `Reassigned to ${nextDoc.name} • Ready for Doctor`;

    setHospitalQueue((prev) =>
      prev.map((item) =>
        item.id === queueId
          ? {
              ...item,
              departmentId: nextDoc.departmentId,
              departmentName: nextDeptName,
              doctorId: nextDoc.id,
              doctorName: nextDoc.name,
              room: nextDoc.room,
              needsDoctorAssignment: false,
              stage: nextStage,
              transferNote:
                reasonNote ||
                `Transferred from ${entry.doctorName} due to room delay`,
            }
          : item,
      ),
    );

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.patient.mrn !== entry.patientMrn) return acc;
        return {
          ...acc,
          appointments: acc.appointments.map((apt) =>
            apt.id === entry.appointmentId ||
            (entry.token && apt.token === entry.token)
              ? {
                  ...apt,
                  doctorId: nextDoc.id,
                  doctorName: nextDoc.name,
                  departmentId: nextDoc.departmentId,
                  departmentName: nextDeptName,
                  room: nextDoc.room,
                  needsDoctorAssignment: false,
                }
              : apt,
          ),
          liveQueue: acc.liveQueue
            ? {
                ...acc.liveQueue,
                departmentName: nextDeptName,
                doctorName: nextDoc.name,
                room: nextDoc.room,
                stage: nextStage,
              }
            : acc.liveQueue,
        };
      }),
    );

    return {
      ok: true,
      patientName: entry.patientName,
      token: entry.token,
      previousDoctorName: entry.doctorName,
      nextDoctorName: nextDoc.name,
      room: nextDoc.room,
    };
  }

  function transferUpcomingAppointment({
    patientMrn,
    appointmentId,
    nextDoctorId,
    nextTime,
  }) {
    const targetMrn =
      staffUser?.role === "receptionist" ? patientMrn : session.activeMrn;
    if (!targetMrn) {
      return { ok: false, error: "Please sign in to switch your doctor or slot." };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === targetMrn);
    const targetApt = targetAcc?.appointments.find(
      (apt) => apt.id === appointmentId,
    );
    if (!targetAcc || !targetApt) {
      return { ok: false, error: "Appointment not found." };
    }
    if (!["BOOKED", "CONFIRMED"].includes(targetApt.status)) {
      return {
        ok: false,
        error: "Only upcoming appointments before check-in can switch doctors here.",
      };
    }

    const nextDoc = specialists.find(
      (d) => d.id === nextDoctorId && d.departmentId !== "diagnostics",
    );
    if (!nextDoc) {
      return { ok: false, error: "Selected physician not found." };
    }

    const chosenSlot = getDoctorSlots(nextDoc.id).find(
      (s) => s.time === nextTime && s.available,
    );
    if (!chosenSlot) {
      return {
        ok: false,
        error: `Slot ${nextTime} with ${nextDoc.name} is no longer open.`,
      };
    }

    const sameTimeConflict = targetAcc.appointments.find(
      (apt) =>
        apt.id !== appointmentId &&
        apt.date === targetApt.date &&
        apt.time === nextTime &&
        ACTIVE_APPOINTMENT_STATUSES.includes(apt.status),
    );
    if (sameTimeConflict) {
      return {
        ok: false,
        error: `Time conflict: ${sameTimeConflict.doctorName} is already booked on ${targetApt.date} at ${nextTime}.`,
      };
    }

    const nextDept = departments.find((d) => d.id === nextDoc.departmentId);
    const nextDeptName = nextDept?.name || nextDoc.departmentName;

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === targetMrn
          ? {
              ...acc,
              appointments: acc.appointments.map((apt) =>
                apt.id === appointmentId
                  ? {
                      ...apt,
                      doctorId: nextDoc.id,
                      doctorName: nextDoc.name,
                      departmentId: nextDoc.departmentId,
                      departmentName: nextDeptName,
                      room: nextDoc.room,
                      time: nextTime,
                      needsDoctorAssignment: false,
                      fee: apt.consultationPaid ? apt.fee : nextDoc.fee,
                    }
                  : apt,
              ),
              invoices: acc.invoices.map((inv) =>
                inv.linkedAppointmentId === appointmentId && inv.status === "UNPAID"
                  ? {
                      ...inv,
                      amount: nextDoc.fee,
                      description: `${nextDeptName} Consultation — ${nextDoc.name} (${nextTime})`,
                    }
                  : inv,
              ),
            }
          : acc,
      ),
    );

    return {
      ok: true,
      doctorName: nextDoc.name,
      room: nextDoc.room,
      time: nextTime,
    };
  }

  function collectLabSample({ patientMrn, labId, specimenNotes }) {
    if (!staffUser || staffUser.role !== "lab") {
      return {
        ok: false,
        error:
          "Only an authenticated Diagnostic Lab Technician can log sample collection.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const targetLab = targetAcc?.labOrders.find((item) => item.id === labId);
    if (!targetAcc || !targetLab) {
      return { ok: false, error: "Diagnostic test order not found." };
    }

    if (!targetLab.isPaid || targetLab.status === "AWAITING_PAYMENT") {
      return {
        ok: false,
        error:
          "Diagnostic test fee is unpaid. Direct patient to Front Desk Reception before collecting sample.",
      };
    }

    if (targetLab.status === "SAMPLE_COLLECTED") {
      return {
        ok: false,
        error: "Sample is already collected and awaiting analysis.",
      };
    }

    if (targetLab.status === "REPORT_READY") {
      return {
        ok: false,
        error: "Diagnostic report is already verified and published.",
      };
    }

    const mrnTail = String(patientMrn || "000").slice(-3);
    const usedBarcodes = new Set(
      targetAcc.labOrders
        .flatMap((item) => [item.sampleBarcode, ...(item.priorBarcodes || [])])
        .filter(Boolean),
    );
    let seq = usedBarcodes.size + 1;
    let sampleBarcode = `SMP-${mrnTail}-${String(seq).padStart(2, "0")}`;
    while (usedBarcodes.has(sampleBarcode)) {
      seq += 1;
      sampleBarcode = `SMP-${mrnTail}-${String(seq).padStart(2, "0")}`;
    }

    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const collectedAt = `${targetLab.orderedDate || "2026-12-09"} ${clockStr}`;
    const cleanedNotes = String(specimenNotes || "").trim();

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              labOrders: acc.labOrders.map((item) =>
                item.id === labId
                  ? {
                      ...item,
                      status: "SAMPLE_COLLECTED",
                      sampleBarcode,
                      sampleCollectedBy: staffUser.name,
                      sampleCollectedAt: collectedAt,
                      recollectionReason: null,
                      summary:
                        cleanedNotes ||
                        `Specimen ${sampleBarcode} collected by ${staffUser.name}. In diagnostic lab analysis.`,
                    }
                  : item,
              ),
            }
          : acc,
      ),
    );

    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      testCode: targetLab.testCode,
      testName: targetLab.testName,
      sampleBarcode,
      collectedAt,
    };
  }

  function rejectLabSampleForRecollection({
    patientMrn,
    labId,
    rejectionReason,
    notes,
  }) {
    if (!staffUser || staffUser.role !== "lab") {
      return {
        ok: false,
        error:
          "Only an authenticated Diagnostic Lab Technician can reject a specimen for recollection.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const targetLab = targetAcc?.labOrders.find((item) => item.id === labId);
    if (!targetAcc || !targetLab) {
      return { ok: false, error: "Diagnostic test order not found." };
    }

    if (targetLab.status !== "SAMPLE_COLLECTED") {
      return {
        ok: false,
        error: "Only barcoded samples currently in analysis can be sent back for recollection.",
      };
    }

    const cleanedReason = String(rejectionReason || "").trim();
    if (!cleanedReason) {
      return {
        ok: false,
        error: "Select or enter a specimen rejection reason before requesting recollection.",
      };
    }

    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const rejectedAt = `${targetLab.orderedDate || "2026-12-09"} ${clockStr}`;
    const cleanedNotes = String(notes || "").trim();
    const priorBarcodes = [
      ...(targetLab.priorBarcodes || []),
      ...(targetLab.sampleBarcode ? [targetLab.sampleBarcode] : []),
    ];

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              labOrders: acc.labOrders.map((item) =>
                item.id === labId
                  ? {
                      ...item,
                      status: "READY_FOR_SAMPLE",
                      isPaid: true,
                      sampleBarcode: null,
                      priorBarcodes,
                      recollectionReason: cleanedReason,
                      recollectionCount: (item.recollectionCount || 0) + 1,
                      rejectedBy: staffUser.name,
                      rejectedAt,
                      summary: `Recollection requested (${cleanedReason})${
                        cleanedNotes ? `: ${cleanedNotes}` : ""
                      } — Paid fee remains valid (no extra charge).`,
                    }
                  : item,
              ),
            }
          : acc,
      ),
    );

    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      testCode: targetLab.testCode,
      testName: targetLab.testName,
      rejectionReason: cleanedReason,
      rejectedAt,
    };
  }

  function verifyAndPublishLabReport({ patientMrn, labId, findings, summary }) {
    if (!staffUser || staffUser.role !== "lab") {
      return {
        ok: false,
        error:
          "Only an authenticated Diagnostic Lab Technician can verify and publish lab reports.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const targetLab = targetAcc?.labOrders.find((item) => item.id === labId);
    if (!targetAcc || !targetLab) {
      return { ok: false, error: "Diagnostic test order not found." };
    }

    if (!targetLab.isPaid || targetLab.status === "AWAITING_PAYMENT") {
      return {
        ok: false,
        error:
          "Diagnostic test fee is unpaid. Collect payment at Front Desk Reception first.",
      };
    }

    if (targetLab.status === "READY_FOR_SAMPLE") {
      return {
        ok: false,
        error:
          "Collect and barcode the patient's sample first before entering results.",
      };
    }

    if (targetLab.status === "REPORT_READY") {
      return {
        ok: false,
        error: "Diagnostic report is already verified and published.",
      };
    }

    const cleanedFindings = (Array.isArray(findings) ? findings : [])
      .map((row) => ({
        metric: String(row?.metric || "").trim(),
        value: String(row?.value || "").trim(),
        range: String(row?.range || "").trim() || "Clinical reference",
        flag: ["Normal", "High", "Low"].includes(row?.flag)
          ? row.flag
          : "Normal",
      }))
      .filter((row) => row.metric && row.value);

    if (cleanedFindings.length === 0) {
      return {
        ok: false,
        error:
          "Enter at least one diagnostic parameter measurement before verifying.",
      };
    }

    const hasFlaggedFinding = cleanedFindings.some(
      (row) => row.flag === "High" || row.flag === "Low",
    );
    const finalSummary =
      String(summary || "").trim() ||
      (hasFlaggedFinding
        ? "Out-of-range diagnostic parameter flagged. Physician follow-up review recommended."
        : "All evaluated diagnostic parameters are within normal reference limits.");

    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const verifiedAt = `${targetLab.orderedDate || "2026-12-09"} ${clockStr}`;

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              labOrders: acc.labOrders.map((item) =>
                item.id === labId
                  ? {
                      ...item,
                      status: "REPORT_READY",
                      verifiedBy: staffUser.name,
                      verifiedAt,
                      findings: cleanedFindings,
                      summary: finalSummary,
                    }
                  : item,
              ),
            }
          : acc,
      ),
    );

    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      testCode: targetLab.testCode,
      testName: targetLab.testName,
      verifiedAt,
      hasFlaggedFinding,
    };
  }

  function collectPharmacyPayment({
    patientMrn,
    invoiceId,
    paymentMethod = "UPI",
  }) {
    if (!staffUser || staffUser.role !== "pharmacist") {
      return {
        ok: false,
        error:
          "Only an authenticated Hospital Pharmacist can settle Pharmacy POS bills.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const inv = targetAcc?.invoices.find((item) => item.id === invoiceId);
    if (!targetAcc || !inv) {
      return { ok: false, error: "Pharmacy invoice not found." };
    }
    if (inv.category !== "PHARMACY") {
      return {
        ok: false,
        error:
          "Consultation and lab bills are collected at Front Desk Reception, not Pharmacy POS.",
      };
    }
    if (inv.status !== "UNPAID") {
      return { ok: false, error: "This pharmacy invoice is already paid." };
    }

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.patient.mrn !== patientMrn) return acc;
        const paidAcc = applyPaymentToAccount(
          acc,
          invoiceId,
          paymentMethod,
          "Pharmacy POS",
        );
        if (!inv.linkedRxId) return paidAcc;
        return {
          ...paidAcc,
          prescriptions: paidAcc.prescriptions.map((rx) =>
            rx.id === inv.linkedRxId
              ? {
                  ...rx,
                  dispenseStatus:
                    inv.isRefill || rx.dispenseStatus === "REFILL_QUEUED"
                      ? "READY_FOR_REFILL"
                      : rx.dispenseStatus === "DISPENSED"
                        ? "DISPENSED"
                        : "READY_TO_DISPENSE",
                }
              : rx,
          ),
        };
      }),
    );

    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      invoiceId,
      amount: inv.amount,
      paymentMethod,
      linkedRxId: inv.linkedRxId || null,
    };
  }

  function dispensePrescription({
    patientMrn,
    prescriptionId,
    counselingNotes,
    overrideAllergyCheck = false,
  }) {
    if (!staffUser || staffUser.role !== "pharmacist") {
      return {
        ok: false,
        error:
          "Only an authenticated Hospital Pharmacist can verify and dispense medications.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === patientMrn);
    const rx = targetAcc?.prescriptions.find(
      (item) => item.id === prescriptionId,
    );
    if (!targetAcc || !rx) {
      return { ok: false, error: "Prescription order not found." };
    }

    const activeStatuses = [
      "PENDING_DISPENSE",
      "READY_TO_DISPENSE",
      "REFILL_QUEUED",
      "READY_FOR_REFILL",
    ];
    if (!activeStatuses.includes(rx.dispenseStatus)) {
      return {
        ok: false,
        error:
          rx.dispenseStatus === "DISPENSED" || rx.status === "COMPLETED"
            ? "This prescription order has already been dispensed."
            : "No active dispense or refill request is queued for this standing prescription.",
      };
    }

    const unpaidLinked = targetAcc.invoices.find(
      (inv) =>
        inv.category === "PHARMACY" &&
        inv.status === "UNPAID" &&
        inv.linkedRxId === prescriptionId,
    );
    if (unpaidLinked) {
      return {
        ok: false,
        error: `Pharmacy POS bill (${unpaidLinked.id}, ₹${unpaidLinked.amount}) is unpaid. Collect payment at Pharmacy Counter before dispensing.`,
      };
    }

    const allergyWarning = findAllergyMedConflicts(
      targetAcc.patient.allergies,
      rx.items,
    );
    if (allergyWarning && !overrideAllergyCheck) {
      return { ok: false, error: allergyWarning };
    }

    const outOfStockItems = (rx.items || [])
      .map((med) =>
        pharmacyStock.find(
          (stock) =>
            stock.name.toLowerCase() === String(med.name || "").toLowerCase(),
        ),
      )
      .filter((stock) => stock && stock.stockUnits <= 0);

    if (outOfStockItems.length > 0) {
      return {
        ok: false,
        error: `Out of stock: ${outOfStockItems
          .map((s) => s.name)
          .join(", ")}. Restock medicine inventory first.`,
      };
    }

    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const dispensedAt = `2026-12-09 ${clockStr}`;
    const cleanedNote =
      String(counselingNotes || "").trim() ||
      "Counseling completed: dosage schedule & storage guidance verified with patient.";
    const isRefillFlow = rx.dispenseStatus === "READY_FOR_REFILL";

    const medNamesLower = new Set(
      (rx.items || []).map((m) => String(m.name || "").toLowerCase()),
    );

    setPharmacyStock((prev) =>
      prev.map((stock) =>
        medNamesLower.has(stock.name.toLowerCase())
          ? { ...stock, stockUnits: Math.max(0, stock.stockUnits - 1) }
          : stock,
      ),
    );

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === patientMrn
          ? {
              ...acc,
              prescriptions: acc.prescriptions.map((item) =>
                item.id === prescriptionId
                  ? {
                      ...item,
                      dispenseStatus: "DISPENSED",
                      dispensedBy: staffUser.name,
                      dispensedAt,
                      counselingNotes: cleanedNote,
                      dispenseHistory: [
                        {
                          action: isRefillFlow ? "REFILL_DISPENSED" : "DISPENSED",
                          by: staffUser.name,
                          at: dispensedAt,
                          note: cleanedNote,
                        },
                        ...(item.dispenseHistory || []),
                      ],
                    }
                  : item,
              ),
            }
          : acc,
      ),
    );

    return {
      ok: true,
      patientName: targetAcc.patient.fullName,
      prescriptionId,
      itemCount: (rx.items || []).length,
      dispensedAt,
      wasRefill: isRefillFlow,
    };
  }

  function restockPharmacyMedicine({ code, addUnits, batchNo, expiryDate }) {
    if (!staffUser || staffUser.role !== "pharmacist") {
      return {
        ok: false,
        error: "Only an authenticated Hospital Pharmacist can restock inventory.",
      };
    }

    const qty = Number(addUnits);
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        error: "Enter a valid positive quantity to add to pharmacy stock.",
      };
    }

    const existing = pharmacyStock.find((item) => item.code === code);
    if (!existing) {
      return { ok: false, error: "Medicine SKU not found in formulary." };
    }

    const cleanedBatch = String(batchNo || "").trim();
    const cleanedExpiry = String(expiryDate || "").trim();
    const nextStock = existing.stockUnits + Math.round(qty);

    setPharmacyStock((prev) =>
      prev.map((item) =>
        item.code === code
          ? {
              ...item,
              stockUnits: nextStock,
              batchNo: cleanedBatch || item.batchNo,
              expiryDate: cleanedExpiry || item.expiryDate,
            }
          : item,
      ),
    );

    return {
      ok: true,
      code,
      name: existing.name,
      newStock: nextStock,
      batchNo: cleanedBatch || existing.batchNo,
    };
  }

  function addPharmacyMedicine({
    code,
    name,
    category,
    unitPrice,
    stockUnits,
    reorderLevel,
    batchNo,
    expiryDate,
  }) {
    if (!staffUser || staffUser.role !== "pharmacist") {
      return {
        ok: false,
        error:
          "Only an authenticated Hospital Pharmacist can add medicines to formulary.",
      };
    }

    const cleanedName = String(name || "").trim();
    const cleanedCategory = String(category || "").trim() || "General";
    const parsedPrice = Number(unitPrice);
    const parsedStock = Number(stockUnits);
    const parsedReorder = Number(reorderLevel);
    const cleanedBatch = String(batchNo || "").trim() || "BATCH-NEW";
    const cleanedExpiry = String(expiryDate || "").trim() || "2027-12";

    if (!cleanedName) {
      return { ok: false, error: "Medicine name is required." };
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return { ok: false, error: "Enter a valid positive unit price (₹)." };
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      return { ok: false, error: "Initial stock units cannot be negative." };
    }

    const nextIndex = pharmacyStock.length + 101;
    const cleanedCode = (String(code || "").trim() || `MED-${nextIndex}`).toUpperCase();

    if (
      pharmacyStock.some(
        (item) =>
          item.code.toUpperCase() === cleanedCode ||
          item.name.toLowerCase() === cleanedName.toLowerCase(),
      )
    ) {
      return {
        ok: false,
        error: `A medicine with code ${cleanedCode} or name "${cleanedName}" already exists in formulary.`,
      };
    }

    const newItem = {
      code: cleanedCode,
      name: cleanedName,
      category: cleanedCategory,
      stockUnits: Math.round(parsedStock),
      reorderLevel: Number.isFinite(parsedReorder) && parsedReorder > 0 ? Math.round(parsedReorder) : 25,
      unitPrice: Math.round(parsedPrice),
      batchNo: cleanedBatch,
      expiryDate: cleanedExpiry,
    };

    setPharmacyStock((prev) => [newItem, ...prev]);

    return { ok: true, item: newItem };
  }

  function appendAdminAuditEntry({ title, summary, category = "Admin Governance" }) {
    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const entry = {
      id: `adm-log-${Date.now() % 100000}`,
      category,
      actor: staffUser?.name || "Hospital Admin",
      title,
      summary,
      timestamp: `2026-12-09 ${clockStr}`,
    };
    setAdminAuditLog((prev) => [entry, ...prev]);
    return entry;
  }

  function addStaffMember({
    name,
    role,
    department,
    shift,
    email,
    password,
    room,
    departmentId,
    qualifications,
    fee,
  }) {
    if (!staffUser || staffUser.role !== "admin") {
      return {
        ok: false,
        error:
          "Only an authenticated Hospital Administrator can provision staff accounts.",
      };
    }

    const allowedRoles = [
      "doctor",
      "nurse",
      "receptionist",
      "lab",
      "pharmacist",
      "admin",
    ];
    if (!allowedRoles.includes(role)) {
      return { ok: false, error: "Select a valid clinical or operational role." };
    }

    const cleanedName = String(name || "").trim();
    const cleanedEmail = String(email || "").trim().toLowerCase();
    const cleanedPassword = String(password || "").trim();
    const cleanedDept = String(department || "").trim();
    const cleanedShift =
      String(shift || "").trim() || "Day Shift • 08:00 AM – 04:00 PM";
    const cleanedRoom = String(room || "").trim();

    if (!cleanedName || !cleanedEmail || !cleanedDept) {
      return {
        ok: false,
        error: "Staff full name, email, and wing/department are required.",
      };
    }
    if (cleanedPassword.length < 6) {
      return {
        ok: false,
        error: "Temporary password must be at least 6 characters long.",
      };
    }
    if (
      staffRoster.some(
        (member) => member.email.toLowerCase() === cleanedEmail,
      )
    ) {
      return {
        ok: false,
        error: `A hospital staff account with email ${cleanedEmail} already exists.`,
      };
    }

    const prefixMap = {
      doctor: "DOC",
      nurse: "NUR",
      receptionist: "REC",
      lab: "LAB",
      pharmacist: "PHM",
      admin: "ADM",
    };
    const prefix = prefixMap[role];
    const roleExisting = staffRoster.filter((s) =>
      String(s.staffId || "").startsWith(`${prefix}-`),
    );
    const maxNum = roleExisting.reduce((max, item) => {
      const parsed = Number(String(item.staffId).split("-")[1] || 0);
      return Number.isFinite(parsed) && parsed > max ? parsed : max;
    }, {
      DOC: 100,
      NUR: 200,
      REC: 300,
      LAB: 400,
      PHM: 500,
      ADM: 600,
    }[prefix]);

    const newStaffId = `${prefix}-${maxNum + 1}`;
    const newMember = {
      staffId: newStaffId,
      email: cleanedEmail,
      password: cleanedPassword,
      name: cleanedName,
      role,
      department: cleanedDept,
      shift: cleanedShift,
      active: true,
      ...(role === "doctor"
        ? {
            departmentId: departmentId || "general-medicine",
            room: cleanedRoom || "Room 109",
            qualifications: String(qualifications || "").trim() || "MBBS, MD",
            fee: Number(fee) > 0 ? Math.round(Number(fee)) : 600,
            doctorId: `doc-${newStaffId.toLowerCase()}`,
          }
        : {}),
    };

    setStaffRoster((prev) => [newMember, ...prev]);
    appendAdminAuditEntry({
      title: `Onboarded ${newMember.name} (${newStaffId})`,
      summary: `Provisioned ${role.toUpperCase()} account in ${cleanedDept} • ${cleanedShift}.`,
    });

    syncBackendInBackground("/api/admin/staff", {
      method: "POST",
      body: {
        name: cleanedName,
        role,
        department: cleanedDept,
        departmentId: role === "doctor" ? departmentId || "general-medicine" : undefined,
        shift: cleanedShift,
        email: cleanedEmail,
        password: cleanedPassword,
        room: role === "doctor" ? cleanedRoom || "Room 109" : undefined,
        qualifications: role === "doctor" ? qualifications : undefined,
        fee: role === "doctor" ? Number(fee) : undefined,
      },
    });

    return { ok: true, staffMember: newMember };
  }

  function updateStaffRosterMember({
    staffId,
    shift,
    department,
    departmentId,
    active,
    room,
    fee,
    password,
  }) {
    if (!staffUser || staffUser.role !== "admin") {
      return {
        ok: false,
        error:
          "Only an authenticated Hospital Administrator can modify the staff roster.",
      };
    }

    const target = staffRoster.find((item) => item.staffId === staffId);
    if (!target) {
      return { ok: false, error: "Staff account not found." };
    }
    if (target.staffId === staffUser.staffId && active === false) {
      return {
        ok: false,
        error: "Cannot mark your own active Admin account On Leave.",
      };
    }

    const cleanedPassword =
      password !== undefined ? String(password).trim() : "";
    if (password !== undefined && cleanedPassword.length > 0 && cleanedPassword.length < 6) {
      return {
        ok: false,
        error: "Reset password must be at least 6 characters.",
      };
    }

    const parsedFee = fee !== undefined && fee !== "" ? Number(fee) : null;
    if (
      parsedFee !== null &&
      (!Number.isFinite(parsedFee) || parsedFee < 100 || parsedFee > 25000)
    ) {
      return {
        ok: false,
        error: "Doctor consultation fee must be between ₹100 and ₹25,000.",
      };
    }

    const nextActive = typeof active === "boolean" ? active : target.active !== false;
    const nextShift = String(shift || "").trim() || target.shift;
    const resolvedDeptObj =
      departmentId && target.role === "doctor"
        ? departments.find((d) => d.id === departmentId)
        : null;
    const nextDept =
      resolvedDeptObj?.name || String(department || "").trim() || target.department;
    const nextDeptId = resolvedDeptObj?.id || target.departmentId;
    const nextRoom =
      room !== undefined && String(room).trim()
        ? String(room).trim()
        : target.room;

    setStaffRoster((prev) =>
      prev.map((item) =>
        item.staffId === staffId
          ? {
              ...item,
              active: nextActive,
              shift: nextShift,
              department: nextDept,
              ...(cleanedPassword ? { password: cleanedPassword } : {}),
              ...(item.role === "doctor"
                ? {
                    departmentId: nextDeptId,
                    ...(nextRoom ? { room: nextRoom } : {}),
                    ...(parsedFee !== null ? { fee: Math.round(parsedFee) } : {}),
                  }
                : {}),
            }
          : item,
      ),
    );

    const changes = [];
    if (typeof active === "boolean") {
      changes.push(`Duty status: ${nextActive ? "On Duty" : "On Leave"}`);
    }
    if (shift && nextShift !== target.shift) {
      changes.push(`Shift: ${nextShift}`);
    }
    if (nextRoom && nextRoom !== target.room) {
      changes.push(`Room: ${nextRoom}`);
    }
    if (parsedFee !== null) {
      changes.push(`Consult fee: ₹${Math.round(parsedFee)}`);
    }
    if (cleanedPassword) {
      changes.push("Credentials password reset");
    }

    appendAdminAuditEntry({
      title: `Updated Roster — ${target.name} (${staffId})`,
      summary:
        changes.length > 0
          ? `${changes.join(" • ")} • Dept: ${nextDept}.`
          : `Duty status: ${nextActive ? "On Duty" : "On Leave"} • Shift: ${nextShift} • Dept: ${nextDept}.`,
    });

    syncBackendInBackground(`/api/admin/staff/${staffId}`, {
      method: "PATCH",
      body: {
        active: typeof active === "boolean" ? nextActive : undefined,
        shift: shift ? nextShift : undefined,
        room: room !== undefined ? nextRoom : undefined,
        fee: parsedFee !== null ? Math.round(parsedFee) : undefined,
        password: cleanedPassword || undefined,
      },
    });

    return {
      ok: true,
      staffId,
      name: target.name,
      active: nextActive,
      shift: nextShift,
      room: nextRoom,
      fee: parsedFee !== null ? Math.round(parsedFee) : target.fee,
      passwordReset: Boolean(cleanedPassword),
    };
  }

  function updateDepartmentFee({ departmentId, fee }) {
    if (!staffUser || staffUser.role !== "admin") {
      return {
        ok: false,
        error: "Only an authenticated Hospital Administrator can adjust clinical wing tariffs.",
      };
    }

    const targetDept = departments.find((d) => d.id === departmentId);
    if (!targetDept) {
      return { ok: false, error: "Hospital wing not found." };
    }

    const numericFee = Number(fee);
    if (!Number.isFinite(numericFee) || numericFee < 100 || numericFee > 25000) {
      return {
        ok: false,
        error: "Standard wing fee must be between ₹100 and ₹25,000.",
      };
    }

    const roundedFee = Math.round(numericFee);
    setDepartmentFees((prev) => ({
      ...prev,
      [departmentId]: roundedFee,
    }));

    appendAdminAuditEntry({
      title: `Updated Wing Tariff — ${targetDept.name}`,
      summary: `Standard fee adjusted from ₹${targetDept.fee} to ₹${roundedFee} across Hospital Booking & OPD Counters.`,
    });

    syncBackendInBackground(`/api/admin/departments/${departmentId}/fee`, {
      method: "PATCH",
      body: { fee: roundedFee },
    });

    return {
      ok: true,
      departmentId,
      departmentName: targetDept.name,
      fee: roundedFee,
    };
  }

  function setPatientBillingHold({ mrn, hasEmergencyDebt, reason }) {
    if (!staffUser || staffUser.role !== "admin") {
      return {
        ok: false,
        error: "Only an authenticated Hospital Administrator can override patient billing holds.",
      };
    }

    const targetAcc = accounts.find((acc) => acc.patient.mrn === mrn);
    if (!targetAcc) {
      return { ok: false, error: "Patient MRN account not found." };
    }

    const nextHold = Boolean(hasEmergencyDebt);
    const cleanedReason =
      String(reason || "").trim() ||
      (nextHold
        ? "Placed on temporary emergency billing hold pending counter settlement."
        : "Billing clearance restored by Hospital Administration.");

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.patient.mrn === mrn
          ? {
              ...acc,
              patient: {
                ...acc.patient,
                hasEmergencyDebt: nextHold,
              },
            }
          : acc,
      ),
    );

    appendAdminAuditEntry({
      title: `${nextHold ? "Applied" : "Cleared"} Billing Hold — ${targetAcc.patient.fullName} (${mrn})`,
      summary: cleanedReason,
    });

    syncBackendInBackground(`/api/admin/patients/${mrn}/billing-hold`, {
      method: "PATCH",
      body: { hasEmergencyDebt: nextHold, reason: cleanedReason },
    });

    return {
      ok: true,
      mrn,
      patientName: targetAcc.patient.fullName,
      hasEmergencyDebt: nextHold,
    };
  }

  function submitLeaveRequest({ leaveType, startDate, endDate, reason }) {
    if (!staffUser || session.role === "patient") {
      return {
        ok: false,
        error: "Only authenticated hospital staff members can submit leave requests.",
      };
    }

    const cleanedType = String(leaveType || "").trim() || "Casual / Personal Leave";
    const cleanStart = String(startDate || "").trim();
    const cleanEnd = String(endDate || cleanStart).trim();
    const cleanReason = String(reason || "").trim();

    if (!cleanStart || !cleanEnd) {
      return { ok: false, error: "Select both start and end dates for your leave." };
    }
    if (cleanEnd < cleanStart) {
      return {
        ok: false,
        error: "Leave end date cannot be earlier than the start date.",
      };
    }
    if (cleanReason.length < 5) {
      return {
        ok: false,
        error: "Provide a brief clinical coverage or leave reason (at least 5 characters).",
      };
    }

    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const newReq = {
      id: `lv-${Date.now() % 100000}`,
      staffId: staffUser.staffId,
      staffName: staffUser.name,
      role: staffUser.role,
      department: staffUser.department,
      leaveType: cleanedType,
      startDate: cleanStart,
      endDate: cleanEnd,
      reason: cleanReason,
      status: "PENDING",
      requestedAt: `2026-12-09 ${clockStr}`,
      reviewedBy: null,
      reviewedAt: null,
      reviewerNote: "",
    };

    setLeaveRequests((prev) => [newReq, ...prev]);

    syncBackendInBackground("/api/staff/leave-requests", {
      method: "POST",
      body: {
        leaveType: cleanedType,
        startDate: cleanStart,
        endDate: cleanEnd,
        reason: cleanReason,
      },
    });

    return { ok: true, request: newReq };
  }

  function reviewLeaveRequest({
    requestId,
    decision,
    reviewerNote,
    markOnLeaveNow = false,
    holdDoctorSlotsNow = false,
  }) {
    if (!staffUser || staffUser.role !== "admin") {
      return {
        ok: false,
        error: "Only an authenticated Hospital Administrator can review leave requests.",
      };
    }
    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return { ok: false, error: "Invalid leave review decision." };
    }

    const targetReq = leaveRequests.find((r) => r.id === requestId);
    if (!targetReq) {
      return { ok: false, error: "Leave request not found." };
    }
    if (targetReq.status !== "PENDING") {
      return { ok: false, error: "This leave request has already been reviewed." };
    }

    const clockStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const reviewedAt = `2026-12-09 ${clockStr}`;
    const cleanedNote =
      String(reviewerNote || "").trim() ||
      (decision === "APPROVED"
        ? "Approved by Hospital Administration with shift coverage noted."
        : "Declined due to current OPD staffing minimum requirements.");

    if (
      decision === "APPROVED" &&
      markOnLeaveNow &&
      targetReq.staffId !== staffUser.staffId
    ) {
      setStaffRoster((prev) =>
        prev.map((member) =>
          member.staffId === targetReq.staffId
            ? { ...member, active: false }
            : member,
        ),
      );
      if (holdDoctorSlotsNow) {
        const staffMember = staffRoster.find(
          (m) => m.staffId === targetReq.staffId,
        );
        if (staffMember?.doctorId) {
          holdAllOpenSlots({ doctorId: staffMember.doctorId });
        }
      }
    }

    setLeaveRequests((prev) =>
      prev.map((item) =>
        item.id === requestId
          ? {
              ...item,
              status: decision,
              reviewedBy: staffUser.name,
              reviewedAt,
              reviewerNote: cleanedNote,
            }
          : item,
      ),
    );

    appendAdminAuditEntry({
      title: `${decision === "APPROVED" ? "Approved" : "Rejected"} Leave — ${targetReq.staffName} (${targetReq.staffId})`,
      summary: `${targetReq.leaveType} (${targetReq.startDate} to ${targetReq.endDate})${
        decision === "APPROVED" && markOnLeaveNow ? " • Marked On Leave immediately" : ""
      } • ${cleanedNote}`,
    });

    syncBackendInBackground(`/api/admin/leave-requests/${requestId}/review`, {
      method: "PATCH",
      body: {
        decision,
        reviewerNote: cleanedNote,
        markOnLeaveNow,
        holdDoctorSlotsNow,
      },
    });

    return {
      ok: true,
      requestId,
      decision,
      staffName: targetReq.staffName,
      staffId: targetReq.staffId,
      markedOnLeave: decision === "APPROVED" && markOnLeaveNow,
    };
  }

  return (
    <HospitalSessionContext.Provider
      value={{
        isAuthenticated: Boolean(activeAccount || staffUser),
        role: activeAccount ? session.role : staffUser ? staffUser.role : null,
        staffUser,
        patient,
        appointments,
        liveQueue,
        setLiveQueue,
        vitalsHistory,
        labOrders,
        prescriptions,
        invoices,
        pharmacyStock,
        staffRoster,
        departments,
        specialists,
        leaveRequests,
        adminAuditLog,
        hospitalQueue: liveHospitalQueue,
        triageLog,
        doctorConsultations,
        doctorFocusedQueueId,
        setDoctorFocusedQueueId,
        patientAccounts: enrichedAccounts,
        pendingLandingSlot,
        signInAsPatient,
        signInAsStaff,
        registerPatient,
        signOut,
        selectPendingLandingSlot,
        clearPendingLandingSlot,
        recordTriageAssessment,
        updateQueuePriorityAndRouting,
        routePostLabReturnToDoctor,
        reassignQueueDoctor,
        startDoctorConsultation,
        completeDoctorConsultation,
        getDoctorSlots,
        getDoctorScheduleStatus,
        updateDoctorScheduleStatus,
        holdNextOpenSlotAsBuffer,
        holdAllOpenSlots,
        releaseHeldSlots,
        addOverflowSlot,
        toggleDoctorSlot,
        bookAppointment,
        cancelAppointment,
        rescheduleAppointment,
        transferUpcomingAppointment,
        payInvoice,
        checkInScheduledAppointment,
        registerWalkInAndCheckIn,
        bookScheduledAppointmentByReceptionist,
        collectReceptionPayment,
        collectAllPatientReceptionBills,
        cancelAppointmentForPatient,
        markAppointmentNoShow,
        rescheduleAppointmentForPatient,
        updatePatientRecordByReceptionist,
        collectLabSample,
        rejectLabSampleForRecollection,
        verifyAndPublishLabReport,
        collectPharmacyPayment,
        dispensePrescription,
        restockPharmacyMedicine,
        addPharmacyMedicine,
        addStaffMember,
        updateStaffRosterMember,
        updateDepartmentFee,
        setPatientBillingHold,
        submitLeaveRequest,
        reviewLeaveRequest,
        appendAdminAuditEntry,
        requestPrescriptionRefill,
        updatePatientProfile,
      }}
    >
      {children}
    </HospitalSessionContext.Provider>
  );
}

export function useHospitalSession() {
  const ctx = useContext(HospitalSessionContext);
  if (!ctx) {
    throw new Error(
      "useHospitalSession must be used inside HospitalSessionProvider",
    );
  }
  return ctx;
}

export function useOptionalHospitalSession() {
  return useContext(HospitalSessionContext);
}
