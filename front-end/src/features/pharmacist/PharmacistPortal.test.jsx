import React from "react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../../App.jsx";
import { HospitalSessionProvider } from "../shared/hospitalSessionContext.jsx";
import {
  DEFAULT_PATIENT_LOGIN,
  DEFAULT_PHARMACIST_LOGIN,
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

async function signInAsPharmacistDirect(user) {
  await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
  const dialog = screen.getByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: /^Pharmacist$/i }));
  expect(
    within(dialog).queryByRole("button", { name: /Instant Demo/i }),
  ).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(/Email \/ Staff ID/i),
    DEFAULT_PHARMACIST_LOGIN.staffId,
  );
  await user.type(
    within(dialog).getByLabelText(/^Password$/i),
    DEFAULT_PHARMACIST_LOGIN.password,
  );
  await user.click(
    within(dialog).getByRole("button", {
      name: /Open Pharmacy Desk/i,
    }),
  );
}

describe("Hospital Pharmacist Portal Integration", () => {
  it("navigates cleanly to /pharmacist via StrictMode and renders all 4 sidebar tabs plus pending queue badge", async () => {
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

    await signInAsPharmacistDirect(user);

    const sidebar = screen.getByRole("complementary", {
      name: /Pharmacist Sidebar/i,
    });
    expect(
      within(sidebar).getByText("Pharmacist Meera Krishnan"),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText("PHM-501")).toBeInTheDocument();
    expect(within(sidebar).getByText("Dispensing Queue")).toBeInTheDocument();
    expect(within(sidebar).getByText("Direct Refill Desk")).toBeInTheDocument();
    expect(
      within(sidebar).getByText("Pharmacy POS & Receipts"),
    ).toBeInTheDocument();
    expect(
      within(sidebar).getByText("Medicine Stock & Formulary"),
    ).toBeInTheDocument();
    expect(within(sidebar).getByTestId("sidebar-nav-badge")).toHaveTextContent(
      "6",
    );

    const queueList = screen.getByTestId("pharmacy-queue-list");
    expect(within(queueList).getByText("Meenakshi Iyer")).toBeInTheDocument();
    expect(within(queueList).getByText("Lakshmi Narayanan")).toBeInTheDocument();
    expect(within(queueList).getByText("Divya Subramanian")).toBeInTheDocument();
    expect(within(queueList).getByText("Rohan Deshmukh")).toBeInTheDocument();
    expect(within(queueList).getByText("Harish Menon")).toBeInTheDocument();
    expect(within(queueList).getByText("Vivaan Kulkarni")).toBeInTheDocument();

    // Selecting Divya triggers live Sulfa contraindication safety check
    await user.click(within(queueList).getByText("Divya Subramanian"));
    expect(screen.getByTestId("pharmacy-allergy-conflict")).toHaveTextContent(
      /Contraindication Warning: selected medicine may conflict with documented allergy \(Sulfa drugs\)/i,
    );

    // Standing chronic prescriptions in All Prescriptions remain read-only until patient refill request
    await user.click(screen.getByRole("tab", { name: /All Prescriptions/i }));
    await user.click(within(queueList).getByText("Essential Hypertension Maintenance"));
    expect(screen.getByTestId("pharmacy-standing-rx-info")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: /Verify Allergy & Dispense Medications/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("authenticates second Pharmacist credentials PHM-502 and restocks low-inventory formulary lines", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^Pharmacist$/i }));

    await user.type(within(dialog).getByLabelText(/Email \/ Staff ID/i), "PHM-502");
    await user.type(within(dialog).getByLabelText(/^Password$/i), "Pharma@123");
    await user.click(
      within(dialog).getByRole("button", { name: /Open Pharmacy Desk/i }),
    );

    const sidebar = screen.getByRole("complementary", {
      name: /Pharmacist Sidebar/i,
    });
    expect(
      within(sidebar).getByText("Pharmacist Sanjay Nair"),
    ).toBeInTheDocument();

    await user.click(within(sidebar).getByText("Medicine Stock & Formulary"));
    await user.click(screen.getByRole("tab", { name: /Low \/ Reorder Alert/i }));

    const table = screen.getByTestId("pharmacy-inventory-table");
    expect(within(table).getByText("Azithromycin 500 mg")).toBeInTheDocument();
    expect(within(table).getByText("Out of Stock (0)")).toBeInTheDocument();
    expect(within(table).getByText("Bisoprolol 2.5 mg")).toBeInTheDocument();
    expect(within(table).getByText(/Low \(22 \/ min 30\)/i)).toBeInTheDocument();

    const batchInput = screen.getByLabelText("Batch for Bisoprolol 2.5 mg");
    await user.clear(batchInput);
    await user.type(batchInput, "BATCH-BS99");
    await user.selectOptions(
      screen.getByLabelText("Restock quantity for Bisoprolol 2.5 mg"),
      "50",
    );
    await user.click(
      screen.getByRole("button", { name: "Restock Bisoprolol 2.5 mg" }),
    );

    expect(
      screen.getByText(/Restocked Bisoprolol 2\.5 mg \(MED-104\) — new shelf balance: 72 units \(Batch BATCH-BS99\)/i),
    ).toBeInTheDocument();

    // Add a new formulary medication SKU
    await user.click(screen.getByRole("tab", { name: /All Formulary/i }));
    await user.click(
      screen.getByRole("button", { name: /\+ Add Formulary Medicine/i }),
    );
    const addForm = screen.getByTestId("pharmacy-add-medicine-form");
    await user.type(within(addForm).getByLabelText(/Medicine Name/i), "Cetirizine 10 mg");
    await user.selectOptions(within(addForm).getByLabelText(/Therapeutic Category/i), "Respiratory");
    const priceInput = within(addForm).getByLabelText(/Unit Price/i);
    await user.clear(priceInput);
    await user.type(priceInput, "95");
    const stockInput = within(addForm).getByLabelText(/Initial Stock Units/i);
    await user.clear(stockInput);
    await user.type(stockInput, "60");
    await user.click(within(addForm).getByRole("button", { name: /Save New Medicine/i }));

    expect(
      screen.getByText(/Added Cetirizine 10 mg.*with 60 units to formulary/i),
    ).toBeInTheDocument();
    expect(within(table).getByText("Cetirizine 10 mg")).toBeInTheDocument();
  });

  it("completes the full Patient Refill -> Pharmacy POS fee lock -> Dispense & stock deduction -> Refill processing -> Patient Billing sync flow", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    // 1. Aarav Sharma submits a direct chronic refill request from Patient Portal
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
    await user.click(within(ptNav).getByRole("link", { name: /Prescriptions/i }));
    const refillBtns = screen.getAllByRole("button", {
      name: /Request Pharmacy Refill/i,
    });
    await user.click(refillBtns[0]);
    expect(
      screen.getByText(/Refill queued at Hospital Pharmacy/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));

    // 2. Pharmacist signs in and settles Harish Menon's unpaid POS bill before dispensing
    await signInAsPharmacistDirect(user);
    const pharmaSidebar = screen.getByRole("complementary", {
      name: /Pharmacist Sidebar/i,
    });
    expect(within(pharmaSidebar).getByTestId("sidebar-nav-badge")).toHaveTextContent(
      "7",
    );

    const queueList = screen.getByTestId("pharmacy-queue-list");
    await user.click(within(queueList).getByText("Harish Menon"));

    // Dispensing is strictly locked behind POS fee settlement
    const posGate = screen.getByTestId("pharmacy-pos-gate");
    expect(posGate).toHaveTextContent(/Pharmacy POS Payment Due — INV-2026-P410 \(₹240\)/i);
    expect(
      screen.queryByRole("button", {
        name: /Verify Allergy & Dispense Medications/i,
      }),
    ).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Pharmacy counter payment method/i),
      "Cash",
    );
    await user.click(
      screen.getByRole("button", { name: /Collect ₹240 at Pharmacy POS/i }),
    );
    expect(
      screen.getByText(/Settled INV-2026-P410 \(₹240 via Cash\) for Harish Menon/i),
    ).toBeInTheDocument();

    // Open printable POS receipt dialog
    await user.click(screen.getByRole("button", { name: /Print POS Receipt/i }));
    const receiptDialog = screen.getByRole("dialog");
    expect(within(receiptDialog).getByText("INV-2026-P410")).toBeInTheDocument();
    expect(within(receiptDialog).getByText("Harish Menon")).toBeInTheDocument();
    await user.click(within(receiptDialog).getByRole("button", { name: /^Close$/i }));

    // Apply counseling preset and dispense Rosuvastatin 10 mg (deducts stock 64 -> 63)
    await user.click(screen.getByRole("button", { name: /^Counseling #1$/i }));
    await user.click(
      screen.getByRole("button", { name: /Verify Allergy & Dispense Medications/i }),
    );
    expect(
      screen.getByText(/Dispensed 1 medication\(s\) for Harish Menon \(RX-240\)/i),
    ).toBeInTheDocument();

    // Verify stock count dropped from 64 to 63 in Inventory
    await user.click(within(pharmaSidebar).getByText("Medicine Stock & Formulary"));
    const invTable = screen.getByTestId("pharmacy-inventory-table");
    const rosuRow = within(invTable).getByText("Rosuvastatin 10 mg").closest("tr");
    expect(within(rosuRow).getByText("In Stock (63)")).toBeInTheDocument();

    // 3. Process Aarav Sharma's direct refill on Direct Refill Desk
    await user.click(within(pharmaSidebar).getByText("Direct Refill Desk"));
    expect(screen.getByText(/Aarav Sharma — Essential Hypertension Maintenance/i)).toBeInTheDocument();
    const aaravCard = screen
      .getByText(/Aarav Sharma — Essential Hypertension Maintenance/i)
      .closest("article");
    await user.click(
      within(aaravCard).getByRole("button", { name: /Collect Refill ₹420/i }),
    );
    await user.click(
      within(aaravCard).getByRole("button", { name: /Verify & Dispense Refill/i }),
    );
    expect(
      screen.getByText(/Direct refill dispensed for Aarav Sharma \(RX-301\)/i),
    ).toBeInTheDocument();

    // 4. Verify Pharmacy POS tally reflects pre-seeded and newly collected payments
    await user.click(within(pharmaSidebar).getByText("Pharmacy POS & Receipts"));
    expect(screen.getByTestId("pharmacy-method-tally")).toHaveTextContent(
      /UPI ₹740 • Cash ₹770 • Card ₹660/i,
    );

    await user.click(within(pharmaSidebar).getByRole("button", { name: /Sign Out/i }));

    // 5. Verify Aarav Sharma's Patient Billing shows his direct refill invoice settled as PAID at Pharmacy POS
    await user.click(screen.getByRole("button", { name: /^Sign In$/i }));
    const patientModalAgain = screen.getByRole("dialog");
    await user.type(
      within(patientModalAgain).getByLabelText(/Email, Phone, or MRN/i),
      DEFAULT_PATIENT_LOGIN.email,
    );
    await user.type(
      within(patientModalAgain).getByLabelText(/^Password$/i),
      DEFAULT_PATIENT_LOGIN.password,
    );
    await user.click(
      within(patientModalAgain).getByRole("button", { name: /Sign In as Patient/i }),
    );

    const ptNavAgain = screen.getByRole("navigation", {
      name: /Patient portal navigation/i,
    });
    await user.click(within(ptNavAgain).getByRole("link", { name: /^Billing$/i }));
    const refillInvCard = screen
      .getByText(/Direct Pharmacy Refill Request — Essential Hypertension Maintenance/i)
      .closest(".pt-item-row");
    expect(within(refillInvCard).getByText(/Paid via UPI/i)).toBeInTheDocument();
    expect(within(refillInvCard).getByText(/Counter: Pharmacy POS/i)).toBeInTheDocument();

    // Verify Patient Prescriptions displays Dispensed status & Pharmacist counseling note
    await user.click(within(ptNavAgain).getByRole("link", { name: /Prescriptions/i }));
    const rxStatusBox = screen.getByTestId("patient-rx-pharmacy-rx-301");
    expect(rxStatusBox).toHaveTextContent(/Dispensed at Hospital Pharmacy/i);
    expect(rxStatusBox).toHaveTextContent(
      /Direct Pharmacy chronic refill dispensed \(2\/3 used\)/i,
    );
  });
});
