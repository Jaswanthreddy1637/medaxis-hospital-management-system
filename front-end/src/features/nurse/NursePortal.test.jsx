import React from "react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import {
  DEFAULT_DOCTOR_LOGIN,
  DEFAULT_NURSE_LOGIN,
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

async function signInAsNurse(
  user,
  identifier = DEFAULT_NURSE_LOGIN.staffId,
  password = DEFAULT_NURSE_LOGIN.password,
) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(
    within(dialog).getByRole("button", { name: /Triage Nurse/i }),
  );
  await user.type(within(dialog).getByLabelText(/Email \/ Staff ID/i), identifier);
  await user.type(within(dialog).getByLabelText(/^Password$/i), password);
  await user.click(
    within(dialog).getByRole("button", { name: /Open Triage Desk/i }),
  );
}

async function signInAsNurseDirect(user) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(
    within(dialog).getByRole("button", { name: /Triage Nurse/i }),
  );
  expect(
    within(dialog).queryByRole("button", { name: /Instant Demo/i }),
  ).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(/Email \/ Staff ID/i),
    DEFAULT_NURSE_LOGIN.staffId,
  );
  await user.type(
    within(dialog).getByLabelText(/^Password$/i),
    DEFAULT_NURSE_LOGIN.password,
  );
  await user.click(
    within(dialog).getByRole("button", { name: /Open Triage Desk/i }),
  );
}

