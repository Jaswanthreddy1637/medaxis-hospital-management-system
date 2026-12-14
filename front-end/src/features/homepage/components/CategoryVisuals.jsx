const ROLE_VISUAL_CONFIG = {
  patient: {
    themeClass: "role-theme-patient",
    statLeftIcon: "fa-solid fa-calendar-check",
    statLeft: "Slot Booking & Queue",
    statRightIcon: "fa-solid fa-file-medical",
    statRight: "Reports & Rx Copies",
    ctaLabel: "Sign In as Patient",
  },
  doctor: {
    themeClass: "role-theme-doctor",
    statLeftIcon: "fa-solid fa-stethoscope",
    statLeft: "Room Schedule Ready",
    statRightIcon: "fa-solid fa-notes-medical",
    statRight: "Vitals & Lab Orders",
    ctaLabel: "Open Doctor Workspace",
  },
  nurse: {
    themeClass: "role-theme-nurse",
    statLeftIcon: "fa-solid fa-heart-pulse",
    statLeft: "Live Vitals Monitor",
    statRightIcon: "fa-solid fa-bolt",
    statRight: "Urgency Triage Sort",
    ctaLabel: "Open Triage Desk",
  },
  receptionist: {
    themeClass: "role-theme-receptionist",
    statLeftIcon: "fa-solid fa-id-card",
    statLeft: "Walk-In MRN & Tokens",
    statRightIcon: "fa-solid fa-receipt",
    statRight: "Consult & Lab Billing",
    ctaLabel: "Open Front Desk",
  },
  lab: {
    themeClass: "role-theme-lab",
    statLeftIcon: "fa-solid fa-vial-circle-check",
    statLeft: "Sample Queue Active",
    statRightIcon: "fa-solid fa-print",
    statRight: "Printable Paper Reports",
    ctaLabel: "Open Lab Portal",
  },
  pharmacist: {
    themeClass: "role-theme-pharmacist",
    statLeftIcon: "fa-solid fa-pills",
    statLeft: "Rx POS & Stock Check",
    statRightIcon: "fa-solid fa-rotate",
    statRight: "Direct Chronic Refills",
    ctaLabel: "Open Pharmacy Desk",
  },
  admin: {
    themeClass: "role-theme-admin",
    statLeftIcon: "fa-solid fa-hospital",
    statLeft: "6 Clinical Wings",
    statRightIcon: "fa-solid fa-calendar-week",
    statRight: "Shifts & Operations",
    ctaLabel: "Open Admin Console",
  },
};

export function getRoleVisualMeta(roleId) {
  return ROLE_VISUAL_CONFIG[roleId] || ROLE_VISUAL_CONFIG.patient;
}

