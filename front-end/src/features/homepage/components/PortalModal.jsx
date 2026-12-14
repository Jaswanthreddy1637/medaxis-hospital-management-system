import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HOSPITAL_PORTALS,
  LIVE_QUEUE_ITEMS,
} from "../hospitalData.js";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import {
  DEFAULT_ADMIN_LOGIN,
  DEFAULT_DOCTOR_LOGIN,
  DEFAULT_LAB_LOGIN,
  DEFAULT_NURSE_LOGIN,
  DEFAULT_PATIENT_LOGIN,
  DEFAULT_PHARMACIST_LOGIN,
  DEFAULT_RECEPTIONIST_LOGIN,
  MIN_BOOKING_DATE,
} from "../../shared/hospitalSessionHelpers.js";
import { RoleCategoryBanner, getRoleVisualMeta } from "./CategoryVisuals.jsx";

const GENDER_OPTIONS = ["Female", "Male", "Other", "Prefer not to say"];
const BLOOD_GROUP_OPTIONS = ["Unknown", "O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

const STAFF_ROLE_PORTALS = {
  nurse: {
    route: "/nurse",
    defaults: DEFAULT_NURSE_LOGIN,
    placeholder: "e.g. kavya.menon@medaxis.hospital or NUR-201",
    hintTitle: "Nursing Desk Access",
    hintIcon: "fa-solid fa-user-nurse",
  },
  doctor: {
    route: "/doctor",
    defaults: DEFAULT_DOCTOR_LOGIN,
    placeholder: "e.g. ananya.mehta@medaxis.hospital or DOC-101 (or DOC-102)",
    hintTitle: "Physician Access",
    hintIcon: "fa-solid fa-user-doctor",
  },
  receptionist: {
    route: "/receptionist",
    defaults: DEFAULT_RECEPTIONIST_LOGIN,
    placeholder: "e.g. priya.desai@medaxis.hospital or REC-301",
    hintTitle: "Front Desk Access",
    hintIcon: "fa-solid fa-desktop",
  },
  lab: {
    route: "/lab",
    defaults: DEFAULT_LAB_LOGIN,
    placeholder: "e.g. arjun.patel@medaxis.hospital or LAB-401",
    hintTitle: "Diagnostic Lab Access",
    hintIcon: "fa-solid fa-flask-vial",
  },
  pharmacist: {
    route: "/pharmacist",
    defaults: DEFAULT_PHARMACIST_LOGIN,
    placeholder: "e.g. meera.krishnan@medaxis.hospital or PHM-501",
    hintTitle: "Pharmacy POS Access",
    hintIcon: "fa-solid fa-pills",
  },
  admin: {
    route: "/admin",
    defaults: DEFAULT_ADMIN_LOGIN,
    placeholder: "e.g. vikramaditya.rao@medaxis.hospital or ADM-601",
    hintTitle: "Hospital Admin Console Access",
    hintIcon: "fa-solid fa-hospital",
  },
};

function PortalModal({
  modalMode,
  initialPortalRole,
  initialAuthTab,
  pendingBooking,
  onClose,
}) {
  const navigate = useNavigate();
  const { specialists, signInAsPatient, signInAsStaff, registerPatient } =
    useHospitalSession();

  const [authTab, setAuthTab] = useState(initialAuthTab || "signin");
  const [selectedRole, setSelectedRole] = useState(
    initialPortalRole || "patient",
  );
  const [signInIdentifier, setSignInIdentifier] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDob, setRegDob] = useState("");
  const [regGender, setRegGender] = useState("Female");
  const [regBloodGroup, setRegBloodGroup] = useState("Unknown");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    if (!modalMode) return;
    if (initialAuthTab) setAuthTab(initialAuthTab);
    if (initialPortalRole && initialPortalRole !== "lobby") {
      setSelectedRole(initialPortalRole);
    }
    setAuthError("");
    setAuthNotice("");
  }, [modalMode, initialAuthTab, initialPortalRole]);

  useEffect(() => {
    document.body.classList.toggle("modal-open", Boolean(modalMode));
    return () => document.body.classList.remove("modal-open");
  }, [modalMode]);

  if (!modalMode) return null;

  const selectedDoctor = pendingBooking?.doctorId
    ? specialists.find((d) => d.id === pendingBooking.doctorId)
    : null;

  const activePortalMeta =
    HOSPITAL_PORTALS.find(
      (p) => p.id === (authTab === "register" ? "patient" : selectedRole),
    ) || HOSPITAL_PORTALS[0];

  const roleVisualMeta = getRoleVisualMeta(activePortalMeta.id);

  function resetFormFeedback() {
    setAuthError("");
    setAuthNotice("");
  }

  function handleClose() {
    resetFormFeedback();
    setSignInPassword("");
    setRegPassword("");
    setShowSignInPassword(false);
    setShowRegPassword(false);
    onClose();
  }

  function handleSignInSubmit(event) {
    event.preventDefault();
    resetFormFeedback();

    if (selectedRole === "patient") {
      const result = signInAsPatient({
        identifier: signInIdentifier,
        password: signInPassword,
        pendingBooking,
      });

      if (!result.ok) {
        setAuthError(result.error);
        return;
      }

      setSignInIdentifier("");
      handleClose();
      navigate(pendingBooking ? "/patient/appointments" : "/patient");
      return;
    }

    const staffPortalMeta = STAFF_ROLE_PORTALS[selectedRole];
    if (staffPortalMeta) {
      const result = signInAsStaff({
        role: selectedRole,
        identifier: signInIdentifier,
        password: signInPassword,
      });

      if (!result.ok) {
        setAuthError(result.error);
        return;
      }

      setSignInIdentifier("");
      handleClose();
      navigate(staffPortalMeta.route);
      return;
    }

    setAuthNotice(
      `Select your assigned portal role above and enter your MedAxis credentials to open ${activePortalMeta.role}.`,
    );
  }

  function handleRegisterSubmit(event) {
    event.preventDefault();
    resetFormFeedback();

    const result = registerPatient({
      fullName: regName,
      phone: regPhone,
      email: regEmail,
      dob: regDob,
      gender: regGender,
      bloodGroup: regBloodGroup,
      password: regPassword,
      pendingBooking,
    });

    if (!result.ok) {
      setAuthError(result.error);
      return;
    }

    setRegName("");
    setRegPhone("");
    setRegEmail("");
    setRegDob("");
    handleClose();
    navigate(pendingBooking ? "/patient/appointments" : "/patient");
  }

  return (
    <div className="mx-modal-overlay" role="dialog" aria-modal="true">
      <div
        className={`mx-modal-card ${
          modalMode === "lobby"
            ? "is-wide"
            : modalMode === "signin"
              ? "is-auth-wide"
              : ""
        }`}
      >
        <div className="mx-modal-accent-bar"></div>
        <button
          type="button"
          className="mx-modal-close"
          onClick={handleClose}
          aria-label="Close modal"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>

        {modalMode === "lobby" && (
          <div className="mx-modal-inner">
            <div className="mx-modal-head">
              <span className="section-kicker">Waiting-Room Screen</span>
              <h3>Live Lobby Token Board</h3>
              <p>Current queue status across hospital consultation rooms.</p>
            </div>

            <div className="lobby-kiosk-list">
              {LIVE_QUEUE_ITEMS.map((item) => (
                <div className="lobby-kiosk-row" key={item.token}>
                  <div>
                    <span className="token-tag">{item.token}</span>
                    <div style={{ fontSize: 12, color: "#9bb4bd" }}>
                      {item.departmentName}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#6ee7b7",
                      }}
                    >
                      {item.stage}
                    </div>
                    <div style={{ fontSize: 11, color: "#9bb4bd" }}>
                      Est. {item.waitMinutes}m wait
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mx-modal-actions" style={{ marginTop: 18 }}>
              <button
                type="button"
                className="btn-outline"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {modalMode === "signin" && (
          <div className="mx-auth-split">
            <RoleCategoryBanner role={activePortalMeta} />

            <div className="mx-modal-inner">
              <div className="mx-modal-head">
                <span className="section-kicker">
                  {authTab === "signin"
                    ? `${activePortalMeta.shortLabel} Access`
                    : "New Patient Account"}
                </span>
                <h3>
                  {authTab === "signin"
                    ? `Sign In — ${activePortalMeta.role}`
                    : "Create Patient Account"}
                </h3>
                <p>
                  {authTab === "signin"
                    ? "Sign in with your registered email, phone number, or MRN and password."
                    : "Register once to receive your hospital MRN, book appointments, and access records."}
                </p>
              </div>

              {selectedDoctor && (
                <div className="pending-slot-banner">
                  <i className="fa-solid fa-calendar-check"></i>
                  <div>
                    <strong>
                      Sign in or register as a Patient to book{" "}
                      {selectedDoctor.name}
                    </strong>
                    <span>
                      {selectedDoctor.departmentName}
                      {pendingBooking?.slot
                        ? ` • ${pendingBooking.slot}`
                        : ""}{" "}
                      • {selectedDoctor.room}
                    </span>
                  </div>
                </div>
              )}

              <div className="auth-mode-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === "signin"}
                  className={`auth-mode-btn ${
                    authTab === "signin" ? "is-active" : ""
                  }`}
                  onClick={() => {
                    setAuthTab("signin");
                    resetFormFeedback();
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === "register"}
                  className={`auth-mode-btn ${
                    authTab === "register" ? "is-active" : ""
                  }`}
                  onClick={() => {
                    setAuthTab("register");
                    setSelectedRole("patient");
                    resetFormFeedback();
                  }}
                >
                  New Patient Register
                </button>
              </div>

              {authTab === "signin" ? (
                <>
                  <div className="role-grid-picker">
                    {HOSPITAL_PORTALS.filter((a) => a.id !== "lobby").map(
                      (actor) => (
                        <button
                          key={actor.id}
                          type="button"
                          className={`role-picker-btn ${
                            selectedRole === actor.id ? "is-active" : ""
                          }`}
                          onClick={() => {
                            setSelectedRole(actor.id);
                            resetFormFeedback();
                          }}
                        >
                          <i className={actor.icon}></i>
                          <span>{actor.shortLabel}</span>
                        </button>
                      ),
                    )}
                  </div>

                  <form className="mx-form" onSubmit={handleSignInSubmit}>
                    <div className="mx-field">
                      <label htmlFor="modal-signin-email">
                        {selectedRole === "patient"
                          ? "Email, Phone, or MRN"
                          : "Email / Staff ID"}
                      </label>
                      <input
                        id="modal-signin-email"
                        type="text"
                        required
                        className="mx-input"
                        placeholder={
                          selectedRole === "patient"
                            ? "e.g. aarav.sharma@example.com or MRN-2026-0418"
                            : STAFF_ROLE_PORTALS[selectedRole]?.placeholder ||
                              "staff@medaxis.hospital"
                        }
                        value={signInIdentifier}
                        onChange={(e) => {
                          setSignInIdentifier(e.target.value);
                          setAuthError("");
                        }}
                      />
                    </div>

                    <div className="mx-field">
                      <label htmlFor="modal-signin-pass">Password</label>
                      <div className="mx-pass-field">
                        <input
                          id="modal-signin-pass"
                          type={showSignInPassword ? "text" : "password"}
                          required
                          className="mx-input"
                          placeholder="Enter your password"
                          value={signInPassword}
                          onChange={(e) => {
                            setSignInPassword(e.target.value);
                            setAuthError("");
                          }}
                        />
                        <button
                          type="button"
                          className="mx-pass-toggle"
                          aria-label={
                            showSignInPassword
                              ? "Hide password"
                              : "Show password"
                          }
                          onClick={() =>
                            setShowSignInPassword((prev) => !prev)
                          }
                        >
                          <i
                            className={
                              showSignInPassword
                                ? "fa-regular fa-eye-slash"
                                : "fa-regular fa-eye"
                            }
                          ></i>
                        </button>
                      </div>
                    </div>

                    {authError && (
                      <div className="mx-auth-error" role="alert">
                        <i className="fa-solid fa-circle-exclamation"></i>
                        <span>{authError}</span>
                      </div>
                    )}

                    {authNotice && (
                      <div className="mx-confirm-box" role="status">
                        <p>{authNotice}</p>
                      </div>
                    )}

                    <div className="mx-modal-actions">
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={handleClose}
                      >
                        Back
                      </button>
                      <button type="submit" className="btn-primary">
                        {roleVisualMeta.ctaLabel}
                      </button>
                    </div>

                    {selectedRole === "patient" && (
                      <div className="mx-auth-hint">
                        <i
                          className="fa-regular fa-id-card"
                          aria-hidden="true"
                        ></i>
                        <span>
                          <strong>Registered Patient Access:</strong>{" "}
                          <code>{DEFAULT_PATIENT_LOGIN.email}</code> or{" "}
                          <code>{DEFAULT_PATIENT_LOGIN.mrn}</code> • Password:{" "}
                          <code>{DEFAULT_PATIENT_LOGIN.password}</code>
                        </span>
                      </div>
                    )}

                    {STAFF_ROLE_PORTALS[selectedRole] && (
                      <div className="mx-auth-hint">
                        <i
                          className={STAFF_ROLE_PORTALS[selectedRole].hintIcon}
                          aria-hidden="true"
                        ></i>
                        <span>
                          <strong>
                            {STAFF_ROLE_PORTALS[selectedRole].hintTitle}:
                          </strong>{" "}
                          <code>
                            {STAFF_ROLE_PORTALS[selectedRole].defaults.email}
                          </code>{" "}
                          or{" "}
                          <code>
                            {STAFF_ROLE_PORTALS[selectedRole].defaults.staffId}
                          </code>{" "}
                          • Password:{" "}
                          <code>
                            {STAFF_ROLE_PORTALS[selectedRole].defaults.password}
                          </code>
                        </span>
                      </div>
                    )}
                  </form>
                </>
              ) : (
                <form className="mx-form" onSubmit={handleRegisterSubmit}>
                  <div className="mx-field">
                    <label htmlFor="reg-patient-name">Full Name</label>
                    <input
                      id="reg-patient-name"
                      type="text"
                      required
                      className="mx-input"
                      placeholder="Enter your full name"
                      value={regName}
                      onChange={(e) => {
                        setRegName(e.target.value);
                        setAuthError("");
                      }}
                    />
                  </div>

                  <div className="mx-form-row">
                    <div className="mx-field">
                      <label htmlFor="reg-patient-phone">Phone Number</label>
                      <input
                        id="reg-patient-phone"
                        type="tel"
                        required
                        className="mx-input"
                        placeholder="+91 98765 43210"
                        value={regPhone}
                        onChange={(e) => {
                          setRegPhone(e.target.value);
                          setAuthError("");
                        }}
                      />
                    </div>
                    <div className="mx-field">
                      <label htmlFor="reg-patient-dob">Date of Birth</label>
                      <input
                        id="reg-patient-dob"
                        type="date"
                        required
                        max={MIN_BOOKING_DATE}
                        className="mx-input"
                        value={regDob}
                        onChange={(e) => {
                          setRegDob(e.target.value);
                          setAuthError("");
                        }}
                      />
                    </div>
                  </div>

                  <div className="mx-form-row">
                    <div className="mx-field">
                      <label htmlFor="reg-patient-gender">Gender</label>
                      <select
                        id="reg-patient-gender"
                        className="mx-input"
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value)}
                      >
                        {GENDER_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mx-field">
                      <label htmlFor="reg-patient-blood">Blood Group</label>
                      <select
                        id="reg-patient-blood"
                        className="mx-input"
                        value={regBloodGroup}
                        onChange={(e) => setRegBloodGroup(e.target.value)}
                      >
                        {BLOOD_GROUP_OPTIONS.map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mx-field">
                    <label htmlFor="reg-patient-email">Email Address</label>
                    <input
                      id="reg-patient-email"
                      type="email"
                      required
                      className="mx-input"
                      placeholder="you@example.com"
                      value={regEmail}
                      onChange={(e) => {
                        setRegEmail(e.target.value);
                        setAuthError("");
                      }}
                    />
                  </div>

                  <div className="mx-field">
                    <label htmlFor="reg-patient-pass">Create Password</label>
                    <div className="mx-pass-field">
                      <input
                        id="reg-patient-pass"
                        type={showRegPassword ? "text" : "password"}
                        required
                        minLength={6}
                        className="mx-input"
                        placeholder="At least 6 characters"
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          setAuthError("");
                        }}
                      />
                      <button
                        type="button"
                        className="mx-pass-toggle"
                        aria-label={
                          showRegPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowRegPassword((prev) => !prev)}
                      >
                        <i
                          className={
                            showRegPassword
                              ? "fa-regular fa-eye-slash"
                              : "fa-regular fa-eye"
                          }
                        ></i>
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <div className="mx-auth-error" role="alert">
                      <i className="fa-solid fa-circle-exclamation"></i>
                      <span>{authError}</span>
                    </div>
                  )}

                  <div className="mx-modal-actions">
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={handleClose}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Create Patient Account
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PortalModal;