describe("Triage Nurse Portal Integration", () => {
  it("navigates to /nurse with StrictMode and BrowserRouter without bouncing to landing page", async () => {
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

    await signInAsNurseDirect(user);

    expect(window.location.pathname).toBe("/nurse");
    expect(
      screen.getByRole("heading", { name: /Triage Queue & Vitals Desk/i }),
    ).toBeInTheDocument();
  });

  it("supports direct 1-click Nurse Sign In and switching portals from Homepage", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsNurseDirect(user);

    expect(
      screen.getByRole("heading", { name: /Triage Queue & Vitals Desk/i }),
    ).toBeInTheDocument();

    // Return to Homepage while authenticated as Nurse and verify Open Triage Desk + Switch Portal
    await user.click(screen.getByRole("link", { name: /Hospital Home/i }));
    expect(
      screen.getAllByRole("button", { name: /Open Triage Desk/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("button", { name: /Switch Portal/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getAllByRole("button", { name: /Open Triage Desk/i })[0],
    );
    expect(
      screen.getByRole("heading", { name: /Triage Queue & Vitals Desk/i }),
    ).toBeInTheDocument();
  });

  it("authenticates Triage Nurse credentials and renders the Left Sidebar workspace", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsNurse(user, DEFAULT_NURSE_LOGIN.email, "WrongNursePass");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Invalid staff ID, email, or password/i,
    );

    const dialog = screen.getByRole("dialog");
    const idInput = within(dialog).getByLabelText(/Email \/ Staff ID/i);
    const passInput = within(dialog).getByLabelText(/^Password$/i);
    await user.clear(idInput);
    await user.type(idInput, DEFAULT_NURSE_LOGIN.staffId);
    await user.clear(passInput);
    await user.type(passInput, DEFAULT_NURSE_LOGIN.password);
    await user.click(
      within(dialog).getByRole("button", { name: /Open Triage Desk/i }),
    );

    expect(
      screen.getByRole("heading", { name: /Triage Queue & Vitals Desk/i }),
    ).toBeInTheDocument();
    const sidebar = screen.getByRole("complementary", {
      name: /Triage Nurse Sidebar/i,
    });
    expect(within(sidebar).getByText("Nurse Kavya Menon")).toBeInTheDocument();
    expect(within(sidebar).getByText("NUR-201")).toBeInTheDocument();
    expect(
      within(sidebar).getByTestId("sidebar-nav-badge"),
    ).toHaveTextContent("4");
    expect(
      within(sidebar).getByRole("link", { name: /Triage Queue & Vitals/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Priority & Room Routing/i }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("link", { name: /Completed Triage Log/i }),
    ).toBeInTheDocument();
  });

  it("flags abnormal vitals live, records assessment for an awaiting patient, and updates Completed Triage Log", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsNurse(user);

    // Verify Needs Doctor queue filter surfaces unassigned TRI-004 cleanly
    await user.click(screen.getByRole("tab", { name: /Needs Doctor \(1\)/i }));
    const queueList = screen.getByTestId("nurse-queue-scroll");
    expect(within(queueList).getByText("Kiran Verma")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Awaiting \(4\)/i }));
    await user.click(within(queueList).getByText("Divya Subramanian"));

    expect(within(queueList).getByText("Divya Subramanian")).toBeInTheDocument();
    expect(within(queueList).getByText(/Sulfa drugs/i)).toBeInTheDocument();
    expect(screen.getAllByText("PRIORITY PENDING").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByLabelText(/Verified Allergies/i)).toHaveValue("Sulfa drugs");

    // Verify clinical format validation catches invalid vital inputs cleanly
    const bpInput = screen.getByLabelText(/Blood Pressure \(mmHg\)/i);
    await user.type(bpInput, "invalid");
    await user.type(screen.getByLabelText(/Heart Rate \(bpm\)/i), "106");
    await user.type(screen.getByLabelText(/Temperature \(°C\)/i), "38.8");
    await user.type(screen.getByLabelText(/SpO2 \(%\)/i), "93");
    await user.type(screen.getByLabelText(/Weight \(kg\)/i), "60");
    const painInput = screen.getByLabelText(/Pain Score \(\/10\)/i);
    await user.clear(painInput);
    await user.type(painInput, "7");
    await user.click(
      screen.getByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    );
    expect(
      screen.getByText(/Enter Blood Pressure as Systolic\/Diastolic/i),
    ).toBeInTheDocument();

    await user.clear(bpInput);
    await user.type(bpInput, "146/94");

    const alertsBox = screen.getByTestId("vital-threshold-alerts");
    expect(alertsBox).toHaveTextContent(/Elevated BP \(146\/94 mmHg\)/i);
    expect(alertsBox).toHaveTextContent(/Fever \(38\.8 °C\)/i);
    expect(alertsBox).toHaveTextContent(/Low SpO2 \(93%\)/i);
    expect(alertsBox).toHaveTextContent(/Severe Pain \(7\/10\)/i);

    // Submitting without assigning clinical priority first is rejected
    await user.click(
      screen.getByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    );
    expect(
      screen.getByText(/Please assign a Triage Priority/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^URGENT$/i }));
    await user.type(
      screen.getByLabelText(/Nurse Triage Notes/i),
      "High fever with borderline hypoxia, expedite physician review.",
    );
    await user.click(
      screen.getByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    );

    expect(
      screen.getByText(/Vitals & allergy check saved for Divya Subramanian/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("sidebar-nav-badge")).toHaveTextContent("3");

    // Once saved, Divya moves out of Awaiting Triage and becomes strictly read-only locked
    const lockedPanel = screen.getByTestId("locked-triage-summary");
    expect(lockedPanel).toHaveTextContent(
      /locked for clinical audit/i,
    );
    expect(within(lockedPanel).getByText("146/94 mmHg")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    ).not.toBeInTheDocument();

    // Selecting any Cleared or In-Consultation entry is also strictly view-only
    await user.click(screen.getByRole("tab", { name: /Cleared/i }));
    await user.click(screen.getByText("Lakshmi Narayanan"));
    expect(screen.getByTestId("locked-triage-summary")).toHaveTextContent(
      /Consultation in progress with Dr\. Raghavendra Rao — initial triage sheet is read-only/i,
    );
    expect(
      screen.queryByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    ).not.toBeInTheDocument();

    // Verify new record appears inside Completed Triage Log with search, assigned doctor, scroll, and Abnormal Flags filter
    await user.click(
      screen.getByRole("link", { name: /Completed Triage Log/i }),
    );
    expect(
      screen.getByRole("heading", { name: /Shift Vitals & Triage Assessments/i }),
    ).toBeInTheDocument();
    const logContainer = screen.getByTestId("nurse-log-scroll");
    expect(logContainer).toHaveClass("st-log-scroll");
    await user.click(
      screen.getByRole("button", { name: /Abnormal Flags Only/i }),
    );
    await user.type(
      screen.getByLabelText(/Search Vitals Log/i),
      "Divya Subramanian",
    );
    expect(within(logContainer).getByText("Divya Subramanian")).toBeInTheDocument();
    expect(
      within(logContainer).getByText(
        /Assigned: Dr\. Raghavendra Rao • General & Internal Medicine/i,
      ),
    ).toBeInTheDocument();
    expect(within(logContainer).getByText("146/94 mmHg")).toBeInTheDocument();
  });

  it("locks cleared vitals while syncing new Nurse vitals and room routing updates into Patient Portals", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsNurseDirect(user);

    // Cleared patient Aarav Sharma (CARD-014) is locked view-only on Triage Desk
    await user.type(
      screen.getByLabelText(/Find Patient by Token, Name, or MRN/i),
      "CARD-014",
    );
    await user.click(screen.getByText("Aarav Sharma"));
    expect(screen.getByTestId("locked-triage-summary")).toHaveTextContent(
      /Triage cleared & routed to Dr\. Ananya Mehta/i,
    );
    expect(
      screen.queryByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    ).not.toBeInTheDocument();

    // Record vitals for awaiting patient Divya Subramanian (GEN-022) and verify updated allergies + vitals
    await user.clear(
      screen.getByLabelText(/Find Patient by Token, Name, or MRN/i),
    );
    await user.click(screen.getByText("Divya Subramanian"));
    await user.type(screen.getByLabelText(/Blood Pressure \(mmHg\)/i), "136/86");
    await user.type(screen.getByLabelText(/Heart Rate \(bpm\)/i), "96");
    await user.type(screen.getByLabelText(/Temperature \(°C\)/i), "38.2");
    await user.type(screen.getByLabelText(/SpO2 \(%\)/i), "98");
    await user.type(screen.getByLabelText(/Weight \(kg\)/i), "59");
    const allergiesInput = screen.getByLabelText(/Verified Allergies/i);
    await user.clear(allergiesInput);
    await user.type(allergiesInput, "Sulfa drugs, Ibuprofen");
    await user.click(screen.getByRole("button", { name: /^URGENT$/i }));
    await user.click(
      screen.getByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    );

    // Switch to Priority & Room Routing: verify IN_CONSULTATION is locked, while CARD-014 can escalate to EMERGENCY
    await user.click(
      screen.getByRole("link", { name: /Priority & Room Routing/i }),
    );
    expect(
      screen.getByRole("button", { name: /Unassigned Triage \(1\)/i }),
    ).toBeInTheDocument();
    const inConsultCard = screen
      .getByText("Lakshmi Narayanan")
      .closest("article");
    expect(
      within(inConsultCard).getByText(/In Consultation — Routing Locked/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Cardiology & Heart Care/i }),
    );
    const sureshCard = screen.getByText("Suresh Nair").closest("article");
    expect(
      within(sureshCard).getByText(/Emergency Priority Active/i),
    ).toBeInTheDocument();
    expect(
      within(sureshCard).queryByRole("button"),
    ).not.toBeInTheDocument();

    let aaravCard = screen.getByText("Aarav Sharma").closest("article");
    await user.click(
      within(aaravCard).getByRole("button", { name: /Mark Next for Doctor/i }),
    );
    aaravCard = screen.getByText("Aarav Sharma").closest("article");
    expect(within(aaravCard).getByText(/✓ Next for Doctor/i)).toBeInTheDocument();
    expect(
      within(aaravCard).queryByRole("button", { name: /Mark Next for Doctor/i }),
    ).not.toBeInTheDocument();

    await user.click(
      within(aaravCard).getByRole("button", { name: /Escalate Emergency/i }),
    );
    expect(
      screen.getByText(/Updated Aarav Sharma \(CARD-014\) to EMERGENCY/i),
    ).toBeInTheDocument();
    aaravCard = screen.getByText("Aarav Sharma").closest("article");
    expect(
      within(aaravCard).getByText(/Emergency Priority Active/i),
    ).toBeInTheDocument();
    expect(within(aaravCard).queryByRole("button")).not.toBeInTheDocument();

    // Sign out as Nurse and log into Divya's Patient Portal to verify synced Nurse vitals & allergies
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const divyaDialog = screen.getByRole("dialog");
    await user.type(
      within(divyaDialog).getByLabelText(/Email, Phone, or MRN/i),
      "divya.s@example.com",
    );
    await user.type(
      within(divyaDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(divyaDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );
    expect(
      screen.getByRole("heading", { name: /Welcome back, Divya Subramanian/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sulfa drugs, Ibuprofen")).toBeInTheDocument();
    expect(screen.getByText("136/86 mmHg")).toBeInTheDocument();
    expect(screen.getByText("URGENT")).toBeInTheDocument();

    // Sign out and log in as Aarav Sharma to verify synced EMERGENCY priority from Room Routing
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const aaravDialog = screen.getByRole("dialog");
    await user.type(
      within(aaravDialog).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(aaravDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(aaravDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );

    expect(
      screen.getByRole("heading", { name: /Welcome back, Aarav Sharma/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("EMERGENCY")).toBeInTheDocument();
  });

  it("lets patients unsure of specialist book a General Triage slot, lets Nurse assign a Doctor after vitals, and updates Patient Appointments", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    // 1. Patient signs in and books General Triage ("Not Sure? Nurse Assigns Doctor")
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

    const nav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(nav).getByRole("link", { name: /Appointments/i }));

    await user.click(
      screen.getByRole("tab", { name: /Not Sure\? Nurse Assigns Doctor/i }),
    );
    await user.click(screen.getByRole("button", { name: "11:30 AM" }));
    await user.type(
      screen.getByLabelText(/Describe Pain \/ Symptoms/i),
      "Unexplained tightness near left chest and shoulder",
    );
    await user.click(
      screen.getByRole("button", { name: /Confirm Appointment \(11:30 AM\)/i }),
    );

    expect(
      screen.getByText(/Booked General Triage slot/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Triage Nurse Will Assign")).toBeInTheDocument();
    expect(screen.getByText("Awaiting Triage Assignment")).toBeInTheDocument();

    // 2. Sign out and sign in as Triage Nurse
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await signInAsNurseDirect(user);

    await user.click(
      screen.getByRole("tab", { name: /Needs Doctor \(2\)/i }),
    );
    const queueList = screen.getByTestId("nurse-queue-scroll");
    const aaravTriageCard = within(queueList)
      .getByText(/Unexplained tightness near left chest and shoulder/i)
      .closest("button");
    expect(
      within(aaravTriageCard).getByText("Needs Doctor Assignment"),
    ).toBeInTheDocument();
    await user.click(aaravTriageCard);

    await user.type(screen.getByLabelText(/Blood Pressure \(mmHg\)/i), "150/94");
    await user.type(screen.getByLabelText(/Heart Rate \(bpm\)/i), "98");
    await user.type(screen.getByLabelText(/Temperature \(°C\)/i), "37.1");
    await user.type(screen.getByLabelText(/SpO2 \(%\)/i), "95");
    await user.type(screen.getByLabelText(/Weight \(kg\)/i), "72");
    await user.selectOptions(
      screen.getByLabelText(/Assign Department/i),
      "cardiology",
    );
    await user.selectOptions(
      screen.getByLabelText(/Assign Specialist Doctor/i),
      "doc-mehta",
    );
    await user.click(screen.getByRole("button", { name: /^URGENT$/i }));
    await user.click(
      screen.getByRole("button", { name: /Save Vitals & Route to Doctor/i }),
    );

    expect(
      screen.getByText(
        /routed to Dr\. Ananya Mehta \(Cardiology & Heart Care\) as URGENT/i,
      ),
    ).toBeInTheDocument();

    // Also verify one "Next for Doctor" per room exclusivity inside Room 204
    await user.click(
      screen.getByRole("link", { name: /Priority & Room Routing/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /Cardiology & Heart Care/i }),
    );
    const assignedAaravRouting = screen
      .getByText(/Triage Vitals Logged • Urgent/i)
      .closest("article");
    await user.click(
      within(assignedAaravRouting).getByRole("button", {
        name: /Mark Next for Doctor/i,
      }),
    );
    expect(screen.getAllByText(/✓ Next for Doctor/i)).toHaveLength(1);

    // 3. Sign back in as Aarav Sharma and verify assigned specialist & updated ₹800 fee appear in Upcoming Appointments
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const verifyDialog = screen.getByRole("dialog");
    await user.type(
      within(verifyDialog).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(verifyDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(verifyDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );

    const verifyNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(
      within(verifyNav).getByRole("link", { name: /Appointments/i }),
    );

    expect(
      screen.queryByText("Awaiting Triage Assignment"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Unexplained tightness near left chest and shoulder/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Fee Due (₹800)")).toBeInTheDocument();
  });

  it("lets Triage Nurse review completed lab reports, check live Doctor availability, and route a Post-Lab Review back to Doctor without extra fee", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsNurseDirect(user);

    await user.click(
      screen.getByRole("link", { name: /Post-Lab Return Desk/i }),
    );
    expect(
      screen.getByRole("heading", {
        name: /Post-Lab Return & Doctor Availability/i,
      }),
    ).toBeInTheDocument();

    const returnList = screen.getByTestId("nurse-return-list");
    expect(within(returnList).getByText("Meenakshi Iyer")).toBeInTheDocument();
    await user.click(within(returnList).getByText("Harish Menon"));

    expect(
      screen.getByText(/Latest Lab: Fasting Lipid Profile & HbA1c/i),
    ).toBeInTheDocument();
    expect(screen.getByText("148 mg/dL")).toBeInTheDocument();

    const availGrid = screen.getByTestId("nurse-doctor-availability");
    const mehtaCard = within(availGrid)
      .getByText("Dr. Ananya Mehta")
      .closest("button");
    expect(within(mehtaCard).getByText("2 waiting")).toBeInTheDocument();
    expect(within(mehtaCard).getByText("Ordering Doctor")).toBeInTheDocument();

    const raoCard = within(availGrid)
      .getByText("Dr. Raghavendra Rao")
      .closest("button");
    expect(within(raoCard).getByText("In Consultation")).toBeInTheDocument();

    const kulkarniCard = within(availGrid)
      .getByText("Dr. Sneha Kulkarni")
      .closest("button");
    expect(within(kulkarniCard).getByText("Available Now")).toBeInTheDocument();

    // Route Harish Menon to Ordering Doctor (Dr. Ananya Mehta) as FOLLOW_UP
    await user.click(mehtaCard);
    await user.click(screen.getByRole("button", { name: /^FOLLOW UP$/i }));
    await user.click(
      screen.getByRole("button", { name: /Send Patient to Doctor Queue/i }),
    );

    expect(
      screen.getByText(
        /Sent Harish Menon \(CARD-015, ₹0 Post-Lab Review\) directly to Dr\. Ananya Mehta \(Room 204\) as FOLLOW_UP/i,
      ),
    ).toBeInTheDocument();

    // Sign out and verify Harish Menon's Patient Portal shows live Post-Lab Review queue without any new unpaid charge
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const patientDialog = screen.getByRole("dialog");
    await user.type(
      within(patientDialog).getByLabelText(/Email, Phone, or MRN/i),
      "harish.menon@example.com",
    );
    await user.type(
      within(patientDialog).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(patientDialog).getByRole("button", { name: /Sign In as Patient/i }),
    );

    expect(
      screen.getByText(/Post-Lab Review • Ready for Dr\. Ananya Mehta/i),
    ).toBeInTheDocument();

    // Sign out and log into Dr. Ananya Mehta's Doctor Workspace to verify Harish Menon appears ready for consult
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const docDialog = screen.getByRole("dialog");
    await user.click(
      within(docDialog).getByRole("button", { name: /^Doctor$/i }),
    );
    await user.type(
      within(docDialog).getByLabelText(/Email \/ Staff ID/i),
      DEFAULT_DOCTOR_LOGIN.staffId,
    );
    await user.type(
      within(docDialog).getByLabelText(/^Password$/i),
      DEFAULT_DOCTOR_LOGIN.password,
    );
    await user.click(
      within(docDialog).getByRole("button", {
        name: /Open Doctor Workspace/i,
      }),
    );

    const docQueue = screen.getByTestId("doctor-queue-scroll");
    expect(within(docQueue).getByText("Harish Menon")).toBeInTheDocument();
    expect(within(docQueue).getByText("CARD-015")).toBeInTheDocument();
  });
});
