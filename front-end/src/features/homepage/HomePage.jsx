import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ABOUT_HOSPITAL,
  HOSPITAL_GALLERY,
  HOSPITAL_NEWS,
  HOSPITAL_SERVICES,
  HOSPITAL_STATS,
} from "./hospitalData.js";
import { useHospitalSession } from "../shared/hospitalSessionContext.jsx";
import HeroOperationsCard from "./components/HeroOperationsCard.jsx";
import PortalModal from "./components/PortalModal.jsx";
import {
  handleSpotlightLeave,
  handleSpotlightMove,
  useScrollEffects,
} from "./useMotionEffects.js";
import "./homepage.css";

const ACTIVE_PORTAL_META = {
  patient: { route: "/patient", label: "Open Patient Portal" },
  nurse: { route: "/nurse", label: "Open Triage Desk" },
  doctor: { route: "/doctor", label: "Open Doctor Workspace" },
  receptionist: { route: "/receptionist", label: "Open Front Desk" },
  lab: { route: "/lab", label: "Open Lab Portal" },
  pharmacist: { route: "/pharmacist", label: "Open Pharmacy Desk" },
  admin: { route: "/admin", label: "Open Admin Console" },
};

function HomePage() {
  const navigate = useNavigate();
  const {
    isAuthenticated,
    role,
    departments,
    specialists,
    selectPendingLandingSlot,
    signOut,
  } = useHospitalSession();
  const isPatientSignedIn = isAuthenticated && role === "patient";
  const activeMeta = isAuthenticated ? ACTIVE_PORTAL_META[role] : null;
  const activePortalRoute = activeMeta?.route || null;
  const activePortalCtaLabel = activeMeta?.label || "Open Patient Portal";

  const pageRef = useRef(null);
  const { scrollProgress, showBackToTop, motionReady } =
    useScrollEffects(pageRef);
  const [queueDeptFilter, setQueueDeptFilter] = useState("all");
  const [modalMode, setModalMode] = useState(null);
  const [modalPortalRole, setModalPortalRole] = useState("patient");
  const [modalAuthTab, setModalAuthTab] = useState("signin");
  const [pendingBooking, setPendingBooking] = useState(null);

  function requireSignInForBooking(doctorId, slot) {
    if (isPatientSignedIn) {
      selectPendingLandingSlot(doctorId ? { doctorId, slot } : null);
      navigate("/patient/appointments");
      return;
    }
    setModalPortalRole("patient");
    setModalAuthTab("signin");
    setPendingBooking(doctorId ? { doctorId, slot } : null);
    setModalMode("signin");
  }

  function handleOpenPortal(portalId, authTab = "signin") {
    setPendingBooking(null);
    if (portalId === "lobby") {
      setModalMode("lobby");
      return;
    }
    setModalPortalRole(portalId || "patient");
    setModalAuthTab(authTab);
    setModalMode("signin");
  }

  function handleCloseModal() {
    setModalMode(null);
    setPendingBooking(null);
  }

  return (
    <div
      ref={pageRef}
      className={`medaxis-page ${motionReady ? "motion-ready" : ""}`}
    >
      {/* ── Scroll Reading Progress Bar ── */}
      <div className="scroll-progress-track" aria-hidden="true">
        <div
          className="scroll-progress-fill"
          style={{ transform: `scaleX(${scrollProgress})` }}
        ></div>
      </div>

      {/* ── Top Emergency Strip ── */}
      <div className="emergency-strip">
        <div className="mx-container emergency-strip-inner">
          <div className="emergency-status">
            <span className="pulse-dot" aria-hidden="true"></span>
            <span>
              24/7 Emergency &amp; Trauma Care • OPD Mon–Sat 08:30 AM – 08:00 PM
            </span>
          </div>
          <div className="strip-actions">
            <span>24/7 Helpline: +91 1800-102-8482</span>
            <button
              type="button"
              className="strip-link-btn"
              onClick={() => handleOpenPortal("lobby")}
            >
              <i className="fa-solid fa-tv"></i>
              Live Waiting-Room Tokens
            </button>
          </div>
        </div>
      </div>

      {/* ── Frosted Header ── */}
      <header className="mx-header">
        <div className="mx-container mx-header-inner">
          <a href="#top" className="mx-brand">
            <span className="mx-logo-mark" aria-hidden="true">
              <i className="fa-solid fa-staff-snake"></i>
            </span>
            <span className="mx-brand-text">
              <strong>MedAxis Hospital</strong>
              <span>Multispecialty Care &amp; Diagnostics</span>
            </span>
          </a>

          <nav className="mx-nav" aria-label="Primary navigation">
            <a href="#about-hospital">About</a>
            <a href="#services">Services</a>
            <a href="#departments">Departments</a>
            <a href="#doctors">Our Doctors</a>
            <a href="#hospital-news">News &amp; Camps</a>
          </nav>

          <div className="mx-header-actions">
            {activePortalRoute ? (
              <>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => handleOpenPortal("patient", "signin")}
                >
                  <i className="fa-solid fa-repeat"></i>
                  Switch Portal
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => signOut()}
                >
                  <i className="fa-solid fa-right-from-bracket"></i>
                  Sign Out
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => navigate(activePortalRoute)}
                >
                  <i className="fa-solid fa-house-medical"></i>
                  {activePortalCtaLabel}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => handleOpenPortal("patient", "register")}
                >
                  <i className="fa-solid fa-user-plus"></i>
                  Register
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleOpenPortal("patient", "signin")}
                >
                  <i className="fa-regular fa-user"></i>
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* ── Hero Section ── */}
        <section className="mx-hero">
          <div className="mx-container mx-hero-grid">
            <div className="mx-hero-copy">
              <span className="hero-eyebrow">
                <i className="fa-solid fa-award"></i>
                {ABOUT_HOSPITAL.established}
              </span>
              <h1>
                Compassionate Care, <span>Trusted Specialists</span>, On-Time
                Visits
              </h1>
              <p>
                MedAxis General Hospital serves families with 45+ specialist
                doctors, 180 inpatient &amp; trauma beds, same-day diagnostics,
                and an in-house pharmacy. Explore departments, check live OPD
                queues, or sign in when ready.
              </p>

              <div className="mx-hero-cta-row">
                <a href="#doctors" className="btn-primary btn-lg">
                  <i className="fa-solid fa-user-doctor"></i>
                  Meet Our Doctors
                </a>
                <a href="#departments" className="btn-outline btn-lg">
                  <i className="fa-regular fa-hospital"></i>
                  Explore Departments
                </a>
              </div>

              <div className="hero-stat-strip">
                <div className="hero-stat-box">
                  <strong>24/7 Emergency</strong>
                  <span>Trauma &amp; cardiac triage open</span>
                </div>
                <div className="hero-stat-box">
                  <strong>Same-Day Labs</strong>
                  <span>Printed &amp; digital reports</span>
                </div>
                <div className="hero-stat-box">
                  <strong>In-House Pharmacy</strong>
                  <span>Prescription pickup &amp; refills</span>
                </div>
              </div>
            </div>

            <HeroOperationsCard
              deptFilter={queueDeptFilter}
              onChangeDeptFilter={setQueueDeptFilter}
              onSelectSlot={(doctorId, time) =>
                requireSignInForBooking(doctorId, time)
              }
            />
          </div>
        </section>

        {/* ── About MedAxis & Hospital Numbers ── */}
        <section className="mx-section mx-band-ice" id="about-hospital">
          <div className="mx-container">
            <div className="about-hospital-grid">
              <div>
                <span className="section-kicker">About MedAxis Hospital</span>
                <h2 className="about-headline">{ABOUT_HOSPITAL.headline}</h2>
                <p className="about-summary">{ABOUT_HOSPITAL.summary}</p>
                <ul className="about-checklist">
                  {ABOUT_HOSPITAL.highlights.map((item) => (
                    <li key={item}>
                      <i className="fa-solid fa-circle-check"></i>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="hospital-stats-grid">
                {HOSPITAL_STATS.map((stat) => (
                  <article
                    className="stat-kpi-card spotlight-surface mx-reveal"
                    key={stat.label}
                    onMouseMove={handleSpotlightMove}
                    onMouseLeave={handleSpotlightLeave}
                  >
                    <div className="stat-kpi-icon">
                      <i className={stat.icon}></i>
                    </div>
                    <strong className="stat-kpi-value">{stat.value}</strong>
                    <span className="stat-kpi-label">{stat.label}</span>
                  </article>
                ))}
              </div>
            </div>

            <div className="hospital-photo-strip">
              {HOSPITAL_GALLERY.map((photo) => (
                <figure className="hospital-photo-card mx-reveal" key={photo.id}>
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="hospital-photo-img"
                  />
                  <figcaption className="hospital-photo-caption">
                    <strong>{photo.caption}</strong>
                    <span>{photo.detail}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ── Concise Clinical Services ── */}
        <section className="mx-section mx-band-white" id="services">
          <div className="mx-container">
            <div className="section-header-split">
              <div>
                <span className="section-kicker">Clinical Services</span>
                <h2>Core hospital services on campus</h2>
              </div>
              <p>
                Coordinated outpatient clinics, emergency care, diagnostics, and
                pharmacy support under one roof.
              </p>
            </div>

            <div className="services-clean-grid">
              {HOSPITAL_SERVICES.map((service) => (
                <article
                  className="service-clean-card spotlight-surface mx-reveal"
                  key={service.id}
                  onMouseMove={handleSpotlightMove}
                  onMouseLeave={handleSpotlightLeave}
                >
                  <div className="service-clean-top">
                    <div className="bento-icon">
                      <i className={service.icon}></i>
                    </div>
                    <span className="service-tag">{service.badge}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Clinical Departments Available ── */}
        <section className="mx-section mx-band-slate" id="departments">
          <div className="mx-container">
            <div className="section-header-split">
              <div>
                <span className="section-kicker">Clinical Departments</span>
                <h2>Departments available across our hospital wings</h2>
              </div>
              <p>
                Dedicated specialist outpatient clinics, inpatient care units,
                and on-campus diagnostics serving families under one roof.
              </p>
            </div>

            <div className="departments-grid">
              {departments.map((dept) => (
                <article
                  className="department-card spotlight-surface mx-reveal"
                  key={dept.id}
                  onMouseMove={handleSpotlightMove}
                  onMouseLeave={handleSpotlightLeave}
                >
                  <div className="dept-card-top">
                    <div className="bento-icon">
                      <i className={dept.icon}></i>
                    </div>
                    <span className="service-tag">{dept.wing}</span>
                  </div>
                  <div>
                    <h3>{dept.name}</h3>
                    <p className="dept-card-desc">{dept.description}</p>
                  </div>
                  <div className="dept-card-tags">
                    {dept.commonServices.map((item) => (
                      <span className="dept-scope-chip" key={item}>
                        {item}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Meet Our Specialists (Doctors with Portraits, Experience & Bios) ── */}
        <section className="mx-section mx-band-white" id="doctors">
          <div className="mx-container">
            <div className="section-header-split">
              <div>
                <span className="section-kicker">Our Medical Team</span>
                <h2>Meet our senior specialists &amp; clinical leads</h2>
              </div>
              <p>
                Board-certified consultants bringing 9 to 15+ years of hospital
                experience across every clinical department.
              </p>
            </div>

            <div className="doctors-profile-grid">
              {specialists.map((doc) => (
                <article
                  className="doctor-profile-card spotlight-surface mx-reveal"
                  key={doc.id}
                  onMouseMove={handleSpotlightMove}
                  onMouseLeave={handleSpotlightLeave}
                >
                  <div className="doctor-profile-head">
                    <img
                      src={doc.imageUrl}
                      alt={doc.name}
                      className="doctor-portrait-img"
                    />
                    <div>
                      <span className="service-tag">{doc.departmentName}</span>
                      <h3>{doc.name}</h3>
                      <p className="doctor-qual">{doc.qualifications}</p>
                    </div>
                  </div>

                  <p className="doctor-bio">{doc.bio}</p>

                  <div className="doctor-exp-strip">
                    <span>
                      <i className="fa-solid fa-briefcase-medical"></i>{" "}
                      {doc.experience}
                    </span>
                    <span>
                      <i className="fa-solid fa-heart-pulse"></i>{" "}
                      {doc.casesServed}
                    </span>
                    <span>
                      <i className="fa-solid fa-language"></i> {doc.languages}
                    </span>
                  </div>

                  <div className="doctor-profile-foot">
                    <span>
                      <i className="fa-solid fa-door-open"></i> {doc.room}
                    </span>
                    <span className="service-tag">
                      {doc.slots.filter((s) => s.available).length} Open Slots
                      Today
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Hospital News, Camps & Announcements ── */}
        <section className="mx-section mx-band-ice" id="hospital-news">
          <div className="mx-container">
            <div className="section-header-split">
              <div>
                <span className="section-kicker">Latest Updates</span>
                <h2>Hospital news, health camps &amp; announcements</h2>
              </div>
              <p>
                Stay informed about new clinical wings, upcoming free screening
                camps, and service updates.
              </p>
            </div>

            <div className="news-grid">
              {HOSPITAL_NEWS.map((item) => (
                <article
                  className="news-card spotlight-surface mx-reveal"
                  key={item.id}
                  onMouseMove={handleSpotlightMove}
                  onMouseLeave={handleSpotlightLeave}
                >
                  <div className="news-card-media">
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      className="news-card-img"
                    />
                  </div>
                  <div className="news-card-body">
                    <div className="news-card-meta">
                      <span className="service-tag">{item.tag}</span>
                      <span className="mono-code news-date">{item.date}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Compact Portal & Emergency Callout Band ── */}
        <section className="compact-cta-band">
          <div className="mx-container compact-cta-inner">
            <div>
              <span className="section-kicker" style={{ color: "#7dd3fc" }}>
                Patient &amp; Hospital Staff Access
              </span>
              <h2>Ready to book your visit or access your medical portal?</h2>
              <p>
                Sign in as a Patient or hospital care staff member, or check the
                live waiting-room token display.
              </p>
            </div>

            <div className="compact-cta-actions">
              <button
                type="button"
                className="btn-primary btn-lg"
                onClick={() =>
                  activePortalRoute
                    ? navigate(activePortalRoute)
                    : handleOpenPortal("patient", "signin")
                }
              >
                <i className="fa-solid fa-right-to-bracket"></i>
                {activePortalRoute ? activePortalCtaLabel : "Sign In to Portal"}
              </button>
              <button
                type="button"
                className="btn-outline btn-lg"
                onClick={() => handleOpenPortal("lobby")}
              >
                <i className="fa-solid fa-tv"></i>
                Live Lobby Tokens
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="mx-footer">
        <div className="mx-container">
          <div className="mx-footer-grid">
            <div>
              <div className="mx-brand" style={{ marginBottom: 12 }}>
                <span className="mx-logo-mark" aria-hidden="true">
                  <i className="fa-solid fa-staff-snake"></i>
                </span>
                <span className="mx-brand-text">
                  <strong>MedAxis Hospital</strong>
                  <span>Multispecialty Care &amp; Diagnostics</span>
                </span>
              </div>
              <p style={{ maxWidth: 360 }}>
                Serving patients and families since 2008 with coordinated
                outpatient consultations, 24/7 emergency care, diagnostics, and
                in-house pharmacy support.
              </p>
            </div>

            <div>
              <h4>Quick Navigation</h4>
              <div className="mx-footer-links">
                <a href="#about-hospital">About &amp; Hospital Stats</a>
                <a href="#services">Clinical Services</a>
                <a href="#departments">Departments Available</a>
                <a href="#doctors">Our Doctors</a>
                <a href="#hospital-news">News &amp; Health Camps</a>
              </div>
            </div>

            <div>
              <h4>Contact &amp; Hours</h4>
              <div className="mx-footer-links">
                <a href="tel:+9118001028482">
                  24/7 Emergency Helpline: +91 1800-102-8482
                </a>
                <a href="mailto:care@medaxishospital.org">
                  care@medaxishospital.org
                </a>
                <span>OPD Hours: Mon–Sat, 08:30 AM – 08:00 PM</span>
                <span>24/7 Emergency &amp; Trauma Wing Open Daily</span>
              </div>
            </div>
          </div>

          <div className="mx-footer-bottom">
            <span>© 2026 MedAxis General Hospital. All rights reserved.</span>
            <span>Established 2008 • 180 Beds • 45+ Specialists</span>
          </div>
        </div>
      </footer>

      <button
        type="button"
        className={`back-to-top-btn ${showBackToTop ? "is-visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll back to top"
      >
        <i className="fa-solid fa-arrow-up"></i>
        Top
      </button>

      <PortalModal
        modalMode={modalMode}
        initialPortalRole={modalPortalRole}
        initialAuthTab={modalAuthTab}
        pendingBooking={pendingBooking}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default HomePage;
