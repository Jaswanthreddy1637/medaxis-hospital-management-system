import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";
import StaffLeaveModal from "./StaffLeaveModal.jsx";
import "../staff.css";

function StaffSidebarLayout({
  portalTitle,
  portalSubtitle,
  roleLabel,
  accentIcon,
  navLabel,
  navItems,
  pageHeading,
  pageDescription,
}) {
  const { staffUser, leaveRequests, signOut } = useHospitalSession();
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const navigate = useNavigate();

  const myPendingLeaves = leaveRequests.filter(
    (req) => req.staffId === staffUser?.staffId && req.status === "PENDING",
  ).length;

  function handleSignOut() {
    signOut();
    navigate("/");
  }

  return (
    <div className="staff-shell">
      <aside className="staff-sidebar" aria-label={navLabel}>
        <div>
          <Link to="/" className="staff-brand">
            <span className="staff-logo" aria-hidden="true">
              <i className={accentIcon || "fa-solid fa-staff-snake"}></i>
            </span>
            <div>
              <strong>MedAxis Hospital</strong>
              <span>{portalTitle}</span>
            </div>
          </Link>

          <div className="staff-user-card">
            <div className="staff-user-top">
              <span className="staff-role-tag">{roleLabel}</span>
              <span className="staff-id-chip">{staffUser?.staffId}</span>
            </div>
            <strong>{staffUser?.name}</strong>
            <small>{staffUser?.department || portalSubtitle}</small>
          </div>

          <nav className="staff-nav" aria-label={`${portalTitle} menu`}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `staff-nav-link ${isActive ? "is-active" : ""}`
                }
              >
                <i className={item.icon} aria-hidden="true"></i>
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge !== null && (
                  <span
                    className="staff-nav-badge"
                    data-testid="sidebar-nav-badge"
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="staff-sidebar-foot">
          <Link to="/" className="staff-sidebar-btn">
            <i className="fa-regular fa-hospital" aria-hidden="true"></i>
            Hospital Home
          </Link>
          <button
            type="button"
            className="staff-sidebar-btn"
            onClick={handleSignOut}
          >
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
            Sign Out
          </button>
        </div>
      </aside>

      <div className="staff-main">
        <header className="staff-topbar">
          <div>
            <h1>{pageHeading || portalTitle}</h1>
            <p className="staff-topbar-sub">{pageDescription || portalSubtitle}</p>
          </div>

          <div className="staff-topbar-meta">
            <span className="staff-shift-badge">
              <i className="fa-regular fa-clock" aria-hidden="true"></i>
              {staffUser?.shift || "Active OPD Shift"}
            </span>
            {staffUser?.role !== "admin" && (
              <button
                type="button"
                className="st-btn"
                data-testid="staff-request-leave-btn"
                onClick={() => setShowLeaveModal(true)}
              >
                <i className="fa-regular fa-calendar-minus" aria-hidden="true"></i>
                Request Leave
                {myPendingLeaves > 0 ? ` (${myPendingLeaves})` : ""}
              </button>
            )}
          </div>
        </header>

        <main className="staff-workspace">
          <Outlet />
        </main>
      </div>

      <StaffLeaveModal
        isOpen={showLeaveModal}
        onClose={() => setShowLeaveModal(false)}
      />
    </div>
  );
}

export default StaffSidebarLayout;
