import React from "react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import {
  DEFAULT_DOCTOR_LOGIN,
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

async function signInAsDoctorDirect(user) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: /^Doctor$/i }));
  expect(
    within(dialog).queryByRole("button", { name: /Instant Demo/i }),
  ).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(/Email \/ Staff ID/i),
    DEFAULT_DOCTOR_LOGIN.staffId,
  );
  await user.type(
    within(dialog).getByLabelText(/^Password$/i),
    DEFAULT_DOCTOR_LOGIN.password,
  );
  await user.click(
    within(dialog).getByRole("button", { name: /Open Doctor Workspace/i }),
  );
}

async function signInAsDoctorCredentials(user, identifier, password) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: /^Doctor$/i }));
  await user.type(within(dialog).getByLabelText(/Email \/ Staff ID/i), identifier);
  await user.type(within(dialog).getByLabelText(/^Password$/i), password);
  await user.click(
    within(dialog).getByRole("button", { name: /Open Doctor Workspace/i }),
  );
}

describe("Doctor Workspace Integration", () => {
  it("renders all 7 sidebar links cleanly and signs in via Doctor credentials in StrictMode", async () => {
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

    await signInAsDoctorDirect(user);

    expect(window.location.pathname).toBe("/doctor");
    expect(
      screen.getByRole("heading", {
        name: /Overview & Room Queue/i,
      }),
    ).toBeInTheDocument();

    const sidebar = screen.getByRole("complementary", {
      name: /Doctor Workspace Sidebar/i,
    });
    expect(within(sidebar).getByText("Dr. Ananya Mehta")).toBeInTheDocument();
    expect(within(sidebar).getByText("DOC-101")).toBeInTheDocument();
    expect(
      within(sidebar).getByTestId("sidebar-nav-badge"),
    ).toHaveTextContent("2");

    // All 7 Doctor sidebar links are present and accessible
    const navLinks = within(sidebar)
      .getByRole("navigation", { name: /Doctor Consultation Desk menu/i })
      .querySelectorAll("a.staff-nav-link");
    expect(navLinks).toHaveLength(7);
    expect(
      within(sidebar).getByRole("link", { name: /Overview & Queue/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Active Consultation/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Today's Patient Records/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /All Patient Directory/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Prescriptions/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Lab Orders & Results/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Visits & Schedule/i }),
    ).toBeInTheDocument();

    // Verify Homepage header switches cleanly for authenticated Doctor
    await user.click(within(sidebar).getByRole("link", { name: /Hospital Home/i }));
    expect(
      screen.getAllByRole("button", { name: /Open Doctor Workspace/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("button", { name: /Switch Portal/i }),
    ).toBeInTheDocument();
  });

  it("authenticates specific Doctor credentials and locks Awaiting Triage patients until Nurse vitals", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsDoctorCredentials(user, "DOC-102", "WrongPass");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Invalid staff ID, email, or password/i,
    );

    const dialog = screen.getByRole("dialog");
    const idInput = within(dialog).getByLabelText(/Email \/ Staff ID/i);
    const passInput = within(dialog).getByLabelText(/^Password$/i);
    await user.clear(idInput);
    await user.type(idInput, "DOC-102");
    await user.clear(passInput);
    await user.type(passInput, DEFAULT_DOCTOR_LOGIN.password);
    await user.click(
      within(dialog).getByRole("button", { name: /Open Doctor Workspace/i }),
    );

    expect(
      screen.getByRole("heading", { name: /Overview & Room Queue/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dr. Raghavendra Rao")).toBeInTheDocument();

    const raoQueue = screen.getByTestId("doctor-queue-scroll");
    expect(within(raoQueue).getByText("Lakshmi Narayanan")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /In Triage \(1\)/i }));
    await user.click(within(raoQueue).getByText("Divya Subramanian"));
    expect(
      screen.getByTestId("doctor-awaiting-triage-lock"),
    ).toHaveTextContent(/Awaiting Triage Nurse Assessment/i);

    await user.click(
      screen.getByRole("link", { name: /Active Consultation/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /Divya Subramanian/i }),
    );
    expect(
      screen.getByTestId("doctor-awaiting-triage-lock"),
    ).toHaveTextContent(/Awaiting Triage Nurse Assessment/i);
    expect(
      screen.queryByRole("button", { name: /Complete Consultation/i }),
    ).not.toBeInTheDocument();
  });

  it("inspects longitudinal Patient Charts, enforces room exclusivity & Aspirin allergy safety, and completes consultation", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsDoctorDirect(user);

    // Overview verifies Allergy Alert + Vitals then jumps into Patient Charts
    expect(screen.getByTestId("doctor-allergy-banner")).toHaveTextContent(
      /Aspirin/i,
    );
    expect(screen.getAllByText(/162\/98 mmHg/i).length).toBeGreaterThanOrEqual(
      1,
    );

    await user.click(
      screen.getByRole("button", { name: /Inspect Full Patient Chart/i }),
    );
    expect(
      screen.getByRole("heading", { name: /Today's Visiting Patient Records/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("12-Lead Resting ECG")).toBeInTheDocument();
    expect(screen.getByText("Sinus Tachycardia")).toBeInTheDocument();

    // Today's Patient Records shows ONLY visitors queued today (not non-queued Meenakshi Iyer)
    const todayDir = screen.getByTestId("doctor-patients-dir");
    expect(within(todayDir).getByText("Aarav Sharma")).toBeInTheDocument();
    expect(
      within(todayDir).queryByText("Meenakshi Iyer"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Past Visits \(1\)/i }));
    expect(
      screen.getByText("Past Consultation Summaries"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Vitals \(1\)/i }));
    expect(screen.getByText("Triage Vitals History")).toBeInTheDocument();

    // Switching to All Patient Directory shows all hospital patients including non-queued records
    await user.click(
      screen.getByRole("link", { name: /All Patient Directory/i }),
    );
    expect(
      screen.getByRole("heading", { name: /All Hospital Patient Directory/i }),
    ).toBeInTheDocument();
    const masterDir = screen.getByTestId("doctor-patients-dir");
    expect(within(masterDir).getByText("Lakshmi Narayanan")).toBeInTheDocument();
    expect(within(masterDir).getByText("Meenakshi Iyer")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Past Visits Only/i }));
    expect(within(masterDir).getByText("Meenakshi Iyer")).toBeInTheDocument();
    expect(
      within(masterDir).queryByText("Lakshmi Narayanan"),
    ).not.toBeInTheDocument();

    // Open Active Consultation for Suresh Nair (EMER-003)
    await user.click(
      screen.getByRole("link", { name: /Active Consultation/i }),
    );
    await user.click(screen.getByRole("button", { name: /EMER-003/i }));

    await user.click(
      screen.getByRole("button", { name: /Call Patient Into Room/i }),
    );
    expect(screen.getByText("In Consultation Now")).toBeInTheDocument();

    // Switching to CARD-014 while EMER-003 is IN_CONSULTATION blocks simultaneous room entry
    await user.click(screen.getByRole("button", { name: /CARD-014/i }));
    const clinicalBrief = screen.getByTestId("consult-clinical-brief");
    expect(
      within(clinicalBrief).getByText(/Verified Lab Reports Ready \(1\)/i),
    ).toBeInTheDocument();
    expect(
      within(clinicalBrief).getByText(/Complete Blood Count \(CBC\) \(CBC-01\)/i),
    ).toBeInTheDocument();
    expect(
      within(clinicalBrief).getByText(/11\.8 ×10³\/µL/i),
    ).toBeInTheDocument();
    expect(
      within(clinicalBrief).getByText(/Amlodipine 5 mg/i),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Call Patient Into Room/i }),
    );
    expect(
      screen.getByText(/Complete active consultation for Suresh Nair/i),
    ).toBeInTheDocument();

    // Back to EMER-003: test allergy alert on Aspirin preset, remove, validate diagnosis, complete
    await user.click(screen.getByRole("button", { name: /EMER-003/i }));
    await user.click(
      screen.getByRole("button", { name: /\+ Aspirin 75 mg/i }),
    );
    expect(screen.getByTestId("rx-allergy-conflict")).toHaveTextContent(
      /documented allergy \(Aspirin\)/i,
    );
    await user.click(
      screen.getByRole("button", { name: /Remove medicine 1/i }),
    );

    await user.click(
      screen.getByRole("button", {
        name: /Complete Consultation & Issue Orders/i,
      }),
    );
    expect(
      screen.getByText(/Please enter a primary clinical diagnosis/i),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Primary Clinical Diagnosis/i),
      "Hypertensive Urgency — Stable After Oxygen Support",
    );
    await user.click(
      screen.getByRole("button", { name: /\+ Amlodipine 5 mg/i }),
    );
    await user.click(
      screen.getByLabelText(/High-Sensitivity Troponin-I/i),
    );
    await user.click(
      screen.getByRole("button", {
        name: /Complete Consultation & Issue Orders/i,
      }),
    );

    expect(
      screen.getByText(
        /Completed visit for Suresh Nair \(EMER-003\) — Clinical summary saved, 1 medicine\(s\) prescribed, 1 lab panel\(s\) ordered/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("sidebar-nav-badge"),
    ).toHaveTextContent("1");
  });

  it("orders medicines & labs solely in Active Consultation, tracks read-only Rx & Lab monitors, toggles OPD slots, and syncs to Patient Portal", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsDoctorDirect(user);

    // 1. Toggle OPD slot state on Visits & Schedule tab
    await user.click(
      screen.getByRole("link", { name: /Visits & Schedule/i }),
    );
    const slotBtn = screen.getByRole("button", { name: /10:30 AM/i });
    expect(slotBtn).toHaveAttribute("aria-pressed", "true");
    await user.click(slotBtn);
    expect(slotBtn).toHaveAttribute("aria-pressed", "false");

    // 2. Complete Aarav Sharma consultation in Active Consultation with Rx + CBC + TSH labs
    await user.click(
      screen.getByRole("link", { name: /Active Consultation/i }),
    );
    await user.click(screen.getByRole("button", { name: /CARD-014/i }));
    const clinicalBrief = screen.getByTestId("consult-clinical-brief");
    expect(
      within(clinicalBrief).getByText(/Verified Lab Reports Ready \(1\)/i),
    ).toBeInTheDocument();
    expect(
      within(clinicalBrief).getByText(/Complete Blood Count \(CBC\) \(CBC-01\)/i),
    ).toBeInTheDocument();
    expect(
      within(clinicalBrief).getByText(/11\.8 ×10³\/µL/i),
    ).toBeInTheDocument();
    expect(
      within(clinicalBrief).getByText(/Amlodipine 5 mg/i),
    ).toBeInTheDocument();
    await user.type(
      screen.getByLabelText(/Primary Clinical Diagnosis/i),
      "Managed Effort Angina Assessment",
    );
    await user.type(
      screen.getByLabelText(/Examination & Clinical Notes/i),
      "Heart sounds normal S1/S2. Continue lipid lowering maintenance.",
    );
    await user.type(
      screen.getByLabelText(/Patient Care Recommendations/i),
      "Walk 30 minutes daily\nTrack morning home BP log",
    );
    await user.type(
      screen.getByLabelText(/Follow-Up Guidance/i),
      "Cardiology review after CBC report",
    );
    await user.click(
      screen.getByRole("button", { name: /\+ Pantoprazole 40 mg/i }),
    );
    await user.click(screen.getByLabelText(/Complete Blood Count \(CBC\)/i));
    await user.click(
      screen.getByLabelText(/Thyroid Profile \(TSH, Free T3\/T4\)/i),
    );
    await user.click(
      screen.getByRole("button", {
        name: /Complete Consultation & Issue Orders/i,
      }),
    );
    expect(
      screen.getByText(/Completed visit for Aarav Sharma \(CARD-014\)/i),
    ).toBeInTheDocument();

    // 3. Prescriptions tab & Lab Orders tab are strictly view-only monitors showing orders from Active Consultation
    await user.click(screen.getByRole("link", { name: /^Prescriptions$/i }));
    expect(
      screen.getByRole("heading", { name: /Issued Prescriptions & Refills/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Issue Digital Prescription/i }),
    ).not.toBeInTheDocument();
    const rxScroll = screen.getByTestId("doctor-rx-scroll");
    expect(
      within(rxScroll).getByText("Managed Effort Angina Assessment"),
    ).toBeInTheDocument();
    expect(within(rxScroll).getByText("Pantoprazole 40 mg")).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: /Lab Orders & Results/i }),
    );
    expect(
      screen.queryByRole("button", { name: /Place Lab Order/i }),
    ).not.toBeInTheDocument();
    const labsScroll = screen.getByTestId("doctor-labs-scroll");
    expect(
      within(labsScroll).queryByText("12-Lead Resting ECG"),
    ).not.toBeInTheDocument();
    expect(
      within(labsScroll).getByText("Fasting Lipid Profile & HbA1c"),
    ).toBeInTheDocument();
    expect(
      within(labsScroll).getByText(/Thyroid Profile \(TSH, Free T3\/T4\)/i),
    ).toBeInTheDocument();

    // 4. Sign out and verify Doctor updates appear cleanly in Patient Portal
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const patientDialog = screen.getByRole("dialog");
    await user.type(
      within(patientDialog).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(patientDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(patientDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );

    const patientNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(
      within(patientNav).getByRole("link", { name: /Appointments/i }),
    );
    const pastScroll = screen.getByTestId("past-appointments-scroll");
    const pastVisitLink = within(pastScroll)
      .getByText("Routine blood pressure follow-up & mild chest tightness")
      .closest("a");
    await user.click(pastVisitLink);

    expect(
      screen.getByText(/Managed Effort Angina Assessment/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Walk 30 minutes daily")).toBeInTheDocument();
    expect(screen.getByText("Pantoprazole 40 mg")).toBeInTheDocument();

    await user.click(
      within(
        screen.getByRole("navigation", {
          name: /Patient portal navigation/i,
        }),
      ).getByRole("link", { name: /History & Labs/i }),
    );
    expect(
      screen.getByText(/Thyroid Profile \(TSH, Free T3\/T4\)/i),
    ).toBeInTheDocument();
  });

  it("broadcasts room delays, holds a catch-up buffer slot, and dynamically shifts queue waits in Doctor & Patient Portals", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsDoctorDirect(user);

    const queueScroll = screen.getByTestId("doctor-queue-scroll");
    const aaravCardBefore = within(queueScroll).getByText("CARD-014").closest("button");
    expect(aaravCardBefore).toHaveTextContent(/Est\. ~18m/i);

    const overviewDelayBar = screen.getByTestId("delay-controls-doc-mehta");
    await user.click(
      within(overviewDelayBar).getByRole("button", { name: /\+30m Delay/i }),
    );
    expect(within(overviewDelayBar).getByText("Delayed +30m")).toBeInTheDocument();
    expect(within(queueScroll).getByText("CARD-014").closest("button")).toHaveTextContent(
      /Est\. ~48m/i,
    );

    await user.click(screen.getByRole("link", { name: /Visits & Schedule/i }));
    const reasonInput = screen.getByLabelText(/Delay reason for doc-mehta/i);
    await user.clear(reasonInput);
    await user.type(reasonInput, "Extended ECG review");
    const scheduleDelayBar = screen.getByTestId("delay-controls-doc-mehta");
    await user.click(
      within(scheduleDelayBar).getByRole("button", { name: /\+30m Delay/i }),
    );
    await user.click(
      within(scheduleDelayBar).getByRole("button", { name: /Hold Next Buffer Slot/i }),
    );

    expect(
      screen.getByRole("button", { name: /10:30 AM/i }),
    ).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const patientDialog = screen.getByRole("dialog");
    await user.type(
      within(patientDialog).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(patientDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(patientDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );

    expect(screen.getByText("~48m")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /Schedule Update: Dr\. Ananya Mehta is running \+30 mins behind \(Extended ECG review\)/i,
    );

    const patientNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(
      within(patientNav).getByRole("link", { name: /Appointments/i }),
    );
    expect(screen.getByText(/Running \+30m Late/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "10:30 AM" })).toBeDisabled();
  });

  it("displays Room Command hero, Pre-Consultation clinical snapshot, Expected Booked arrivals, and clickable alerts on Overview & Queue", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsDoctorDirect(user);

    // 1. Dark Room Command Hero calls Next Up patient (EMER-003) directly into Room 204
    const roomHero = screen.getByTestId("doctor-room-hero");
    expect(within(roomHero).getByText(/Next: EMER-003/i)).toBeInTheDocument();
    await user.click(
      within(roomHero).getByRole("button", { name: /Call Next Up \(EMER-003\)/i }),
    );
    expect(within(roomHero).getByText(/Inside Room 204 Now • EMER-003/i)).toBeInTheDocument();
    expect(
      within(roomHero).getByRole("button", { name: /Resume Active Consultation/i }),
    ).toBeInTheDocument();

    // 2. Selecting CARD-014 shows Aarav Sharma's Pre-Consultation Clinical Snapshot (Active Meds, Labs, Last Diagnosis)
    const docQueue = screen.getByTestId("doctor-queue-scroll");
    await user.click(within(docQueue).getByText("CARD-014"));

    const preConsult = screen.getByTestId("doctor-preconsult-snapshot");
    expect(within(preConsult).getByText(/Active Medications \(1\)|Active Medications \(2\)/i)).toBeInTheDocument();
    expect(within(preConsult).getByText(/Amlodipine 5 mg/i)).toBeInTheDocument();
    expect(within(preConsult).getByText(/Fasting Lipid Profile & HbA1c/i)).toBeInTheDocument();
    expect(
      within(preConsult).getByText(/Mild upper respiratory viral recovery/i),
    ).toBeInTheDocument();

    // 3. Clicking Vital Alert for EMER-003 refocuses EMER-003 in Overview
    const alertsPanel = screen.getByTestId("doctor-room-alerts");
    await user.click(
      within(alertsPanel).getByRole("button", {
        name: /Vital Alert: Suresh Nair \(EMER-003\)/i,
      }),
    );
    expect(screen.getByTestId("doctor-allergy-banner")).toHaveTextContent(
      /Aspirin/i,
    );

    // 4. Switch to Dr. Raghavendra Rao (DOC-102) and verify Expected Booked arrivals tab shows Aarav Sharma
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await signInAsDoctorCredentials(user, "DOC-102", DEFAULT_DOCTOR_LOGIN.password);

    await user.click(screen.getByRole("tab", { name: /Expected Booked \(1\)/i }));
    const raoQueue = screen.getByTestId("doctor-queue-scroll");
    expect(within(raoQueue).getByText("Aarav Sharma")).toBeInTheDocument();
    expect(within(raoQueue).getByText("2026-12-12 • 09:45 AM")).toBeInTheDocument();
    expect(
      screen.getByText(/Scheduled Arrival Pending Check-In/i),
    ).toBeInTheDocument();
  });

  it("supports bulk slot holds, custom overflow catch-up slots, upcoming scheduled roster, and actionable Rx/Lab history on Visits & Schedule", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsDoctorDirect(user);
    await user.click(screen.getByRole("link", { name: /Visits & Schedule/i }));

    // 1. Bulk hold & reopen slots + add custom 12:30 PM overflow catch-up slot
    const toolbar = screen.getByTestId("doctor-slot-toolbar");
    await user.click(
      within(toolbar).getByRole("button", { name: /Hold All Open Slots/i }),
    );
    expect(
      screen.getByText(/Held 2 open booking slot\(s\) for Dr\. Ananya Mehta/i),
    ).toBeInTheDocument();

    await user.click(
      within(toolbar).getByRole("button", { name: /Reopen Held Slots/i }),
    );
    expect(
      screen.getByText(/Reopened 2 held slot\(s\) for Dr\. Ananya Mehta/i),
    ).toBeInTheDocument();

    await user.click(
      within(toolbar).getByRole("button", { name: /\+ Add Overflow Slot/i }),
    );
    const slotMatrix = screen.getByTestId("doctor-slot-matrix");
    expect(
      within(slotMatrix).getByRole("button", { name: /12:30 PM/i }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(slotMatrix).getByText("Overflow Catch-Up Slot"),
    ).toBeInTheDocument();

    // 2. Filter finalized history, verify named Rx chips, and jump to patient chart
    await user.click(
      screen.getByRole("tab", { name: /With Prescriptions \(1\)/i }),
    );
    const historyScroll = screen.getByTestId("doctor-history-scroll");
    expect(
      within(historyScroll).getByText("Rx: Amlodipine 5 mg"),
    ).toBeInTheDocument();
    expect(
      within(historyScroll).getByText("Rx: Atorvastatin 10 mg"),
    ).toBeInTheDocument();

    await user.click(
      within(historyScroll).getByRole("button", { name: /Open Patient Chart/i }),
    );
    expect(
      screen.getByRole("heading", { name: /All Hospital Patient Directory/i }),
    ).toBeInTheDocument();

    // 3. Switch to Dr. Raghavendra Rao and verify Upcoming Scheduled Appointments + Overflow Slot sync in Patient Portal
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await signInAsDoctorCredentials(user, "DOC-102", DEFAULT_DOCTOR_LOGIN.password);
    await user.click(screen.getByRole("link", { name: /Visits & Schedule/i }));

    const upcomingCard = screen.getByTestId("doctor-upcoming-schedule");
    expect(within(upcomingCard).getByText("Aarav Sharma")).toBeInTheDocument();
    expect(within(upcomingCard).getByText(/2026-12-12 • 09:45 AM/i)).toBeInTheDocument();

    // Sign out and verify Patient Portal sees Dr. Mehta's newly added 12:30 PM overflow catch-up slot
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const patientDialog = screen.getByRole("dialog");
    await user.type(
      within(patientDialog).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(patientDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(patientDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );
    const patientNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(
      within(patientNav).getByRole("link", { name: /Appointments/i }),
    );
    expect(screen.getByRole("button", { name: "12:30 PM" })).toBeEnabled();
  });
});
