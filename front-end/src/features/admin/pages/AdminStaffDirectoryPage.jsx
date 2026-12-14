import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

const ROLE_TABS = [
  { id: "ALL", label: "All Staff" },
  { id: "doctor", label: "Doctors" },
  { id: "nurse", label: "Nurses" },
  { id: "receptionist", label: "Reception" },
  { id: "lab", label: "Lab Techs" },
  { id: "pharmacist", label: "Pharmacists" },
  { id: "admin", label: "Admins" },
];

const SHIFT_PRESETS = [
  "Day Shift • 08:00 AM – 04:00 PM",
  "Morning Shift • 07:00 AM – 03:00 PM",
  "OPD Shift • 09:00 AM – 04:00 PM",
  "Evening Shift • 02:00 PM – 10:00 PM",
  "Night Call • 08:00 PM – 08:00 AM",
];

function AdminStaffDirectoryPage() {
  const {
    staffUser,
    staffRoster,
    departments,
    specialists,
    leaveRequests,
    addStaffMember,
    updateStaffRosterMember,
    reviewLeaveRequest,
  } = useHospitalSession();
  const [searchParams, setSearchParams] = useSearchParams();

  const clinicalDepartments = departments.filter(
    (d) => d.id !== "diagnostics",
  );

  const [sectionView, setSectionView] = useState(
    searchParams.get("tab") === "leaves" ? "LEAVES" : "ROSTER",
  );
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [leaveFilter, setLeaveFilter] = useState("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [shiftDrafts, setShiftDrafts] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);

  const [editingStaffId, setEditingStaffId] = useState(null);
  const [editRoom, setEditRoom] = useState("");
  const [editFee, setEditFee] = useState("");
  const [editPassword, setEditPassword] = useState("");

  const [markOnLeaveMap, setMarkOnLeaveMap] = useState({});
  const [holdSlotsMap, setHoldSlotsMap] = useState({});
  const [decisionNoteMap, setDecisionNoteMap] = useState({});

  const [name, setName] = useState("");
  const [role, setRole] = useState("nurse");
  const [departmentId, setDepartmentId] = useState(
    clinicalDepartments[0]?.id || "general-medicine",
  );
  const [department, setDepartment] = useState("Emergency & OPD Triage Desk");
  const [shift, setShift] = useState(SHIFT_PRESETS[0]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("Staff@123");
  const [room, setRoom] = useState("Room 109");
  const [qualifications, setQualifications] = useState("MBBS, MD");
  const [fee, setFee] = useState(
    String(clinicalDepartments[0]?.fee || 600),
  );

  const [banner, setBanner] = useState(null);

  useEffect(() => {
    if (searchParams.get("tab") === "leaves") {
      setSectionView("LEAVES");
    }
  }, [searchParams]);

  function handleSwitchSection(nextSection) {
    setSectionView(nextSection);
    if (nextSection === "LEAVES") {
      setSearchParams({ tab: "leaves" });
    } else if (searchParams.get("tab")) {
      setSearchParams({});
    }
  }

  const pendingLeaves = leaveRequests.filter((r) => r.status === "PENDING");
  const visibleLeaves = leaveRequests.filter(
    (r) => leaveFilter === "ALL" || r.status === leaveFilter,
  );

  const query = searchQuery.trim().toLowerCase();
  const visibleStaff = staffRoster
    .filter((item) => roleFilter === "ALL" || item.role === roleFilter)
    .filter(
      (item) =>
        !query ||
        item.staffId.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.department.toLowerCase().includes(query),
    );

  function handleRoleSelectChange(nextRole) {
    setRole(nextRole);
    if (nextRole === "doctor") {
      const dept = clinicalDepartments.find((d) => d.id === departmentId);
      setDepartment(dept?.name || "General & Internal Medicine");
      setFee(String(dept?.fee || 600));
    } else if (nextRole === "nurse") {
      setDepartment("Emergency & OPD Triage Desk");
    } else if (nextRole === "receptionist") {
      setDepartment("Main Atrium Front Desk");
    } else if (nextRole === "lab") {
      setDepartment("Central Diagnostics & Biochemistry Wing");
    } else if (nextRole === "pharmacist") {
      setDepartment("In-House Pharmacy & POS Dispensing");
    } else {
      setDepartment("Hospital Operations & Administration");
    }
  }

  function handleDepartmentIdChange(nextDeptId) {
    setDepartmentId(nextDeptId);
    const dept = clinicalDepartments.find((d) => d.id === nextDeptId);
    if (dept) {
      setDepartment(dept.name);
      setFee(String(dept.fee));
    }
  }

  function handleOpenEditStaff(member) {
    if (editingStaffId === member.staffId) {
      setEditingStaffId(null);
      return;
    }
    const specMatch =
      member.role === "doctor"
        ? specialists.find((sp) => sp.id === member.doctorId)
        : null;
    setEditingStaffId(member.staffId);
    setEditRoom(member.room || specMatch?.room || "");
    setEditFee(
      member.role === "doctor"
        ? String(member.fee || specMatch?.fee || 600)
        : "",
    );
    setEditPassword("");
  }

  function handleApplyStaffEdits(e, member) {
    e.preventDefault();
    const res = updateStaffRosterMember({
      staffId: member.staffId,
      room: member.role === "doctor" ? editRoom : undefined,
      fee: member.role === "doctor" && editFee ? Number(editFee) : undefined,
      password: editPassword.trim() ? editPassword.trim() : undefined,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setEditingStaffId(null);
    setEditPassword("");
    setBanner({
      type: "success",
      text: `Updated account governance for ${res.name} (${res.staffId})${
        res.passwordReset ? " — password reset applied" : ""
      }.`,
    });
  }

  function handleSaveShift(member) {
    const nextShift = shiftDrafts[member.staffId] || member.shift;
    const res = updateStaffRosterMember({
      staffId: member.staffId,
      shift: nextShift,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `Updated shift for ${res.name} (${res.staffId}) to "${res.shift}".`,
    });
  }

  function handleToggleDuty(member) {
    const nextActive = member.active === false;
    const res = updateStaffRosterMember({
      staffId: member.staffId,
      active: nextActive,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `${res.name} (${res.staffId}) marked ${res.active ? "On Duty" : "On Leave"}.`,
    });
  }

  function handleAddStaff(e) {
    e.preventDefault();
    const res = addStaffMember({
      name,
      role,
      department,
      shift,
      email,
      password,
      room,
      departmentId: role === "doctor" ? departmentId : undefined,
      qualifications: role === "doctor" ? qualifications : undefined,
      fee: role === "doctor" ? Number(fee) : undefined,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setName("");
    setEmail("");
    setPassword("Staff@123");
    setShowAddForm(false);
    setBanner({
      type: "success",
      text: `Provisioned ${res.staffMember.name} (${res.staffMember.staffId}, ${res.staffMember.role}) with live login access${
        res.staffMember.role === "doctor"
          ? " and live OPD booking visibility"
          : ""
      }.`,
    });
  }

  function handleReviewLeave(req, decision) {
    const markNow = Boolean(markOnLeaveMap[req.id]);
    const holdSlots = Boolean(holdSlotsMap[req.id]);
    const res = reviewLeaveRequest({
      requestId: req.id,
      decision,
      reviewerNote: decisionNoteMap[req.id] || "",
      markOnLeaveNow: markNow,
      holdDoctorSlotsNow: holdSlots,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `${decision === "APPROVED" ? "Approved" : "Rejected"} leave request for ${res.staffName} (${res.staffId})${
        res.markedOnLeave ? " and marked staff On Leave immediately." : "."
      }`,
    });
  }

  const activeTotal = staffRoster.filter((s) => s.active !== false).length;

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Total Roster Accounts</span>
          <strong className="st-kpi-value">{staffRoster.length}</strong>
          <span className="st-kpi-sub">Across 6 clinical &amp; admin roles</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Currently On Duty</span>
          <strong className="st-kpi-value" style={{ color: "var(--status-ready)" }}>
            {activeTotal}
          </strong>
          <span className="st-kpi-sub">Active login access enabled</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Marked On Leave</span>
          <strong className="st-kpi-value">
            {staffRoster.length - activeTotal}
          </strong>
          <span className="st-kpi-sub">Login paused until reactivated</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Pending Leave Requests</span>
          <strong
            className="st-kpi-value"
            style={{
              color:
                pendingLeaves.length > 0 ? "var(--status-urgent)" : undefined,
            }}
          >
            {pendingLeaves.length}
          </strong>
          <span className="st-kpi-sub">Submitted by hospital staff</span>
        </div>
      </div>

      {banner && (
        <div
          className={
            banner.type === "error"
              ? "st-locked-banner"
              : "st-banner-success"
          }
          role="status"
        >
          <i
            className={
              banner.type === "error"
                ? "fa-solid fa-triangle-exclamation"
                : "fa-solid fa-circle-check"
            }
          />
          <span>{banner.text}</span>
        </div>
      )}

      <div className="st-subtabs" role="tablist" aria-label="Staff and Leave Views">
        <button
          type="button"
          role="tab"
          aria-selected={sectionView === "ROSTER"}
          className={`st-subtab-btn ${sectionView === "ROSTER" ? "is-active" : ""}`}
          onClick={() => handleSwitchSection("ROSTER")}
        >
          Staff Roster ({staffRoster.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sectionView === "LEAVES"}
          className={`st-subtab-btn ${sectionView === "LEAVES" ? "is-active" : ""}`}
          onClick={() => handleSwitchSection("LEAVES")}
        >
          Leave Requests ({pendingLeaves.length} Pending)
        </button>
      </div>

      {sectionView === "LEAVES" ? (
        <section
          className="st-card"
          style={{ display: "grid", gap: "14px" }}
          data-testid="admin-leave-queue"
        >
          <div
            className="st-toolbar"
            style={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <div className="st-tab-bar" role="tablist" aria-label="Filter Leave Requests">
              <button
                type="button"
                role="tab"
                aria-selected={leaveFilter === "PENDING"}
                className={`st-tab-btn ${leaveFilter === "PENDING" ? "is-active" : ""}`}
                onClick={() => setLeaveFilter("PENDING")}
              >
                Pending ({pendingLeaves.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leaveFilter === "ALL"}
                className={`st-tab-btn ${leaveFilter === "ALL" ? "is-active" : ""}`}
                onClick={() => setLeaveFilter("ALL")}
              >
                All Requests ({leaveRequests.length})
              </button>
            </div>
          </div>

          {visibleLeaves.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", margin: 0 }}>
              No leave requests match the selected filter.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {visibleLeaves.map((req) => (
                <article key={req.id} className="st-routing-card">
                  <div className="st-card-head">
                    <div>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          flexWrap: "wrap",
                          alignItems: "center",
                        }}
                      >
                        <span className="st-kicker">
                          {req.staffId} • {req.role.toUpperCase()}
                        </span>
                        <span
                          className={`st-badge ${
                            req.status === "APPROVED"
                              ? "FOLLOW_UP"
                              : req.status === "REJECTED"
                                ? "EMERGENCY"
                                : "URGENT"
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="st-badge STANDARD">{req.leaveType}</span>
                      </div>
                      <h3 style={{ margin: "6px 0 2px", fontSize: "1rem" }}>
                        {req.staffName} — {req.department}
                      </h3>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.82rem",
                          color: "var(--ink-muted)",
                        }}
                      >
                        Dates: <strong>{req.startDate}</strong> to{" "}
                        <strong>{req.endDate}</strong> • Requested{" "}
                        {req.requestedAt}
                      </p>
                    </div>
                  </div>

                  <p style={{ margin: "8px 0", fontSize: "0.86rem" }}>
                    {req.reason}
                  </p>

                  {req.status === "PENDING" ? (
                    <div
                      style={{
                        display: "grid",
                        gap: "10px",
                        paddingTop: "8px",
                        borderTop: "1px dashed var(--border-subtle)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          gap: "14px",
                          flexWrap: "wrap",
                          fontSize: "0.83rem",
                        }}
                      >
                        <label
                          style={{
                            display: "flex",
                            gap: "6px",
                            alignItems: "center",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Mark ${req.staffId} on leave immediately`}
                            checked={Boolean(markOnLeaveMap[req.id])}
                            onChange={(e) =>
                              setMarkOnLeaveMap((prev) => ({
                                ...prev,
                                [req.id]: e.target.checked,
                              }))
                            }
                          />
                          <span>
                            Mark {req.staffId} On Leave immediately (pause login)
                          </span>
                        </label>

                        {req.role === "doctor" && (
                          <label
                            style={{
                              display: "flex",
                              gap: "6px",
                              alignItems: "center",
                              cursor: "pointer",
                            }}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Hold slots for ${req.staffId}`}
                              checked={Boolean(holdSlotsMap[req.id])}
                              onChange={(e) =>
                                setHoldSlotsMap((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.checked,
                                }))
                              }
                            />
                            <span>Also hold doctor&apos;s open OPD slots</span>
                          </label>
                        )}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          flexWrap: "wrap",
                          alignItems: "center",
                        }}
                      >
                        <input
                          type="text"
                          aria-label={`Decision note for ${req.id}`}
                          className="st-input"
                          style={{ flex: 1, minWidth: "220px" }}
                          placeholder="Optional Admin review remark..."
                          value={decisionNoteMap[req.id] || ""}
                          onChange={(e) =>
                            setDecisionNoteMap((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="st-btn st-btn-primary"
                          aria-label={`Approve ${req.id}`}
                          onClick={() => handleReviewLeave(req, "APPROVED")}
                        >
                          Approve Leave
                        </button>
                        <button
                          type="button"
                          className="st-btn st-btn-danger"
                          aria-label={`Reject ${req.id}`}
                          onClick={() => handleReviewLeave(req, "REJECTED")}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p
                      style={{
                        margin: "6px 0 0",
                        fontSize: "0.82rem",
                        color: "var(--ink-muted)",
                      }}
                    >
                      Reviewed by {req.reviewedBy} ({req.reviewedAt}):{" "}
                      {req.reviewerNote}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="st-card" style={{ display: "grid", gap: "14px" }}>
          <div
            className="st-toolbar"
            style={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <div
              className="st-tab-bar"
              role="tablist"
              aria-label="Filter hospital staff by role"
            >
              {ROLE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={roleFilter === tab.id}
                  className={`st-tab-btn ${roleFilter === tab.id ? "is-active" : ""}`}
                  onClick={() => setRoleFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <input
                type="search"
                className="st-input"
                style={{ maxWidth: "270px" }}
                placeholder="Search ID, name, email, wing..."
                aria-label="Search hospital staff roster"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="button"
                className="st-btn st-btn-primary"
                onClick={() => setShowAddForm((prev) => !prev)}
              >
                <i className="fa-solid fa-user-plus" />
                {showAddForm ? "Close Staff Form" : "+ Add Hospital Staff Account"}
              </button>
            </div>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddStaff}
              data-testid="admin-add-staff-form"
              style={{
                display: "grid",
                gap: "12px",
                padding: "16px",
                borderRadius: "12px",
                background: "var(--bg-canvas)",
                border: "1px solid var(--brand-border)",
              }}
            >
              <strong>Provision New Hospital Staff Member</strong>
              <div className="st-vitals-form-grid">
                <div className="st-field">
                  <label htmlFor="adm-staff-name">Full Name</label>
                  <input
                    id="adm-staff-name"
                    type="text"
                    className="st-input"
                    placeholder="e.g. Nurse Rhea Thomas"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="st-field">
                  <label htmlFor="adm-staff-role">Portal Role</label>
                  <select
                    id="adm-staff-role"
                    className="st-input"
                    value={role}
                    onChange={(e) => handleRoleSelectChange(e.target.value)}
                  >
                    <option value="nurse">Triage Nurse</option>
                    <option value="doctor">Doctor</option>
                    <option value="receptionist">Receptionist</option>
                    <option value="lab">Lab Tech</option>
                    <option value="pharmacist">Pharmacist</option>
                    <option value="admin">Hospital Admin</option>
                  </select>
                </div>

                {role === "doctor" ? (
                  <div className="st-field">
                    <label htmlFor="adm-staff-dept-select">
                      Clinical Department
                    </label>
                    <select
                      id="adm-staff-dept-select"
                      className="st-input"
                      value={departmentId}
                      onChange={(e) => handleDepartmentIdChange(e.target.value)}
                    >
                      {clinicalDepartments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="st-field">
                    <label htmlFor="adm-staff-dept">Department / Wing</label>
                    <input
                      id="adm-staff-dept"
                      type="text"
                      className="st-input"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="st-field">
                  <label htmlFor="adm-staff-shift">Assigned Shift</label>
                  <select
                    id="adm-staff-shift"
                    className="st-input"
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                  >
                    {SHIFT_PRESETS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="st-field">
                  <label htmlFor="adm-staff-email">Hospital Email</label>
                  <input
                    id="adm-staff-email"
                    type="email"
                    className="st-input"
                    placeholder="e.g. rhea.thomas@medaxis.hospital"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="st-field">
                  <label htmlFor="adm-staff-pass">Temporary Password</label>
                  <input
                    id="adm-staff-pass"
                    type="text"
                    className="st-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                {role === "doctor" && (
                  <>
                    <div className="st-field">
                      <label htmlFor="adm-staff-room">Consultation Room</label>
                      <input
                        id="adm-staff-room"
                        type="text"
                        className="st-input"
                        value={room}
                        onChange={(e) => setRoom(e.target.value)}
                      />
                    </div>
                    <div className="st-field">
                      <label htmlFor="adm-staff-quals">Qualifications</label>
                      <input
                        id="adm-staff-quals"
                        type="text"
                        className="st-input"
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                      />
                    </div>
                    <div className="st-field">
                      <label htmlFor="adm-staff-fee">Consultation Fee (₹)</label>
                      <input
                        id="adm-staff-fee"
                        type="number"
                        min="100"
                        className="st-input"
                        value={fee}
                        onChange={(e) => setFee(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button type="submit" className="st-btn st-btn-primary">
                  Provision Staff Account
                </button>
                <button
                  type="button"
                  className="st-btn"
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="st-table-wrap">
            <table className="st-table" data-testid="admin-staff-table">
              <thead>
                <tr>
                  <th>Staff ID</th>
                  <th>Name &amp; Credentials</th>
                  <th>Role &amp; Wing</th>
                  <th>Shift Schedule</th>
                  <th>Duty Status &amp; Controls</th>
                </tr>
              </thead>
              <tbody>
                {visibleStaff.map((member) => {
                  const isActive = member.active !== false;
                  const isSelf = member.staffId === staffUser?.staffId;
                  const isEditing = editingStaffId === member.staffId;
                  const approvedLeave = leaveRequests.find(
                    (r) =>
                      r.staffId === member.staffId && r.status === "APPROVED",
                  );
                  const liveSpec =
                    member.role === "doctor"
                      ? specialists.find((sp) => sp.id === member.doctorId)
                      : null;
                  return (
                    <Fragment key={member.staffId}>
                      <tr>
                        <td className="mono-code">
                          <strong>{member.staffId}</strong>
                        </td>
                        <td>
                          <strong>{member.name}</strong>
                          <div
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--ink-muted)",
                            }}
                          >
                            {member.email}
                          </div>
                          {approvedLeave && (
                            <div style={{ marginTop: "4px" }}>
                              <span className="st-badge FOLLOW_UP">
                                Approved Leave: {approvedLeave.startDate} to{" "}
                                {approvedLeave.endDate}
                              </span>
                            </div>
                          )}
                        </td>
                        <td>
                          <span className="st-badge STANDARD">
                            {member.role.toUpperCase()}
                          </span>
                          <div style={{ fontSize: "0.8rem", marginTop: "4px" }}>
                            {member.department}
                            {liveSpec?.room || member.room
                              ? ` • ${liveSpec?.room || member.room}`
                              : ""}
                            {member.role === "doctor" &&
                            (liveSpec?.fee || member.fee)
                              ? ` • ₹${liveSpec?.fee || member.fee}`
                              : ""}
                          </div>
                        </td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "6px",
                              flexWrap: "wrap",
                              alignItems: "center",
                            }}
                          >
                            <select
                              aria-label={`Shift for ${member.staffId}`}
                              className="st-input"
                              style={{ maxWidth: "235px", padding: "6px 8px" }}
                              value={shiftDrafts[member.staffId] || member.shift}
                              onChange={(e) =>
                                setShiftDrafts((prev) => ({
                                  ...prev,
                                  [member.staffId]: e.target.value,
                                }))
                              }
                            >
                              {!SHIFT_PRESETS.includes(member.shift) && (
                                <option value={member.shift}>
                                  {member.shift}
                                </option>
                              )}
                              {SHIFT_PRESETS.map((preset) => (
                                <option key={preset} value={preset}>
                                  {preset}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="st-btn"
                              aria-label={`Save shift for ${member.staffId}`}
                              onClick={() => handleSaveShift(member)}
                            >
                              Save
                            </button>
                          </div>
                        </td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "8px",
                              alignItems: "center",
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              className={`st-status-pill ${
                                isActive
                                  ? "READY_FOR_DOCTOR"
                                  : "AWAITING_PAYMENT"
                              }`}
                            >
                              {isActive ? "On Duty" : "On Leave"}
                            </span>
                            <button
                              type="button"
                              className="st-btn"
                              aria-label={`Edit or reset ${member.staffId}`}
                              onClick={() => handleOpenEditStaff(member)}
                            >
                              {isEditing ? "Close Edit" : "Edit / Reset"}
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                className={`st-btn ${
                                  isActive ? "st-btn-danger" : "st-btn-primary"
                                }`}
                                aria-label={`${
                                  isActive ? "Set On Leave" : "Activate"
                                } ${member.staffId}`}
                                onClick={() => handleToggleDuty(member)}
                              >
                                {isActive ? "Set On Leave" : "Activate"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isEditing && (
                        <tr data-testid={`edit-row-${member.staffId}`}>
                          <td colSpan={5} style={{ background: "var(--bg-canvas)" }}>
                            <form
                              onSubmit={(e) => handleApplyStaffEdits(e, member)}
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "10px",
                                alignItems: "flex-end",
                              }}
                            >
                              {member.role === "doctor" && (
                                <>
                                  <div className="st-field" style={{ minWidth: "145px" }}>
                                    <label htmlFor={`edit-room-${member.staffId}`}>
                                      Suite / Room
                                    </label>
                                    <input
                                      id={`edit-room-${member.staffId}`}
                                      type="text"
                                      className="st-input"
                                      value={editRoom}
                                      onChange={(e) => setEditRoom(e.target.value)}
                                    />
                                  </div>
                                  <div className="st-field" style={{ minWidth: "130px" }}>
                                    <label htmlFor={`edit-fee-${member.staffId}`}>
                                      Consult Fee (₹)
                                    </label>
                                    <input
                                      id={`edit-fee-${member.staffId}`}
                                      type="number"
                                      min="100"
                                      className="st-input"
                                      value={editFee}
                                      onChange={(e) => setEditFee(e.target.value)}
                                    />
                                  </div>
                                </>
                              )}
                              <div
                                className="st-field"
                                style={{ flex: 1, minWidth: "220px" }}
                              >
                                <label htmlFor={`edit-pass-${member.staffId}`}>
                                  Reset Password (Optional)
                                </label>
                                <input
                                  id={`edit-pass-${member.staffId}`}
                                  type="text"
                                  className="st-input"
                                  placeholder="Enter new password (min 6 chars)..."
                                  value={editPassword}
                                  onChange={(e) => setEditPassword(e.target.value)}
                                />
                              </div>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <button
                                  type="submit"
                                  className="st-btn st-btn-primary"
                                  aria-label={`Apply updates for ${member.staffId}`}
                                >
                                  Apply Updates
                                </button>
                                <button
                                  type="button"
                                  className="st-btn"
                                  onClick={() => setEditingStaffId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default AdminStaffDirectoryPage;
