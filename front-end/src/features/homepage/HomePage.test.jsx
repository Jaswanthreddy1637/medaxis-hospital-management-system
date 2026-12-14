import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import HomePage from "./HomePage.jsx";

function renderHomePage() {
  return render(
    <HospitalSessionProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </HospitalSessionProvider>,
  );
}

describe("HomePage (MedAxis Hospital)", () => {
  it("renders hospital stats, about section, services, and news updates cleanly", () => {
    renderHomePage();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Compassionate Care, Trusted Specialists, On-Time Visits/i,
    );

    const header = screen.getByRole("banner");
    expect(
      within(header).queryByRole("button", { name: /Book Appointment/i }),
    ).not.toBeInTheDocument();
    expect(
      within(header).getByRole("button", { name: /Sign In/i }),
    ).toBeInTheDocument();

    // Hospital numbers, photos & about section
    expect(screen.getByText("18+ Yrs")).toBeInTheDocument();
    expect(screen.getByText("120,000+")).toBeInTheDocument();
    expect(screen.getByText("180 Beds")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /MedAxis General Hospital main entrance canopy/i,
      }),
    ).toHaveAttribute("src", "/hospital/medaxis-campus.jpg");

    // Doctor real portraits, experience & zero price / Sign In to Book buttons
    const doctorsSection = document.getElementById("doctors");
    expect(doctorsSection).not.toBeNull();
    expect(
      within(doctorsSection).getByText("MBBS, MD, DM (Cardiology)"),
    ).toBeInTheDocument();
    expect(
      within(doctorsSection).getByText("12 Years Exp"),
    ).toBeInTheDocument();
    expect(
      within(doctorsSection).getByRole("img", { name: "Dr. Ananya Mehta" }),
    ).toHaveAttribute("src", "/doctors/dr-mehta.jpg");
    expect(
      screen.queryByRole("button", { name: /Sign In to Book/i }),
    ).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain("₹");

    // Core services
    expect(screen.getByText("Specialist Consultations")).toBeInTheDocument();
    expect(screen.getByText("Emergency & Rapid Triage")).toBeInTheDocument();
    expect(screen.getByText("Diagnostics & Lab Reports")).toBeInTheDocument();

    // Hospital news & camps
    const newsSection = document.getElementById("hospital-news");
    expect(newsSection).not.toBeNull();
    expect(
      within(newsSection).getByText(
        /New 24\/7 Cardiac Triage & Rapid ECG Unit Now Open in Block A/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(newsSection).getByText(
        /Free Sunday Diabetes, Blood Pressure & Eye Screening Camp/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(newsSection).getByRole("img", {
        name: /Cardiac ECG telemetry monitor inside Block A emergency triage unit/i,
      }),
    ).toHaveAttribute("src", "/news/cardiac-triage.jpg");
    expect(
      within(newsSection).getByRole("img", {
        name: /Doctor checking a patient's blood pressure during community health screening camp/i,
      }),
    ).toHaveAttribute("src", "/news/screening-camp.jpg");
  });

  it("renders available departments cleanly without slot buttons", () => {
    renderHomePage();

    const departmentsSection = document.getElementById("departments");
    expect(departmentsSection).not.toBeNull();
    expect(
      within(departmentsSection).getByText("Cardiology & Heart Care"),
    ).toBeInTheDocument();
    expect(
      within(departmentsSection).getByText("Orthopedics & Joint Care"),
    ).toBeInTheDocument();
    expect(
      within(departmentsSection).getByText("Pediatrics & Child Care"),
    ).toBeInTheDocument();
    expect(
      within(departmentsSection).getByText("Central Diagnostics & Lab"),
    ).toBeInTheDocument();
    expect(
      within(departmentsSection).queryAllByRole("button"),
    ).toHaveLength(0);
    expect(
      within(departmentsSection).queryAllByRole("tab"),
    ).toHaveLength(0);
  });

  it("requires sign-in or patient registration when clicking an open doctor slot", async () => {
    const user = userEvent.setup();
    renderHomePage();

    await user.click(screen.getByRole("tab", { name: /Doctor Slots/i }));
    await user.click(screen.getByRole("button", { name: "10:30 AM" }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(/Sign In — Patient Portal/i),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        /Sign in or register as a Patient to book Dr\. Ananya Mehta/i,
      ),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("tab", { name: /New Patient Register/i }),
    );
    expect(
      within(dialog).getByRole("heading", { name: "Create Patient Account" }),
    ).toBeInTheDocument();
  });

  it("switches sign-in category themes and illustrations dynamically", async () => {
    const user = userEvent.setup();
    renderHomePage();

    await user.click(
      screen.getByRole("button", { name: /Sign In to Portal/i }),
    );

    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Pharmacist" }),
    );
    expect(
      within(dialog).getByText("Sign In — Pharmacy & Refills"),
    ).toBeInTheDocument();
    expect(
      dialog.querySelector(".modal-visual-pane"),
    ).toHaveClass("role-theme-pharmacist");

    await user.click(
      within(dialog).getByRole("button", { name: "Triage Nurse" }),
    );
    expect(
      within(dialog).getByText("Sign In — Triage & Nursing Desk"),
    ).toBeInTheDocument();
    expect(
      dialog.querySelector(".modal-visual-pane"),
    ).toHaveClass("role-theme-nurse");
  });

  it("opens live waiting-room token display modal", async () => {
    const user = userEvent.setup();
    renderHomePage();

    await user.click(
      screen.getByRole("button", { name: /Live Waiting-Room Tokens/i }),
    );

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText("Live Lobby Token Board"),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("EMER-003")).toBeInTheDocument();
  });

  it("applies cursor spotlight coordinates and shows back-to-top on scroll", () => {
    renderHomePage();

    const serviceHeading = screen.getByText("Specialist Consultations");
    const card = serviceHeading.closest("article");
    expect(card).not.toBeNull();

    card.getBoundingClientRect = () => ({
      left: 100,
      top: 50,
      width: 300,
      height: 200,
    });
    fireEvent.mouseMove(card, { clientX: 220, clientY: 130 });
    expect(card.style.getPropertyValue("--spot-x")).toBe("120px");
    expect(card.style.getPropertyValue("--spot-y")).toBe("80px");
    expect(card).toHaveClass("is-hovered");

    fireEvent.mouseLeave(card);
    expect(card).not.toHaveClass("is-hovered");

    const topBtn = screen.getByRole("button", { name: /Scroll back to top/i });
    expect(topBtn).not.toHaveClass("is-visible");

    Object.defineProperty(window, "scrollY", { value: 600, writable: true });
    fireEvent.scroll(window);
    expect(topBtn).toHaveClass("is-visible");
  });
});
