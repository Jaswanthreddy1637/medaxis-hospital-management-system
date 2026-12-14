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
  DEFAULT_RECEPTIONIST_LOGIN,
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

async function signInAsReceptionistDirect(user) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(
    within(dialog).getByRole("button", { name: /^Receptionist$/i }),
  );
  expect(
    within(dialog).queryByRole("button", { name: /Instant Demo/i }),
  ).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(/Email \/ Staff ID/i),
    DEFAULT_RECEPTIONIST_LOGIN.staffId,
  );
  await user.type(
    within(dialog).getByLabelText(/^Password$/i),
    DEFAULT_RECEPTIONIST_LOGIN.password,
  );
  await user.click(
    within(dialog).getByRole("button", {
      name: /Open Front Desk/i,
    }),
  );
}

describe("Front Desk Receptionist Integration", () => {
  it("navigates cleanly to /receptionist via StrictMode and displays all 5 sidebar tabs", async () => {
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

    await signInAsReceptionistDirect(user);

    expect(window.location.pathname).toBe("/receptionist");
    expect(
      screen.getByRole("heading", {
        name: /Check-In Desk & Scheduled Arrivals/i,
      }),
    ).toBeInTheDocument();

    const sidebar = screen.getByRole("complementary", {
      name: /Receptionist Sidebar/i,
    });
    expect(within(sidebar).getByText("Priya Desai")).toBeInTheDocument();
    expect(within(sidebar).getByText("REC-301")).toBeInTheDocument();
    expect(within(sidebar).getByTestId("sidebar-nav-badge")).toHaveTextContent(
      "1",
    );

    const navLinks = within(sidebar)
      .getByRole("navigation", { name: /Front Desk & Billing menu/i })
      .querySelectorAll("a.staff-nav-link");
    expect(navLinks).toHaveLength(5);

    await user.click(
      within(sidebar).getByRole("link", { name: /Hospital Home/i }),
    );
    expect(
      screen.getAllByRole("button", { name: /Open Front Desk/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("button", { name: /Switch Portal/i }),
    ).toBeInTheDocument();
  });

  it("authenticates Receptionist credentials, reschedules & checks in a scheduled arrival, and routes it to Triage Nurse", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: /^Receptionist$/i }),
    );
    await user.type(
      within(dialog).getByLabelText(/Email \/ Staff ID/i),
      DEFAULT_RECEPTIONIST_LOGIN.staffId,
    );
    await user.type(within(dialog).getByLabelText(/^Password$/i), "WrongPass");
    await user.click(
      within(dialog).getByRole("button", { name: /Open Front Desk/i }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Invalid staff ID, email, or password/i,
    );

    const passInput = within(dialog).getByLabelText(/^Password$/i);
    await user.clear(passInput);
    await user.type(passInput, DEFAULT_RECEPTIONIST_LOGIN.password);
    await user.click(
      within(dialog).getByRole("button", { name: /Open Front Desk/i }),
    );

    const checkinList = screen.getByTestId("rec-checkin-list");
    expect(within(checkinList).getByText("Aarav Sharma")).toBeInTheDocument();

    // Reschedule scheduled visit to 10:45 AM then check in to issue GEN-023
    await user.click(
      within(checkinList).getByRole("button", { name: /^Reschedule$/i }),
    );
    await user.click(
      within(checkinList).getByRole("button", { name: "10:45 AM" }),
    );
    expect(
      screen.getByText(/Rescheduled Aarav Sharma \(Dr\. Raghavendra Rao\) to 10:45 AM/i),
    ).toBeInTheDocument();

    await user.click(
      within(checkinList).getByRole("button", {
        name: /Check In & Issue Token/i,
      }),
    );
    expect(
      screen.getByText(/Checked in Aarav Sharma — Issued OPD Token GEN-023/i),
    ).toBeInTheDocument();

    // Sign out and sign in as Triage Nurse to confirm GEN-023 appears in Awaiting Triage
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const nurseDialog = screen.getByRole("dialog");
    await user.click(
      within(nurseDialog).getByRole("button", { name: /Triage Nurse/i }),
    );
    await user.type(
      within(nurseDialog).getByLabelText(/Email \/ Staff ID/i),
      DEFAULT_NURSE_LOGIN.staffId,
    );
    await user.type(
      within(nurseDialog).getByLabelText(/^Password$/i),
      DEFAULT_NURSE_LOGIN.password,
    );
    await user.click(
      within(nurseDialog).getByRole("button", { name: /Open Triage Desk/i }),
    );

    const nurseQueue = screen.getByTestId("nurse-queue-scroll");
    expect(within(nurseQueue).getByText("GEN-023")).toBeInTheDocument();
  });

  it("registers new walk-in MRNs with duplicate checks and routes Returning General Triage walk-ins to Nurse", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsReceptionistDirect(user);
    await user.click(
      screen.getByRole("link", { name: /Walk-In Registration/i }),
    );

    await user.type(screen.getByLabelText(/Full Name \*/i), "Kavita Reddy");
    await user.type(
      screen.getByLabelText(/Phone Number \*/i),
      "+91 98455 12345",
    );
    await user.type(screen.getByLabelText(/Date of Birth \*/i), "1991-09-14");
    await user.type(screen.getByLabelText(/Known Allergies/i), "Penicillin");
    await user.type(
      screen.getByLabelText(/Presenting Symptoms/i),
      "Acute migraine & dizziness",
    );
    await user.click(
      screen.getByRole("button", {
        name: /Register Walk-In & Issue Queue Token/i,
      }),
    );

    expect(
      screen.getByText(/Walk-in registered & checked in: Kavita Reddy \(MRN-2026-/i),
    ).toBeInTheDocument();

    // Prevent accidental duplicate walk-in creation using existing phone
    await user.type(screen.getByLabelText(/Full Name \*/i), "Duplicate Test");
    await user.type(
      screen.getByLabelText(/Phone Number \*/i),
      "+91 98455 12345",
    );
    await user.type(screen.getByLabelText(/Date of Birth \*/i), "1991-09-14");
    await user.click(
      screen.getByRole("button", {
        name: /Register Walk-In & Issue Queue Token/i,
      }),
    );
    expect(
      screen.getByText(/Existing record found for Kavita Reddy/i),
    ).toBeInTheDocument();

    // Switch to Returning Registered Patient -> General Triage Walk-In
    await user.click(
      screen.getByRole("tab", { name: /Returning Registered Patient/i }),
    );
    await user.selectOptions(
      screen.getByLabelText(/Select Registered Patient/i),
      DEFAULT_PATIENT_LOGIN.mrn,
    );
    await user.click(
      screen.getByRole("button", { name: /Unsure — Nurse Triage Assigns/i }),
    );
    await user.type(
      screen.getByLabelText(/Presenting Symptoms/i),
      "Mild seasonal fever walk-in",
    );
    await user.click(
      screen.getByRole("button", {
        name: /Register Walk-In & Issue Queue Token/i,
      }),
    );
    expect(
      screen.getByText(/Walk-in registered & checked in: Aarav Sharma .* Token TRI-/i),
    ).toBeInTheDocument();
  });

  it("collects lab counter bills, prints receipts, updates patient profiles, and syncs to Patient Portal", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsReceptionistDirect(user);

    // 1. Settle Aarav Sharma's unpaid LAB invoice (INV-2026-884) & verify receipt print dialog
    await user.click(
      screen.getByRole("link", { name: /Fee Counter & Billing/i }),
    );
    const billingList = screen.getByTestId("reception-billing-list");
    expect(within(billingList).getByText("INV-2026-884")).toBeInTheDocument();
    await user.click(
      within(billingList).getByRole("button", { name: /Collect ₹950/i }),
    );
    expect(
      screen.getByText(
        /Settled INV-2026-884 for Aarav Sharma — ₹950 via UPI\. Diagnostic Lab order unlocked for sample collection\./i,
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Settled Receipts/i }));
    await user.click(
      within(screen.getByTestId("reception-billing-list")).getAllByRole(
        "button",
        { name: /Print Official Receipt/i },
      )[0],
    );
    const receiptDialog = screen.getByRole("dialog");
    expect(within(receiptDialog).getByText("INV-2026-884")).toBeInTheDocument();
    await user.click(
      within(receiptDialog).getByRole("button", {
        name: /Close print preview/i,
      }),
    );

    // 2. Edit Aarav Sharma's registered phone number in Patient Profiles & visit Doctor Slots
    await user.click(screen.getByRole("link", { name: /Patient Profiles/i }));
    const phoneInput = screen.getByLabelText(/Phone Number \*/i);
    await user.clear(phoneInput);
    await user.type(phoneInput, "+91 98765 99999");
    await user.click(
      screen.getByRole("button", { name: /Save Patient Record/i }),
    );
    expect(
      screen.getByText(/Updated registered profile for Aarav Sharma/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: /Doctor Slots & Rooms/i }),
    );
    expect(screen.getByText("Dr. Ananya Mehta")).toBeInTheDocument();
    expect(screen.getByText("Room 204")).toBeInTheDocument();

    // 3. Sign in as Aarav Sharma to verify lab unlock, paid receipt, & updated phone synced to Patient Portal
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
      within(patientNav).getByRole("link", { name: /History & Labs/i }),
    );
    const labRow = screen
      .getByText("Fasting Lipid Profile & HbA1c")
      .closest(".pt-item-row");
    expect(within(labRow).getByText("READY FOR SAMPLE")).toBeInTheDocument();

    await user.click(within(patientNav).getByRole("link", { name: /Profile/i }));
    expect(screen.getByLabelText(/Phone Number/i)).toHaveValue(
      "+91 98765 99999",
    );
  });

  it("displays read-only Doctor delay status in Reception, transfers queued patients to on-time colleagues, and lets Patients switch delayed appointments", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    // 1. Dr. Raghavendra Rao (DOC-102) sets a +30m room delay on his own Doctor Workspace
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const docDialog = screen.getByRole("dialog");
    await user.click(
      within(docDialog).getByRole("button", { name: /^Doctor$/i }),
    );
    await user.type(
      within(docDialog).getByLabelText(/Email \/ Staff ID/i),
      "DOC-102",
    );
    await user.type(
      within(docDialog).getByLabelText(/^Password$/i),
      DEFAULT_DOCTOR_LOGIN.password,
    );
    await user.click(
      within(docDialog).getByRole("button", { name: /Open Doctor Workspace/i }),
    );
    const raoDelayBar = screen.getByTestId("delay-controls-doc-rao");
    await user.click(
      within(raoDelayBar).getByRole("button", { name: /\+30m Delay/i }),
    );
    expect(within(raoDelayBar).getByText("Delayed +30m")).toBeInTheDocument();

    // 2. Front Desk sees the delay status strictly read-only in Doctor Slots & Rooms (cannot edit slots or delays)
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await signInAsReceptionistDirect(user);

    await user.click(
      screen.getByRole("link", { name: /Doctor Slots & Rooms/i }),
    );
    const slotsGrid = screen.getByTestId("reception-doctor-slots-grid");
    const raoSlotsCard = within(slotsGrid)
      .getByText("Dr. Raghavendra Rao")
      .closest("article");
    expect(within(raoSlotsCard).getByText("Delayed +30m")).toBeInTheDocument();
    expect(
      within(raoSlotsCard).queryByRole("button"),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: /Check-In & Arrivals/i }),
    );
    const checkinList = screen.getByTestId("rec-checkin-list");
    expect(checkinList).toHaveTextContent(/Running \+30m late • Target ~10:15 AM/i);

    const gen22Card = screen.getByText("GEN-022").closest("div").parentElement.parentElement;
    expect(within(gen22Card).getByText("+30m Room Delay")).toBeInTheDocument();
    await user.click(
      within(gen22Card).getByRole("button", { name: /Transfer Doctor/i }),
    );
    await user.selectOptions(
      screen.getByLabelText(/Transfer doctor for GEN-022/i),
      "doc-kulkarni",
    );
    await user.click(
      within(gen22Card).getByRole("button", { name: /Confirm Transfer/i }),
    );
    expect(
      screen.getByText(
        /Transferred Divya Subramanian \(GEN-022\) to Dr\. Sneha Kulkarni \(Room 212\)/i,
      ),
    ).toBeInTheDocument();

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

    expect(screen.getByRole("note")).toHaveTextContent(
      /Doctor running \+30m late • Adjusted target ~10:15 AM/i,
    );

    const patientNav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(
      within(patientNav).getByRole("link", { name: /Appointments/i }),
    );
    const upcomingScroll = screen.getByTestId("upcoming-appointments-scroll");
    const raoAptRow = within(upcomingScroll)
      .getByText("Dr. Raghavendra Rao")
      .closest(".pt-item-row");
    expect(raoAptRow).toHaveTextContent(
      /Dr\. Raghavendra Rao is running \+30m late/i,
    );

    await user.click(
      within(raoAptRow).getByRole("button", {
        name: /Switch to Available Doctor/i,
      }),
    );
    await user.selectOptions(
      within(raoAptRow).getByLabelText(/Select available specialist/i),
      "doc-kapoor",
    );
    await user.click(within(raoAptRow).getByRole("button", { name: "11:00 AM" }));
    expect(
      screen.getByText(/Switched visit to Dr\. Vikram Kapoor \(Room 118\) at 11:00 AM/i),
    ).toBeInTheDocument();
  });

  it("bundles multi-lab orders into one invoice and collects all pending desk tests together for a patient", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    // 1. Doctor orders 2 lab tests (CBC ₹450 + TSH ₹600 = ₹1050 bundled) for Aarav Sharma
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

    await user.click(
      screen.getByRole("link", { name: /Active Consultation/i }),
    );
    await user.click(screen.getByRole("button", { name: /CARD-014/i }));
    await user.type(
      screen.getByLabelText(/Primary Clinical Diagnosis/i),
      "Combined Cardiac & Thyroid Lab Panel Workup",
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

    // 2. Reception settles Aarav Sharma's combined unpaid counter bills (₹950 existing Lipid + ₹1050 bundled labs = ₹2000) in one click
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await signInAsReceptionistDirect(user);
    await user.click(
      screen.getByRole("link", { name: /Fee Counter & Billing/i }),
    );

    const billingList = screen.getByTestId("reception-billing-list");
    expect(within(billingList).getByText("₹1050")).toBeInTheDocument();
    expect(
      within(billingList).getByText(/Diagnostic Lab Panel \(Complete Blood Count/i),
    ).toBeInTheDocument();

    const combinedBox = screen.getByTestId("reception-combined-checkout");
    await user.selectOptions(
      within(combinedBox).getByLabelText(/Combined method for Aarav Sharma/i),
      "Cash",
    );
    await user.click(
      within(combinedBox).getByRole("button", {
        name: /Collect All ₹2000 Together/i,
      }),
    );

    expect(
      screen.getByText(
        /Settled all 2 pending counter bill\(s\) for Aarav Sharma — ₹2000 total via Cash\. 3 lab test\(s\) unlocked for sample collection\./i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("reception-combined-checkout"),
    ).not.toBeInTheDocument();

    // 3. Sign in as Aarav Sharma to verify all 3 lab orders now show READY FOR SAMPLE together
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
      within(patientNav).getByRole("link", { name: /History & Labs/i }),
    );
    const labScroll = screen.getByTestId("lab-reports-scroll");
    expect(
      within(labScroll).getAllByText("READY FOR SAMPLE").length,
    ).toBe(3);
  });

  it("prints queue token slips, schedules future phone/desk visits, marks no-show, and shows payment tally & profile billing summary", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInAsReceptionistDirect(user);

    // 1. Patient Profiles shows live Counter Due balance, Emergency clearance, and Booking count
    await user.click(screen.getByRole("link", { name: /Patient Profiles/i }));
    const profileBillingBox = screen.getByTestId("rec-patient-billing-summary");
    expect(within(profileBillingBox).getByText("Counter Due: ₹950 (1)")).toBeInTheDocument();
    expect(within(profileBillingBox).getByText("Clearance: Active")).toBeInTheDocument();
    expect(within(profileBillingBox).getByText("Bookings: 2/3")).toBeInTheDocument();

    // 2. Book a future scheduled visit for Aarav Sharma (Returning Patient) from Walk-In & Bookings -> Schedule Future Slot
    await user.click(screen.getByRole("link", { name: /Walk-In Registration/i }));
    await user.click(
      screen.getByRole("tab", { name: /Returning Registered Patient/i }),
    );
    await user.selectOptions(
      screen.getByLabelText(/Select Registered Patient/i),
      DEFAULT_PATIENT_LOGIN.mrn,
    );
    await user.click(
      screen.getByRole("button", { name: /Schedule Future Slot \(Phone \/ Desk\)/i }),
    );
    await user.selectOptions(screen.getByLabelText("Select Doctor"), "doc-kapoor");
    await user.type(
      screen.getByLabelText(/Presenting Symptoms/i),
      "Knee follow-up booked via desk phone",
    );
    await user.click(
      screen.getByRole("button", { name: /Schedule Future Visit \(11:00 AM\)/i }),
    );
    expect(
      screen.getByText(/Booked scheduled appointment for Aarav Sharma .* Dr\. Vikram Kapoor on 2026-12-10 at 11:00 AM/i),
    ).toBeInTheDocument();

    // 3. Also test printable Queue Token Slip on Walk-In -> Print Token Slip dialog
    await user.click(
      screen.getByRole("button", { name: /Check In Now \(Walk-In Token\)/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /Unsure — Nurse Triage Assigns/i }),
    );
    await user.type(
      screen.getByLabelText(/Presenting Symptoms/i),
      "Quick walk-in headache check",
    );
    await user.click(
      screen.getByRole("button", { name: /Register Walk-In & Issue Queue Token/i }),
    );
    await user.click(screen.getByRole("button", { name: /Print Token Slip/i }));
    const slipDialog = screen.getByRole("dialog");
    expect(within(slipDialog).getByText("OPD Queue Token")).toBeInTheDocument();
    expect(within(slipDialog).getByText("Triage Desk A")).toBeInTheDocument();
    await user.click(
      within(slipDialog).getByRole("button", { name: /Close print preview/i }),
    );

    // 4. Mark the Dr. Vikram Kapoor phone booking as No-Show in Check-In & Arrivals and verify shift tally in Billing
    await user.click(
      screen.getByRole("link", { name: /Check-In & Arrivals/i }),
    );
    const kapoorRow = screen
      .getByText("Knee follow-up booked via desk phone")
      .closest("article");
    await user.click(
      within(kapoorRow).getByRole("button", { name: /Mark No-Show/i }),
    );
    expect(
      screen.getByText(/Marked No-Show for Aarav Sharma \(2026-12-10 11:00 AM\)\. Slot released\./i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: /Fee Counter & Billing/i }),
    );
    expect(screen.getByTestId("reception-method-tally")).toHaveTextContent(
      /UPI ₹800 • Cash ₹950 • Card ₹0/i,
    );
  });
});