function PortalSvgArt({ roleId }) {
  switch (roleId) {
    case "doctor":
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          <circle cx="195" cy="48" r="36" fill="rgba(56, 189, 248, 0.14)" />
          {/* Stethoscope Curve */}
          <path
            d="M66 42v36a26 26 0 0 0 52 0V42"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M92 104v18a24 24 0 0 0 48 0V92"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle
            cx="140"
            cy="84"
            r="12"
            fill="#e0f2fe"
            stroke="#0284c7"
            strokeWidth="4"
            className="svg-pulse-node"
          />
          {/* Clinical Rx / Chart Card */}
          <g className="svg-float-card">
            <rect
              x="148"
              y="36"
              width="90"
              height="108"
              rx="14"
              fill="#f8fafc"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <text x="164" y="64" fill="#1e3a8a" fontSize="16" fontWeight="800">
              Rx
            </text>
            <rect x="164" y="76" width="58" height="7" rx="3.5" fill="#93c5fd" />
            <rect x="164" y="92" width="46" height="7" rx="3.5" fill="#cbd5e1" />
            <rect x="164" y="108" width="54" height="7" rx="3.5" fill="#cbd5e1" />
            <rect x="164" y="124" width="38" height="10" rx="5" fill="#2563eb" />
          </g>
        </svg>
      );
    case "nurse":
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          {/* Monitor Screen */}
          <rect
            x="22"
            y="20"
            width="216"
            height="136"
            rx="16"
            fill="#270c11"
            stroke="#fb7185"
            strokeWidth="2"
          />
          {/* Flashing Alarm Dot */}
          <circle cx="44" cy="42" r="6" fill="#f43f5e" className="svg-pulse-node" />
          <text x="58" y="46" fill="#fecdd3" fontSize="10" fontWeight="800">
            TRIAGE MONITOR • LIVE
          </text>
          {/* Sweeping ECG Waveform */}
          <path
            d="M34 94h34l12-30 16 50 14-36 12 16h24l12-26 14 42 12-16h42"
            fill="none"
            stroke="#fb7185"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="svg-ecg-line"
          />
          {/* Vitals Readout Chips */}
          <rect x="34" y="122" width="60" height="22" rx="7" fill="#4c101b" />
          <text x="64" y="136" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="800">
            HR 84 BPM
          </text>
          <rect x="102" y="122" width="60" height="22" rx="7" fill="#4c101b" />
          <text x="132" y="136" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="800">
            SPO2 99%
          </text>
          <rect x="170" y="122" width="54" height="22" rx="7" fill="#dc2626" />
          <text x="197" y="136" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
            URGENT
          </text>
        </svg>
      );
    case "receptionist":
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          {/* Printer / Desk Base */}
          <rect
            x="24"
            y="84"
            width="136"
            height="72"
            rx="14"
            fill="#431407"
            stroke="#fdba74"
            strokeWidth="2"
          />
          <rect x="42" y="102" width="84" height="8" rx="4" fill="#fb923c" />
          <rect x="42" y="118" width="62" height="7" rx="3.5" fill="#9a3412" />
          <circle cx="138" cy="108" r="8" fill="#4ade80" className="svg-pulse-node" />
          {/* Sliding Token Ticket */}
          <g className="svg-float-card">
            <rect
              x="124"
              y="22"
              width="112"
              height="108"
              rx="14"
              fill="#fffbeb"
              stroke="#f59e0b"
              strokeWidth="2.5"
            />
            <text x="180" y="46" textAnchor="middle" fill="#92400e" fontSize="9" fontWeight="800">
              CHECK-IN TOKEN
            </text>
            <text x="180" y="74" textAnchor="middle" fill="#7c2d12" fontSize="20" fontWeight="800">
              CARD-014
            </text>
            <line x1="140" y1="88" x2="220" y2="88" stroke="#fde68a" strokeDasharray="4 4" strokeWidth="2" />
            <rect x="142" y="98" width="76" height="20" rx="6" fill="#059669" />
            <text x="180" y="111" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">
              FEE PAID ✓
            </text>
          </g>
        </svg>
      );
    case "lab":
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          {/* Vial Rack */}
          <rect x="30" y="128" width="110" height="14" rx="7" fill="#5b21b6" />
          <g className="svg-float-card">
            <rect x="44" y="34" width="24" height="96" rx="12" fill="#2e1065" stroke="#c4b5fd" strokeWidth="2.5" />
            <rect x="48" y="76" width="16" height="50" rx="8" fill="#34d399" />
            <circle cx="56" cy="64" r="3" fill="#a7f3d0" />
          </g>
          <g className="svg-float-card-delayed">
            <rect x="78" y="46" width="24" height="84" rx="12" fill="#2e1065" stroke="#c4b5fd" strokeWidth="2.5" />
            <rect x="82" y="84" width="16" height="42" rx="8" fill="#fbbf24" />
          </g>
          <g className="svg-float-card">
            <rect x="112" y="26" width="24" height="104" rx="12" fill="#2e1065" stroke="#c4b5fd" strokeWidth="2.5" />
            <rect x="116" y="68" width="16" height="58" rx="8" fill="#f472b6" />
          </g>
          {/* Paper Report Preview */}
          <rect x="154" y="34" width="84" height="114" rx="12" fill="#faf5ff" stroke="#a78bfa" strokeWidth="2" />
          <text x="168" y="56" fill="#4c1d95" fontSize="10" fontWeight="800">
            CBC REPORT
          </text>
          <rect x="168" y="68" width="56" height="6" rx="3" fill="#c4b5fd" />
          <rect x="168" y="82" width="44" height="6" rx="3" fill="#ddd6fe" />
          <rect x="168" y="96" width="52" height="6" rx="3" fill="#ddd6fe" />
          <rect x="168" y="114" width="56" height="20" rx="6" fill="#7c3aed" />
          <text x="196" y="127" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800">
            PRINT READY
          </text>
        </svg>
      );
    case "pharmacist":
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          {/* Medicine Bottle */}
          <rect x="38" y="30" width="68" height="18" rx="5" fill="#d1fae5" />
          <rect x="32" y="48" width="80" height="102" rx="14" fill="#064e3b" stroke="#6ee7b7" strokeWidth="2" />
          <rect x="44" y="72" width="56" height="46" rx="8" fill="#ecfdf5" />
          <text x="72" y="94" textAnchor="middle" fill="#065f46" fontSize="15" fontWeight="800">
            Rx
          </text>
          <text x="72" y="109" textAnchor="middle" fill="#047857" fontSize="8" fontWeight="700">
            REFILL x2
          </text>
          {/* Floating Two-Tone Capsule */}
          <g className="svg-float-card">
            <g transform="rotate(-24 182 72)">
              <rect x="134" y="54" width="96" height="36" rx="18" fill="#f8fafc" stroke="#34d399" strokeWidth="2" />
              <path d="M134 72a18 18 0 0 1 18-18h30v36h-30a18 18 0 0 1-18-18z" fill="#10b981" />
            </g>
          </g>
          {/* Stock OK Pill */}
          <rect x="130" y="118" width="106" height="28" rx="10" fill="#065f46" stroke="#34d399" strokeWidth="1.5" />
          <text x="183" y="136" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="800">
            DISPENSE &amp; STOCK ✓
          </text>
        </svg>
      );
    case "admin":
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          <rect x="22" y="22" width="216" height="136" rx="16" fill="#111827" stroke="#f59e0b" strokeWidth="1.8" />
          <text x="38" y="46" fill="#fde68a" fontSize="10" fontWeight="800">
            HOSPITAL ANALYTICS • 6 WINGS
          </text>
          <rect x="40" y="98" width="24" height="40" rx="5" fill="#475569" className="svg-bar-1" />
          <rect x="74" y="76" width="24" height="62" rx="5" fill="#fbbf24" className="svg-bar-2" />
          <rect x="108" y="58" width="24" height="80" rx="5" fill="#f59e0b" className="svg-bar-3" />
          <rect x="142" y="84" width="24" height="54" rx="5" fill="#38bdf8" className="svg-bar-2" />
          <rect x="176" y="62" width="24" height="76" rx="5" fill="#34d399" className="svg-bar-1" />
          <circle cx="216" cy="42" r="6" fill="#fbbf24" className="svg-pulse-node" />
        </svg>
      );
    case "patient":
    default:
      return (
        <svg viewBox="0 0 260 180" className="category-svg-art" aria-hidden="true">
          {/* Calendar Card */}
          <rect x="26" y="26" width="132" height="126" rx="16" fill="#ffffff" stroke="#7dd3fc" strokeWidth="2" />
          <rect x="26" y="26" width="132" height="32" rx="16" fill="#0369a1" />
          <rect x="26" y="44" width="132" height="14" fill="#0369a1" />
          <text x="92" y="47" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">
            NEXT APPOINTMENT
          </text>
          <text x="92" y="92" textAnchor="middle" fill="#0b192c" fontSize="22" fontWeight="800">
            10:30 AM
          </text>
          <rect x="46" y="106" width="92" height="24" rx="8" fill="#d1fae5" />
          <text x="92" y="122" textAnchor="middle" fill="#059669" fontSize="9.5" fontWeight="800">
            CONFIRMED SLOT
          </text>
          {/* Floating Live Wait Badge */}
          <g className="svg-float-card">
            <rect x="138" y="72" width="98" height="72" rx="14" fill="#0b192c" stroke="#38bdf8" strokeWidth="1.8" />
            <text x="187" y="96" textAnchor="middle" fill="#bae6fd" fontSize="8.5" fontWeight="700">
              QUEUE STATUS
            </text>
            <text x="187" y="118" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="800">
              #2 NEXT
            </text>
            <text x="187" y="133" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontWeight="700">
              Room 204
            </text>
          </g>
        </svg>
      );
  }
}

