import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import { DEFAULT_PATIENT_LOGIN } from "../shared/hospitalSessionHelpers.js";
import PastAppointmentsPanel from "./components/PastAppointmentsPanel.jsx";

function renderApp(initialEntries = ["/"]) {
  return render(
    <HospitalSessionProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <App />
      </MemoryRouter>
    </HospitalSessionProvider>,
  );
}

async function signInViaMainPatientForm(
  user,
  identifier = DEFAULT_PATIENT_LOGIN.email,
  password = DEFAULT_PATIENT_LOGIN.password,
) {
  const dialog = screen.getByRole("dialog");
  await user.type(
    within(dialog).getByLabelText(/Email, Phone, or MRN/i),
    identifier,
  );
  await user.type(within(dialog).getByLabelText(/^Password$/i), password);
  await user.click(
    within(dialog).getByRole("button", { name: /Sign In as Patient/i }),
  );
}

describe("Patient Portal Integration", () => {
  it("signs in through main patient credentials (without demo shortcut) and lands on Overview", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const dialog = screen.getByRole("dialog");

    expect(
      within(dialog).queryByRole("button", {
        name: /Instant Demo Patient Sign In/i,
      }),
    ).not.toBeInTheDocument();

    await signInViaMainPatientForm(user);

    expect(
      screen.getByRole("heading", { name: /Welcome back, Aarav Sharma/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("CARD-014")).toBeInTheDocument();
    expect(screen.getByText("MRN-2026-0418")).toBeInTheDocument();
    expect(screen.getByText("Active Medications Schedule")).toBeInTheDocument();
    expect(screen.getByText("Amlodipine 5 mg")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Open Visit Summary/i }),
    ).toHaveAttribute("href", "/patient/appointments/apt-094");
  });

  it("rejects invalid credentials and accepts MRN login via the main Sign In modal", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const dialog = screen.getByRole("dialog");

    await signInViaMainPatientForm(
      user,
      DEFAULT_PATIENT_LOGIN.email,
      "WrongPass999",
    );

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      /Invalid email, phone\/MRN, or password/i,
    );
    expect(
      screen.queryByRole("heading", { name: /Welcome back/i }),
    ).not.toBeInTheDocument();

    const idInput = within(dialog).getByLabelText(/Email, Phone, or MRN/i);
    const passInput = within(dialog).getByLabelText(/^Password$/i);
    await user.clear(idInput);
    await user.type(idInput, DEFAULT_PATIENT_LOGIN.mrn);
    await user.clear(passInput);
    await user.type(passInput, DEFAULT_PATIENT_LOGIN.password);
    await user.click(
      within(dialog).getByRole("button", { name: /Sign In as Patient/i }),
    );

    expect(
      screen.getByRole("heading", { name: /Welcome back, Aarav Sharma/i }),
    ).toBeInTheDocument();
  });

  it("registers a new patient with isolated data, navigates directly on homepage slot click while signed in, and persists across re-login", async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Register$/i }));
    const dialog = screen.getByRole("dialog");

    await user.type(
      within(dialog).getByLabelText(/Full Name/i),
      "Meera Krishnan",
    );
    await user.type(
      within(dialog).getByLabelText(/Phone Number/i),
      "+91 98400 77889",
    );
    fireEvent.change(within(dialog).getByLabelText(/Date of Birth/i), {
      target: { value: "1991-04-22" },
    });
    await user.selectOptions(within(dialog).getByLabelText(/Gender/i), "Female");
    await user.selectOptions(
      within(dialog).getByLabelText(/Blood Group/i),
      "A+",
    );
    await user.type(
      within(dialog).getByLabelText(/Email Address/i),
      "meera.k@example.com",
    );
    await user.type(
      within(dialog).getByLabelText(/Create Password/i),
      "CarePass#9",
    );
    await user.click(
      within(dialog).getByRole("button", { name: /Create Patient Account/i }),
    );

    expect(
      screen.getByRole("heading", { name: /Welcome back, Meera Krishnan/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Aarav Sharma")).not.toBeInTheDocument();
    expect(screen.queryByText("CARD-014")).not.toBeInTheDocument();
    expect(screen.getByText(/No visits scheduled/i)).toBeInTheDocument();

    // Simulate returning to HomePage in a persisted authenticated session
    unmount();
    renderApp(["/"]);
    expect(
      screen.getAllByRole("button", { name: /Open Patient Portal/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.queryByRole("button", { name: /^Sign In$/i }),
    ).not.toBeInTheDocument();

    // Clicking an open doctor slot while already signed in bypasses the modal straight to Appointments
    await user.click(screen.getByRole("tab", { name: /Doctor Slots/i }));
    await user.click(screen.getByRole("button", { name: "10:30 AM" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Book & Manage Appointments/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Confirm Appointment \(10:30 AM\)/i }),
    );
    expect(screen.getByText(/Booked Dr\. Ananya Mehta/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Upcoming Appointments \(1\)/i }),
    ).toBeInTheDocument();

    // Sign out and sign back in using the newly registered account
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    expect(
      screen.getByRole("button", { name: /^Sign In$/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    await signInViaMainPatientForm(user, "meera.k@example.com", "CarePass#9");

    expect(
      screen.getByRole("heading", { name: /Welcome back, Meera Krishnan/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Next on 2026-12-09")).toBeInTheDocument();
  });

  it("navigates to Appointments when clicking a doctor slot before sign-in and prevents double-booking", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("tab", { name: /Doctor Slots/i }));
    await user.click(screen.getByRole("button", { name: "10:30 AM" }));
    await signInViaMainPatientForm(user);

    expect(
      screen.getByRole("heading", { name: /Book & Manage Appointments/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Confirm Appointment \(10:30 AM\)/i }),
    );
    expect(screen.getByText(/Booked Dr\. Ananya Mehta/i)).toBeInTheDocument();

    // 10:30 AM slot on 2026-12-09 for Dr. Ananya Mehta is now disabled to prevent double booking
    expect(screen.getByRole("button", { name: "10:30 AM" })).toBeDisabled();
  });

  it("displays unpaid invoices for Reception Desk / Pharmacy counter settlement and prints paid receipts and lab reports", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    await signInViaMainPatientForm(user);

    await user.click(screen.getByRole("link", { name: /Billing/i }));
    expect(
      screen.getByRole("heading", { name: /Billing & Invoices/i }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: /Pay Online Now/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Pay at Reception Desk")).toBeInTheDocument();
    expect(
      screen.getByTestId("billing-invoices-scroll"),
    ).toHaveClass("pt-billing-scroll");
    expect(screen.getByText(/Paid via UPI/i)).toBeInTheDocument();

    // Filter Unpaid & Paid tabs cleanly
    await user.click(screen.getByRole("tab", { name: /Unpaid \(1\)/i }));
    expect(screen.getByText("INV-2026-884")).toBeInTheDocument();
    expect(screen.queryByText("INV-2026-883")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Paid \(3\)/i }));
    expect(screen.getByText("INV-2026-883")).toBeInTheDocument();
    expect(screen.queryByText("INV-2026-884")).not.toBeInTheDocument();

    // Open printable receipt for an already-settled counter invoice
    const receiptButtons = screen.getAllByRole("button", {
      name: /Print Receipt/i,
    });
    await user.click(receiptButtons[0]);
    const receiptDialog = screen.getByRole("dialog");
    expect(
      within(receiptDialog).getByText(/Payment Receipt — INV-2026-883/i),
    ).toBeInTheDocument();
    await user.click(
      within(receiptDialog).getByRole("button", { name: /Close print preview/i }),
    );

    await user.click(screen.getByRole("link", { name: /History & Labs/i }));
    expect(screen.getByText("AWAITING PAYMENT")).toBeInTheDocument();
    const labContainer = screen.getByTestId("lab-reports-scroll");
    expect(labContainer).toHaveClass("pt-lab-scroll");
    expect(labContainer.textContent.indexOf("Fasting Lipid Profile & HbA1c")).toBeLessThan(
      labContainer.textContent.indexOf("Complete Blood Count (CBC)"),
    );
    expect(
      screen.getByTestId("vitals-history-scroll"),
    ).toHaveClass("pt-records-scroll");
    expect(
      screen.getByTestId("doctor-summaries-scroll"),
    ).toHaveClass("pt-records-scroll");
    expect(
      screen.getByRole("link", { name: /Pay ₹950 at Reception/i }),
    ).toHaveAttribute("href", "/patient/billing");

    // Open printable paper report for completed CBC lab
    await user.click(
      screen.getByRole("button", { name: /View & Print Paper Report/i }),
    );
    const printDialog = screen.getByRole("dialog");
    expect(
      within(printDialog).getByText(/Lab Report — Complete Blood Count/i),
    ).toBeInTheDocument();
  });

  it("requests a direct pharmacy refill and updates refills remaining", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    await signInViaMainPatientForm(user);

    const nav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(nav).getByRole("link", { name: /Prescriptions/i }));
    expect(screen.getByText("2 Refill(s) Left")).toBeInTheDocument();

    const refillButtons = screen.getAllByRole("button", {
      name: /Request Pharmacy Refill/i,
    });
    await user.click(refillButtons[0]);

    expect(
      screen.getByText(/Refill queued at Hospital Pharmacy/i),
    ).toBeInTheDocument();
    expect(screen.getByText("1 Refill(s) Left")).toBeInTheDocument();
  });

  it("separates upcoming and past appointments and opens a separate visit details page when clicking a past visit", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    await signInViaMainPatientForm(user);

    const nav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(nav).getByRole("link", { name: /Appointments/i }));

    expect(
      screen.getByRole("heading", { name: /Upcoming Appointments \(2\)/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("upcoming-appointments-scroll"),
    ).toHaveClass("pt-upcoming-scroll");
    expect(
      screen.getByRole("heading", {
        name: /Past & Cancelled Appointments \(2\)/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("past-appointments-scroll"),
    ).not.toHaveClass("pt-past-scroll");
    expect(
      screen.queryByTestId("past-visit-details-page"),
    ).not.toBeInTheDocument();

    // Open first past consultation details page (2026-11-18 — Dr. Raghavendra Rao)
    await user.click(
      screen.getByRole("link", { name: /Persistent viral fever & fatigue/i }),
    );
    const detailsPage = screen.getByTestId("past-visit-details-page");
    expect(
      within(detailsPage).getByRole("heading", {
        name: /General & Internal Medicine — 2026-11-18/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(detailsPage).getByText(
        /Mild upper respiratory viral recovery; adequate hydration advised/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(detailsPage).getByText(/Drink 2\.5–3 L of fluids daily/i),
    ).toBeInTheDocument();
    expect(
      within(detailsPage).getByText("Paracetamol 650 mg"),
    ).toBeInTheDocument();
    expect(
      within(detailsPage).getByText("Complete Blood Count (CBC)"),
    ).toBeInTheDocument();

    // Navigate back and open second past visit (2026-10-10 — Dr. Ananya Mehta)
    await user.click(
      within(detailsPage).getByRole("link", { name: /Back to Appointments/i }),
    );
    await user.click(
      screen.getByRole("link", {
        name: /Elevated morning blood pressure readings & mild fatigue/i,
      }),
    );
    const cardDetailsPage = screen.getByTestId("past-visit-details-page");
    expect(
      within(cardDetailsPage).getByText("Amlodipine 5 mg"),
    ).toBeInTheDocument();
    expect(
      within(cardDetailsPage).getByText("Atorvastatin 10 mg"),
    ).toBeInTheDocument();
    expect(
      within(cardDetailsPage).getByText(/Keep daily dietary sodium under 2g/i),
    ).toBeInTheDocument();
  });

  it("enables internal scrollbar on PastAppointmentsPanel only when appointments exceed 4 cards", () => {
    const samplePast = Array.from({ length: 4 }, (_, idx) => ({
      id: `apt-p-${idx}`,
      doctorId: "doc-mehta",
      doctorName: "Dr. Ananya Mehta",
      departmentName: "Cardiology & Heart Care",
      date: `2026-10-0${idx + 1}`,
      time: "10:30 AM",
      status: "COMPLETED",
      chiefComplaint: `Visit reason ${idx + 1}`,
    }));

    const { rerender } = render(
      <MemoryRouter>
        <PastAppointmentsPanel pastAppointments={samplePast} />
      </MemoryRouter>,
    );
    expect(
      screen.getByTestId("past-appointments-scroll"),
    ).not.toHaveClass("pt-past-scroll");

    rerender(
      <MemoryRouter>
        <PastAppointmentsPanel
          pastAppointments={[
            ...samplePast,
            { ...samplePast[0], id: "apt-p-4", date: "2026-10-05" },
          ]}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByTestId("past-appointments-scroll"),
    ).toHaveClass("pt-past-scroll");
  });

  it("prevents booking multiple slots with the same doctor, overlapping times, or exceeding the active booking limit", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    await signInViaMainPatientForm(user);

    const nav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(nav).getByRole("link", { name: /Appointments/i }));

    // Book 3rd upcoming slot (2026-12-09 10:30 AM — Dr. Ananya Mehta)
    await user.click(
      screen.getByRole("button", { name: /Confirm Appointment \(10:30 AM\)/i }),
    );
    expect(screen.getByText("3/3 Active")).toBeInTheDocument();
    expect(screen.getByTestId("booking-limit-notice")).toHaveTextContent(
      /Active limit reached \(3\/3 upcoming visits\)/i,
    );
    expect(screen.getByRole("button", { name: "10:30 AM" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "11:00 AM" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Confirm Appointment \(No open slot\)/i }),
    ).toBeDisabled();

    // Even when switching to another department/doctor, the 3/3 active cap keeps slots locked
    await user.selectOptions(screen.getByLabelText("Department"), "pediatrics");
    expect(screen.getByRole("button", { name: "10:15 AM" })).toBeDisabled();

    // Cancel an upcoming visit to drop to 2/3 active, then verify same-doctor-same-day still blocks Dr. Mehta's 11:00 AM
    const upcomingCancelBtns = screen.getAllByRole("button", {
      name: /^Cancel$/i,
    });
    await user.click(upcomingCancelBtns[upcomingCancelBtns.length - 1]);
    expect(screen.getByText("2/3 Active")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Department"), "cardiology");
    expect(screen.getByRole("button", { name: "11:00 AM" })).toBeDisabled();
    expect(screen.getByTestId("booking-limit-notice")).toHaveTextContent(
      /already hold an appointment with Dr\. Ananya Mehta on 2026-12-09/i,
    );

    // Reschedule Dr. Mehta's 2026-12-09 visit to 11:00 AM, then confirm Orthopedics 11:00 AM is blocked due to time overlap while 11:30 AM stays open
    await user.click(screen.getAllByRole("button", { name: /^Reschedule$/i })[0]);
    await user.click(screen.getAllByRole("button", { name: "11:00 AM" })[1]);
    expect(screen.getByText(/Rescheduled Dr\. Ananya Mehta to 11:00 AM/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Department"), "orthopedics");
    expect(screen.getByRole("button", { name: "11:00 AM" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "11:30 AM" })).toBeEnabled();
  });

  it("blocks past dates, displays Fee Due status on new bookings, and pre-selects doctor via Book Follow-Up", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    await signInViaMainPatientForm(user);

    const nav = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(nav).getByRole("link", { name: /Appointments/i }));

    // 1. Past dates are prevented via min attribute and booking restriction
    const dateInput = screen.getByLabelText("Preferred Date");
    expect(dateInput).toHaveAttribute("min", "2026-12-08");
    fireEvent.change(dateInput, { target: { value: "2026-12-01" } });
    expect(screen.getByTestId("booking-limit-notice")).toHaveTextContent(
      /Past dates cannot be booked/i,
    );
    expect(
      screen.getByRole("button", { name: /Confirm Appointment \(No open slot\)/i }),
    ).toBeDisabled();

    // Restore valid date & book a visit to verify Fee Due badge + View Invoice link
    fireEvent.change(dateInput, { target: { value: "2026-12-09" } });
    await user.click(
      screen.getByRole("button", { name: /Confirm Appointment \(10:30 AM\)/i }),
    );
    expect(screen.getByText("Fee Due (₹800)")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View Invoice/i }),
    ).toHaveAttribute("href", "/patient/billing");

    // 2. Open past visit (Dr. Raghavendra Rao) and trigger one-click Book Follow-Up
    await user.click(
      screen.getByRole("link", { name: /Persistent viral fever & fatigue/i }),
    );
    await user.click(
      screen.getByRole("link", {
        name: /Book Follow-Up with Dr\. Raghavendra Rao/i,
      }),
    );
    expect(screen.getByLabelText("Department")).toHaveValue("general-medicine");
    expect(screen.getByLabelText("Specialist Doctor")).toHaveValue("doc-rao");
  });
});
