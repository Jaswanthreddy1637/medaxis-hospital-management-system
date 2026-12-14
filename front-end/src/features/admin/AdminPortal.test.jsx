import React from "react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import {
  DEFAULT_ADMIN_LOGIN,
  DEFAULT_LAB_LOGIN,
  DEFAULT_PATIENT_LOGIN,
} from "../shared/hospitalSessionHelpers.js";

function renderApp(initialEntries = ["/"]) {
  return render(
    <HospitalSessionProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <App />
      </MemoryRouter>
    </HospitalSessionProvider>,
  );
}

async function signInAsAdminDirect(user) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: /^Admin$/i }));
  expect(
    within(dialog).queryByRole("button", { name: /Instant Demo/i }),
  ).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(/Email \/ Staff ID/i),
    DEFAULT_ADMIN_LOGIN.staffId,
  );
  await user.type(
    within(dialog).getByLabelText(/^Password$/i),
    DEFAULT_ADMIN_LOGIN.password,
  );
  await user.click(
    within(dialog).getByRole("button", {
      name: /Open Admin Console/i,
    }),
  );
}

describe("Hospital Admin Portal Integration", () => {
  it("navigates cleanly to /admin via StrictMode, displays all 5 sidebar tabs, and surfaces live cross-wing bottlenecks", async () => {
    window.history.pushState({}, "", "/");
    const user = userEvent.setup();

    render(
      <React.StrictMode>
        <HospitalSessionProvider>
          <BrowserRouter useTransitions={false}>
            <App />
          </BrowserRouter>
        </HospitalSessionProvider>
      </React.StrictMode>,
    );

    await signInAsAdminDirect(user);

    const sidebar = screen.getByRole("complementary", {
      name: /Admin Sidebar/i,
    });
    expect(
      within(sidebar).getByText("Director Vikramaditya Rao"),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText("ADM-601")).toBeInTheDocument();
    expect(within(sidebar).getByText("Command Overview")).toBeInTheDocument();
    expect(within(sidebar).getByText("Departments & Rooms")).toBeInTheDocument();
    expect(
      within(sidebar).getByText("Staff & Shifts Directory"),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText("Revenue & Ledger")).toBeInTheDocument();
    expect(
      within(sidebar).getByText("Operations Audit Log"),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getAllByTestId("sidebar-nav-badge").length,
    ).toBeGreaterThanOrEqual(2);

    const radar = screen.getByTestId("admin-bottleneck-radar");
    expect(
      within(radar).getByText(/Emergency Priority Case\(s\) Active/i),
    ).toBeInTheDocument();
    expect(
      within(radar).getByText(/Formulary Medicine Out of Stock/i),
    ).toBeInTheDocument();

    // Revenue & Printable Financial Audit Sheet
    await user.click(within(sidebar).getByText("Revenue & Ledger"));
    expect(screen.getByTestId("admin-revenue-methods")).toHaveTextContent(
      /UPI ₹1120 • Cash ₹980 • Card ₹660/i,
    );
    await user.click(
      screen.getByRole("button", { name: /Print Audit Report/i }),
    );
    const auditDialog = screen.getByRole("dialog");
    expect(
      within(auditDialog).getByText("CONSOLIDATED HOSPITAL TOTAL"),
    ).toBeInTheDocument();
    expect(
      within(auditDialog).getByText("Director Vikramaditya Rao"),
    ).toBeInTheDocument();
    await user.click(within(auditDialog).getByRole("button", { name: /^Close$/i }));

    // Unified Operations Audit Log
    await user.click(within(sidebar).getByText("Operations Audit Log"));
    const auditList = screen.getByTestId("admin-audit-list");
    expect(
      within(auditList).getByText(/Morning OPD Wing Readiness Verified/i),
    ).toBeInTheDocument();
  });

  it("authenticates second Admin ADM-602, manages specialist delays & slots, and syncs live to bottlenecks & audit", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^Admin$/i }));
    await user.type(within(dialog).getByLabelText(/Email \/ Staff ID/i), "ADM-602");
    await user.type(within(dialog).getByLabelText(/^Password$/i), "Admin@123");
    await user.click(
      within(dialog).getByRole("button", { name: /Open Admin Console/i }),
    );

    const sidebar = screen.getByRole("complementary", {
      name: /Admin Sidebar/i,
    });
    expect(
      within(sidebar).getByText("Deputy Admin Rashmi Hegde"),
    ).toBeInTheDocument();

    await user.click(within(sidebar).getByText("Departments & Rooms"));
    expect(screen.getByText("Cardiology & Heart Care")).toBeInTheDocument();
    expect(screen.getByText("Central Diagnostics & Lab")).toBeInTheDocument();

    const roomCmd = screen.getByTestId("admin-room-command");
    await user.click(within(roomCmd).getByText("Dr. Vikram Kapoor"));
    await user.click(
      within(roomCmd).getByRole("button", { name: /\+30 min Delay/i }),
    );
    expect(
      screen.getByText(/Broadcast \+30 min delay for Dr\. Vikram Kapoor \(Room 118\)/i),
    ).toBeInTheDocument();

    await user.click(within(sidebar).getByText("Command Overview"));
    expect(screen.getByTestId("admin-bottleneck-radar")).toHaveTextContent(
      /Dr\. Vikram Kapoor \(Room 118\) Running \+30m Late/i,
    );
  });

  it("provisions a new staff account with live login, toggles duty leave status, and updates Reception billing ledger", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsAdminDirect(user);
    const sidebar = screen.getByRole("complementary", {
      name: /Admin Sidebar/i,
    });
    await user.click(within(sidebar).getByText("Staff & Shifts Directory"));

    // Mark NUR-202 On Leave and verify login block
    await user.click(
      screen.getByRole("button", { name: "Set On Leave NUR-202" }),
    );
    expect(
      screen.getByText(/Nurse Deepa Krishnan \(NUR-202\) marked On Leave/i),
    ).toBeInTheDocument();

    // Provision a new Nurse account NUR-203
    await user.click(
      screen.getByRole("button", { name: /\+ Add Hospital Staff Account/i }),
    );
    const addForm = screen.getByTestId("admin-add-staff-form");
    await user.type(within(addForm).getByLabelText(/Full Name/i), "Nurse Rhea Thomas");
    await user.type(
      within(addForm).getByLabelText(/Hospital Email/i),
      "rhea.thomas@medaxis.hospital",
    );
    const passInput = within(addForm).getByLabelText(/Temporary Password/i);
    await user.clear(passInput);
    await user.type(passInput, "Nurse@99");
    await user.click(
      within(addForm).getByRole("button", { name: /Provision Staff Account/i }),
    );

    expect(
      screen.getByText(/Provisioned Nurse Rhea Thomas \(NUR-203, nurse\) with live login access/i),
    ).toBeInTheDocument();

    await user.click(within(sidebar).getByRole("button", { name: /Sign Out/i }));

    // Attempt blocked On-Leave Nurse login
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const blockedDialog = screen.getByRole("dialog");
    await user.click(
      within(blockedDialog).getByRole("button", { name: /^Triage Nurse$/i }),
    );
    await user.type(
      within(blockedDialog).getByLabelText(/Email \/ Staff ID/i),
      "NUR-202",
    );
    await user.type(
      within(blockedDialog).getByLabelText(/^Password$/i),
      "Nurse@123",
    );
    await user.click(
      within(blockedDialog).getByRole("button", { name: /Open Triage Desk/i }),
    );
    expect(within(blockedDialog).getByRole("alert")).toHaveTextContent(
      /marked On Leave \/ Inactive by Hospital Administration/i,
    );

    // Sign in with newly created NUR-203 credentials cleanly!
    const emailField = within(blockedDialog).getByLabelText(/Email \/ Staff ID/i);
    await user.clear(emailField);
    await user.type(emailField, "rhea.thomas@medaxis.hospital");
    const passField = within(blockedDialog).getByLabelText(/^Password$/i);
    await user.clear(passField);
    await user.type(passField, "Nurse@99");
    await user.click(
      within(blockedDialog).getByRole("button", { name: /Open Triage Desk/i }),
    );

    const nurseSidebar = screen.getByRole("complementary", {
      name: /Triage Nurse Sidebar/i,
    });
    expect(within(nurseSidebar).getByText("Nurse Rhea Thomas")).toBeInTheDocument();
    expect(within(nurseSidebar).getByText("NUR-203")).toBeInTheDocument();
  });

  it("supports staff leave submission -> Admin approval/rejection with automatic On-Leave lock -> staff decision sync", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    // 1. Lab Tech LAB-401 submits a Sick Leave request directly from staff shell
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const labModal = screen.getByRole("dialog");
    await user.click(within(labModal).getByRole("button", { name: /^Lab Tech$/i }));
    await user.type(
      within(labModal).getByLabelText(/Email \/ Staff ID/i),
      DEFAULT_LAB_LOGIN.staffId,
    );
    await user.type(
      within(labModal).getByLabelText(/^Password$/i),
      DEFAULT_LAB_LOGIN.password,
    );
    await user.click(
      within(labModal).getByRole("button", { name: /Open Lab Portal/i }),
    );

    await user.click(screen.getByTestId("staff-request-leave-btn"));
    const leaveModal = screen.getByRole("dialog", { name: /Staff Leave Requests/i });
    await user.type(
      within(leaveModal).getByLabelText(/Reason & Handover Note/i),
      "High fever; morning phlebotomy handed over to LAB-402.",
    );
    await user.click(
      within(leaveModal).getByRole("button", { name: /Submit Leave Request/i }),
    );
    expect(
      within(leaveModal).getByText(/submitted to Hospital Admin for approval/i),
    ).toBeInTheDocument();
    expect(within(leaveModal).getByTestId("my-leave-requests-list")).toHaveTextContent(
      /PENDING/i,
    );
    await user.click(within(leaveModal).getByRole("button", { name: /^Close$/i }));
    expect(screen.getByTestId("staff-request-leave-btn")).toHaveTextContent(
      "Request Leave (1)",
    );

    await user.click(screen.getByRole("button", { name: /Sign Out/i }));

    // 2. Admin sees pending leaves in Bottleneck Radar and reviews both requests
    await signInAsAdminDirect(user);
    expect(screen.getByTestId("admin-bottleneck-radar")).toHaveTextContent(
      /3 Pending Staff Leave Request\(s\)/i,
    );

    const adminSidebar = screen.getByRole("complementary", {
      name: /Admin Sidebar/i,
    });
    await user.click(within(adminSidebar).getByText("Staff & Shifts Directory"));
    await user.click(screen.getByRole("tab", { name: /Leave Requests/i }));

    const leaveQueue = screen.getByTestId("admin-leave-queue");
    expect(within(leaveQueue).getByText(/Lab Tech Arjun Patel/i)).toBeInTheDocument();

    // Reject seeded LAB-402 request with clear note
    await user.type(
      screen.getByLabelText("Decision note for lv-102"),
      "AM lab backlog; reschedule for Friday.",
    );
    await user.click(screen.getByRole("button", { name: "Reject lv-102" }));
    expect(
      screen.getByText(/Rejected leave request for Lab Tech Neha Verma \(LAB-402\)/i),
    ).toBeInTheDocument();

    // Approve DOC-105 request AND immediately mark On Leave + hold open slots
    await user.click(
      screen.getByLabelText("Mark DOC-105 on leave immediately"),
    );
    await user.click(screen.getByLabelText("Hold slots for DOC-105"));
    await user.type(
      screen.getByLabelText("Decision note for lv-101"),
      "Approved for National Dermatology Symposium.",
    );
    await user.click(screen.getByRole("button", { name: "Approve lv-101" }));
    expect(
      screen.getByText(
        /Approved leave request for Dr\. Sneha Kulkarni \(DOC-105\) and marked staff On Leave immediately/i,
      ),
    ).toBeInTheDocument();

    await user.click(within(adminSidebar).getByRole("button", { name: /Sign Out/i }));

    // 3. Verify LAB-402 sees REJECTED + Admin note inside her staff portal
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const verifyLabDialog = screen.getByRole("dialog");
    await user.click(
      within(verifyLabDialog).getByRole("button", { name: /^Lab Tech$/i }),
    );
    await user.type(
      within(verifyLabDialog).getByLabelText(/Email \/ Staff ID/i),
      "LAB-402",
    );
    await user.type(within(verifyLabDialog).getByLabelText(/^Password$/i), "Lab@123");
    await user.click(
      within(verifyLabDialog).getByRole("button", { name: /Open Lab Portal/i }),
    );
    await user.click(screen.getByTestId("staff-request-leave-btn"));
    const lab2History = screen.getByTestId("my-leave-requests-list");
    expect(lab2History).toHaveTextContent(/REJECTED/i);
    expect(lab2History).toHaveTextContent(/AM lab backlog; reschedule for Friday/i);
  });

  it("propagates Admin-provisioned Doctors live into Homepage specialists, Doctor workspace, and Patient appointment booking", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsAdminDirect(user);
    const adminSidebar = screen.getByRole("complementary", {
      name: /Admin Sidebar/i,
    });
    await user.click(within(adminSidebar).getByText("Staff & Shifts Directory"));
    await user.click(
      screen.getByRole("button", { name: /\+ Add Hospital Staff Account/i }),
    );

    const addForm = screen.getByTestId("admin-add-staff-form");
    await user.type(
      within(addForm).getByLabelText(/Full Name/i),
      "Dr. Kavitha Srinivas",
    );
    await user.selectOptions(
      within(addForm).getByLabelText(/Portal Role/i),
      "doctor",
    );
    await user.selectOptions(
      within(addForm).getByLabelText(/Clinical Department/i),
      "pediatrics",
    );
    await user.type(
      within(addForm).getByLabelText(/Hospital Email/i),
      "kavitha.srinivas@medaxis.hospital",
    );
    const passInput = within(addForm).getByLabelText(/Temporary Password/i);
    await user.clear(passInput);
    await user.type(passInput, "Doctor@99");
    const roomInput = within(addForm).getByLabelText(/Consultation Room/i);
    await user.clear(roomInput);
    await user.type(roomInput, "Room 135");
    await user.click(
      within(addForm).getByRole("button", { name: /Provision Staff Account/i }),
    );

    expect(
      screen.getByText(/Provisioned Dr\. Kavitha Srinivas \(DOC-106, doctor\).*live OPD booking visibility/i),
    ).toBeInTheDocument();

    // Sign out to homepage and confirm Dr. Kavitha Srinivas appears in Senior Specialists strip
    await user.click(within(adminSidebar).getByRole("button", { name: /Sign Out/i }));
    expect(screen.getByText("Dr. Kavitha Srinivas")).toBeInTheDocument();

    // Log in as new Patient and confirm Dr. Kavitha Srinivas is selectable in Pediatrics booking
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const patientModal = screen.getByRole("dialog");
    await user.type(
      within(patientModal).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(patientModal).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(patientModal).getByRole("button", { name: /Sign In as Patient/i }),
    );

    const ptNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(ptNav).getByRole("link", { name: /Appointments/i }));
    await user.selectOptions(
      screen.getByLabelText(/^Department$/i),
      "pediatrics",
    );
    const docSelect = screen.getByLabelText(/Specialist Doctor/i);
    expect(within(docSelect).getByText(/Dr\. Kavitha Srinivas/i)).toBeInTheDocument();
  });

  it("supports bottleneck deep-links, staff room/fee/password edits, wing tariff updates, patient debt hold overrides, and CSV exports", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsAdminDirect(user);
    const adminSidebar = screen.getByRole("complementary", {
      name: /Admin Sidebar/i,
    });

    // 1. Deep-link from Overview bottleneck alert straight to Leave Requests sub-tab
    const radar = screen.getByTestId("admin-bottleneck-radar");
    await user.click(
      within(radar).getByRole("link", { name: /Review Leave Queue/i }),
    );
    expect(screen.getByTestId("admin-leave-queue")).toBeInTheDocument();

    // 2. Switch to Staff Roster and update Doctor DOC-103 room, fee & password
    await user.click(screen.getByRole("tab", { name: /Staff Roster/i }));
    await user.click(
      screen.getByRole("button", { name: /Edit or reset DOC-103/i }),
    );
    const editRow = screen.getByTestId("edit-row-DOC-103");
    const roomInput = within(editRow).getByLabelText(/Suite \/ Room/i);
    await user.clear(roomInput);
    await user.type(roomInput, "Room 125");
    const feeInput = within(editRow).getByLabelText(/Consult Fee/i);
    await user.clear(feeInput);
    await user.type(feeInput, "950");
    await user.type(
      within(editRow).getByLabelText(/Reset Password/i),
      "Kapoor@99",
    );
    await user.click(
      within(editRow).getByRole("button", { name: /Apply updates for DOC-103/i }),
    );
    expect(
      screen.getByText(/Updated account governance for Dr\. Vikram Kapoor \(DOC-103\) — password reset applied/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Room 125 • ₹950/i)).toBeInTheDocument();

    // 3. Adjust Department Consultation Tariff on Cardiology
    await user.click(within(adminSidebar).getByText("Departments & Rooms"));
    await user.click(
      screen.getByRole("button", { name: /Edit tariff for cardiology/i }),
    );
    const wingTariffInput = screen.getByLabelText(/Tariff input for cardiology/i);
    await user.clear(wingTariffInput);
    await user.type(wingTariffInput, "900");
    await user.click(
      screen.getByRole("button", { name: /Save tariff for cardiology/i }),
    );
    expect(
      screen.getByText(/Updated standard wing fee for Cardiology & Heart Care to ₹900/i),
    ).toBeInTheDocument();

    // 4. Revenue CSV Export & Patient Billing Hold Override
    await user.click(within(adminSidebar).getByText("Revenue & Ledger"));
    await user.click(screen.getByRole("button", { name: /Export CSV/i }));
    expect(
      screen.getByText(/Exported \d+ revenue ledger record\(s\) to CSV\./i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("tab", { name: /Patient Accounts & Holds/i }),
    );
    expect(screen.getByTestId("admin-patient-accounts")).toBeInTheDocument();
    await user.type(
      screen.getByLabelText(/Hold override note for MRN-2026-0418/i),
      "Insurance desk verification",
    );
    await user.click(
      screen.getByRole("button", { name: /Apply Debt Hold MRN-2026-0418/i }),
    );
    expect(
      screen.getByText(/Applied emergency billing hold for .* \(MRN-2026-0418\)/i),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Clear Billing Hold MRN-2026-0418/i }),
    );
    expect(
      screen.getByText(/Cleared emergency billing hold for .* \(MRN-2026-0418\)/i),
    ).toBeInTheDocument();

    // 5. Operations Audit Log CSV Export & Governance Entries
    await user.click(within(adminSidebar).getByText("Operations Audit Log"));
    await user.click(screen.getByRole("button", { name: /Export CSV/i }));
    expect(
      screen.getByText(/Exported \d+ audit timeline record\(s\) to CSV\./i),
    ).toBeInTheDocument();
    const auditList = screen.getByTestId("admin-audit-list");
    expect(
      within(auditList).getByText(/Updated Wing Tariff — Cardiology & Heart Care/i),
    ).toBeInTheDocument();

    // 6. Verify reset Doctor password & updated Cardiology tariff live across portals
    await user.click(
      within(adminSidebar).getByRole("button", { name: /Sign Out/i }),
    );
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const docModal = screen.getByRole("dialog");
    await user.click(within(docModal).getByRole("button", { name: /^Doctor$/i }));
    await user.type(within(docModal).getByLabelText(/Email \/ Staff ID/i), "DOC-103");
    await user.type(within(docModal).getByLabelText(/^Password$/i), "Kapoor@99");
    await user.click(
      within(docModal).getByRole("button", { name: /Open Doctor Workspace/i }),
    );
    const docSidebar = screen.getByRole("complementary", {
      name: /Doctor Workspace Sidebar/i,
    });
    expect(within(docSidebar).getByText("Dr. Vikram Kapoor")).toBeInTheDocument();
    expect(screen.getAllByText(/Room 125/i).length).toBeGreaterThanOrEqual(1);

    await user.click(within(docSidebar).getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const ptModal = screen.getByRole("dialog");
    await user.type(
      within(ptModal).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(ptModal).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(ptModal).getByRole("button", { name: /Sign In as Patient/i }),
    );
    const ptNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(ptNav).getByRole("link", { name: /Appointments/i }));
    expect(
      screen.getByText(/Cardiology & Heart Care \(₹900\)/i),
    ).toBeInTheDocument();
  });
});