export function RoleCategoryBanner({ role }) {
  if (!role) return null;
  const meta = getRoleVisualMeta(role.id);

  return (
    <div
      className={`modal-visual-pane ${meta.themeClass} panel-animate`}
      key={role.id}
    >
      <div className="modal-visual-badge">
        <span className="pulse-dot" aria-hidden="true"></span>
        <span>{role.shortLabel} Workspace</span>
      </div>

      <PortalSvgArt roleId={role.id} />

      <div className="modal-visual-copy">
        <h4>{role.role}</h4>
        <p>{role.summary}</p>
      </div>

      <div className="modal-visual-meta">
        <span>
          <i className={meta.statLeftIcon}></i> {meta.statLeft}
        </span>
        <span>
          <i className={meta.statRightIcon}></i> {meta.statRight}
        </span>
      </div>
    </div>
  );
}

const DEPT_THEME_MAP = {
  cardiology: "dept-theme-cardiology",
  "general-medicine": "dept-theme-general",
  orthopedics: "dept-theme-orthopedics",
  pediatrics: "dept-theme-pediatrics",
  dermatology: "dept-theme-dermatology",
  diagnostics: "dept-theme-diagnostics",
};

export function DepartmentWingArt({ department }) {
  if (!department) return null;
  const themeClass = DEPT_THEME_MAP[department.id] || "dept-theme-general";

  return (
    <div
      className={`dept-visual-chip ${themeClass} panel-animate`}
      key={department.id}
    >
      <div className="dept-visual-pulse">
        <i className={department.icon}></i>
      </div>
      <div>
        <span className="mono-code dept-visual-code">{department.code}</span>
        <strong>{department.wing}</strong>
      </div>
    </div>
  );
}
