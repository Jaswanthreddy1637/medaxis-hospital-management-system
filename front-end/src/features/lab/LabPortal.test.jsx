import React from "react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import {
  DEFAULT_DOCTOR_LOGIN,
  DEFAULT_LAB_LOGIN,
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

async function signInStaffRole(user, roleRegex, creds, submitRegex) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: roleRegex }));
  expect(
    within(dialog).queryByRole("button", { name: /Instant Demo/i }),
  ).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(/Email \/ Staff ID/i),
    creds.staffId,
  );
  await user.type(
    within(dialog).getByLabelText(/^Password$/i),
    creds.password,
  );
  await user.click(within(dialog).getByRole("button", { name: submitRegex }));
}

describe("Diagnostic Lab Tech Portal Integration", () => {
  it("navigates cleanly to /lab via StrictMode and displays all 4 sidebar tabs plus Lab Catalog", async () => {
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

    await signInStaffRole(
      user,
      /^Lab Tech$/i,
      DEFAULT_LAB_LOGIN,
      /Open Lab Portal/i,
    );

    const sidebar = screen.getByRole("complementary", {
      name: /Diagnostic Lab Sidebar/i,
    });
    expect(within(sidebar).getByText("Lab Tech Arjun Patel")).toBeInTheDocument();
    expect(within(sidebar).getByText("LAB-401")).toBeInTheDocument();
    expect(within(sidebar).getByText("Sample Collection")).toBeInTheDocument();
    expect(
      within(sidebar).getByText("Result Entry & Verify"),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText("Verified Reports")).toBeInTheDocument();
    expect(within(sidebar).getByText("Lab Test Catalog")).toBeInTheDocument();
    expect(within(sidebar).getByTestId("sidebar-nav-badge")).toHaveTextContent(
      "1",
    );

    const collectionList = screen.getByTestId("lab-collection-list");
    expect(within(collectionList).getByText("Rohan Deshmukh")).toBeInTheDocument();
    expect(
      within(collectionList).getByText(/Digital X-Ray/i),
    ).toBeInTheDocument();

    await user.click(within(sidebar).getByText("Lab Test Catalog"));
    expect(
      screen.getByRole("heading", { name: /Hospital Diagnostic & Imaging Schedule/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Fasting Lipid Profile & HbA1c")).toBeInTheDocument();
    expect(screen.getByText("Complete Blood Count (CBC)")).toBeInTheDocument();
    expect(screen.getByText(/CBC-01 • EDTA Whole Blood/i)).toBeInTheDocument();
  });

  it("supports credential sign-in as second Lab Technician LAB-402 and enforces strict payment lock on unpaid lab orders", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^Lab Tech$/i }));

    await user.type(within(dialog).getByLabelText(/Email \/ Staff ID/i), "LAB-402");
    await user.type(within(dialog).getByLabelText(/^Password$/i), "Lab@123");
    await user.click(
      within(dialog).getByRole("button", { name: /Open Lab Portal/i }),
    );

    const sidebar = screen.getByRole("complementary", {
      name: /Diagnostic Lab Sidebar/i,
    });
    expect(within(sidebar).getByText("Lab Tech Neha Verma")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Awaiting Payment/i }));
    const lockBanner = screen.getByTestId("lab-payment-lock");
    expect(lockBanner).toHaveTextContent(/Sample Collection Locked — Fee Unpaid/i);
    expect(lockBanner).toHaveTextContent(/₹950/);
    expect(
      screen.queryByRole("button", {
        name: /Confirm Sample Collected & Generate Barcode/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("completes the full Reception fee clearance -> Lab sample barcode -> Result Entry verification -> Printable Lab Report -> Patient & Nurse sync", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    // 1. Settle Aarav Sharma's unpaid LIP-04 fee at Front Desk Reception
    await signInStaffRole(
      user,
      /^Receptionist$/i,
      DEFAULT_RECEPTIONIST_LOGIN,
      /Open Front Desk/i,
    );
    const recSidebar = screen.getByRole("complementary", {
      name: /Receptionist Sidebar/i,
    });
    await user.click(within(recSidebar).getByText("Fee Counter & Billing"));
    await user.click(screen.getByRole("button", { name: /Collect ₹950/i }));
    expect(
      screen.getByText(/Diagnostic Lab order unlocked for sample collection/i),
    ).toBeInTheDocument();

    await user.click(within(recSidebar).getByRole("button", { name: /Sign Out/i }));

    // 2. Log in as Lab Tech and verify Aarav's LIP-04 moved into Ready for Sample
    await signInStaffRole(
      user,
      /^Lab Tech$/i,
      DEFAULT_LAB_LOGIN,
      /Open Lab Portal/i,
    );
    const labSidebar = screen.getByRole("complementary", {
      name: /Diagnostic Lab Sidebar/i,
    });
    expect(within(labSidebar).getByTestId("sidebar-nav-badge")).toHaveTextContent(
      "2",
    );

    const collectionList = screen.getByTestId("lab-collection-list");
    await user.click(within(collectionList).getByText("Aarav Sharma"));
    await user.type(
      screen.getByLabelText(/Specimen & Phlebotomy/i),
      "Fasting venous EDTA & plain tube drawn cleanly.",
    );
    await user.click(
      screen.getByRole("button", {
        name: /Confirm Sample Collected & Generate Barcode/i,
      }),
    );

    expect(
      screen.getByText(/Sample barcode SMP-418-01.*logged for Aarav Sharma/i),
    ).toBeInTheDocument();

    // Open printable Specimen Barcode Label right from banner
    await user.click(
      screen.getByRole("button", { name: /Print Sample Label/i }),
    );
    const labelDialog = screen.getByRole("dialog");
    expect(within(labelDialog).getByText("SMP-418-01")).toBeInTheDocument();
    expect(
      within(labelDialog).getAllByText("Venous Blood (Fasting)").length,
    ).toBeGreaterThanOrEqual(1);
    await user.click(
      within(labelDialog).getByRole("button", { name: /^Close$/i }),
    );

    // 3. Open Result Entry & Verify, trigger High LDL abnormal guard, confirm, and publish
    await user.click(
      screen.getByRole("link", { name: /Go to Result Entry & Verify/i }),
    );
    const analysisList = screen.getByTestId("lab-analysis-list");
    await user.click(within(analysisList).getByText("Aarav Sharma"));

    const ldlInput = screen.getByLabelText("Measured Value 2");
    await user.clear(ldlInput);
    await user.type(ldlInput, "162 mg/dL");
    await user.selectOptions(screen.getByLabelText("Flag 2"), "High");

    expect(screen.getByTestId("lab-abnormal-guard")).toHaveTextContent(
      /Abnormal Result Guard \(1 out-of-range parameter\): LDL Cholesterol \(High\)/i,
    );

    await user.type(
      screen.getByLabelText(/Diagnostic Impression/i),
      "Elevated LDL cholesterol requiring lipid follow-up.",
    );

    // Clicking Verify without confirming the abnormal guard blocks release
    await user.click(
      screen.getByRole("button", { name: /Verify & Publish Lab Report/i }),
    );
    expect(
      screen.getByText(/Confirm out-of-range biomarker values below/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByLabelText(/Confirm out-of-range lab parameters/i),
    );
    await user.click(
      screen.getByRole("button", { name: /Verify & Publish Lab Report/i }),
    );

    expect(
      screen.getByText(/Report verified & published for Aarav Sharma \(LIP-04/i),
    ).toBeInTheDocument();

    // Also verify pre-barcoded returning outpatient specimen for Lakshmi Narayanan (CMP-02, SMP-477-01)
    await user.click(within(analysisList).getByText("Lakshmi Narayanan"));
    await user.type(
      screen.getByLabelText(/Diagnostic Impression/i),
      "Borderline fasting glucose 102 mg/dL; hepatic & renal panel normal.",
    );
    await user.click(
      screen.getByLabelText(/Confirm out-of-range lab parameters/i),
    );
    await user.click(
      screen.getByRole("button", { name: /Verify & Publish Lab Report/i }),
    );
    expect(
      screen.getByText(
        /Report verified & published for Lakshmi Narayanan \(CMP-02/i,
      ),
    ).toBeInTheDocument();

    // 4. Open Verified Reports and inspect printable Paper Lab Report
    await user.click(
      screen.getByRole("link", { name: /View Verified Reports/i }),
    );
    await user.click(screen.getByRole("tab", { name: /Flagged Findings/i }));

    expect(
      screen.getByText(/Aarav Sharma — Fasting Lipid Profile & HbA1c/i),
    ).toBeInTheDocument();
    expect(screen.getByText("162 mg/dL")).toBeInTheDocument();

    const aaravCard = screen
      .getByText(/Aarav Sharma — Fasting Lipid Profile & HbA1c/i)
      .closest("article");
    expect(
      within(aaravCard).getByText(/Lab Tech Arjun Patel/i),
    ).toBeInTheDocument();

    await user.click(
      within(aaravCard).getByRole("button", {
        name: /Print Paper Lab Report/i,
      }),
    );
    const reportDialog = screen.getByRole("dialog");
    expect(within(reportDialog).getByText("Aarav Sharma")).toBeInTheDocument();
    expect(within(reportDialog).getByText("MRN-2026-0418")).toBeInTheDocument();
    expect(within(reportDialog).getByText("162 mg/dL")).toBeInTheDocument();
    expect(
      within(reportDialog).getByText(
        /Elevated LDL cholesterol requiring lipid follow-up/i,
      ),
    ).toBeInTheDocument();
    await user.click(
      within(reportDialog).getByRole("button", { name: /^Close$/i }),
    );

    await user.click(
      within(labSidebar).getByRole("button", { name: /Sign Out/i }),
    );

    // 5. Verify newly published report is synced live in Patient Portal History & Labs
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

    await user.click(screen.getByRole("link", { name: /History & Labs/i }));
    expect(
      screen.getByText(/Elevated LDL cholesterol requiring lipid follow-up/i),
    ).toBeInTheDocument();

    const patientPrintBtns = screen.getAllByRole("button", {
      name: /View & Print Paper Report/i,
    });
    await user.click(patientPrintBtns[0]);
    const patientLabDialog = screen.getByRole("dialog");
    expect(within(patientLabDialog).getByText("162 mg/dL")).toBeInTheDocument();
    await user.click(
      within(patientLabDialog).getByRole("button", { name: /^Close$/i }),
    );

    await user.click(screen.getByRole("button", { name: /Sign Out/i }));

    // 6. Verify Doctor Workspace Lab Orders & Results receives Aarav's newly verified LIP-04 report live
    await signInStaffRole(
      user,
      /^Doctor$/i,
      DEFAULT_DOCTOR_LOGIN,
      /Open Doctor Workspace/i,
    );
    const docSidebar = screen.getByRole("complementary", {
      name: /Doctor Workspace Sidebar/i,
    });
    await user.click(within(docSidebar).getByText("Lab Orders & Results"));
    expect(
      screen.getByText(/Aarav Sharma \(MRN-2026-0418\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText("162 mg/dL")).toBeInTheDocument();
    expect(
      screen.getByText(/Elevated LDL cholesterol requiring lipid follow-up/i),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Verified by Lab Tech Arjun Patel/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("supports specimen rejection for compromised samples and free re-collection with a new barcode", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await signInStaffRole(
      user,
      /^Lab Tech$/i,
      DEFAULT_LAB_LOGIN,
      /Open Lab Portal/i,
    );
    const labSidebar = screen.getByRole("complementary", {
      name: /Diagnostic Lab Sidebar/i,
    });
    await user.click(within(labSidebar).getByText("Result Entry & Verify"));

    const analysisList = screen.getByTestId("lab-analysis-list");
    expect(within(analysisList).getByText("Lakshmi Narayanan")).toBeInTheDocument();
    expect(within(analysisList).getByText("Vivaan Kulkarni")).toBeInTheDocument();
    expect(within(analysisList).getByText("Kiran Verma")).toBeInTheDocument();
    expect(
      within(analysisList).getByText(/Biochemistry AutoAnalyzer/i),
    ).toBeInTheDocument();
    expect(
      within(analysisList).getByText(/Hematology 5-Part Counter/i),
    ).toBeInTheDocument();
    expect(
      within(analysisList).getByText(/12-Lead Digital ECG Console/i),
    ).toBeInTheDocument();
    expect(within(analysisList).getByText(/Serum Chemistry/i)).toBeInTheDocument();

    await user.click(within(analysisList).getByText("Vivaan Kulkarni"));
    await user.click(screen.getByRole("button", { name: /^Normal Limits$/i }));
    expect(
      screen.getByLabelText(/Diagnostic Impression/i),
    ).toHaveValue(
      "All evaluated diagnostic parameters are within normal clinical reference limits.",
    );

    await user.click(within(analysisList).getByText("Lakshmi Narayanan"));

    await user.click(
      screen.getByRole("button", { name: /Reject Sample \/ Request Recollection/i }),
    );
    const rejectPanel = screen.getByTestId("lab-reject-panel");
    await user.selectOptions(
      within(rejectPanel).getByLabelText(/Rejection Cause/i),
      "Hemolyzed / Clotted Specimen",
    );
    await user.type(
      within(rejectPanel).getByLabelText(/Technician Instruction/i),
      "Redraw fasting SST sample.",
    );
    await user.click(
      within(rejectPanel).getByRole("button", {
        name: /Confirm Reject & Request Recollection/i,
      }),
    );

    expect(
      screen.getByText(/Specimen rejected for Lakshmi Narayanan \(CMP-02 — Hemolyzed \/ Clotted Specimen\)/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: /Open Sample Collection Queue/i }),
    );
    const collectionList = screen.getByTestId("lab-collection-list");
    await user.click(within(collectionList).getByText("Lakshmi Narayanan"));

    const notice = screen.getByTestId("lab-recollection-notice");
    expect(notice).toHaveTextContent(
      /Recollection Requested — Hemolyzed \/ Clotted Specimen/i,
    );
    expect(notice).toHaveTextContent(/Paid fee remains valid \(no extra charge\)/i);

    await user.click(
      screen.getByRole("button", {
        name: /Confirm Sample Collected & Generate Barcode/i,
      }),
    );
    expect(
      screen.getByText(/Sample barcode SMP-477-02.*logged for Lakshmi Narayanan/i),
    ).toBeInTheDocument();
  });
});
