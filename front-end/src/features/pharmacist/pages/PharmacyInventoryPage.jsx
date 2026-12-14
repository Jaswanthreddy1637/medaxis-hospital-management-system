import { useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

const CATEGORY_OPTIONS = [
  "Cardiology",
  "Antibiotic",
  "Analgesic",
  "Metabolic",
  "Gastro",
  "Respiratory",
  "Antiplatelet",
  "General",
];

function PharmacyInventoryPage() {
  const { pharmacyStock, restockPharmacyMedicine, addPharmacyMedicine } =
    useHospitalSession();
  const [filterMode, setFilterMode] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [restockQtyByCode, setRestockQtyByCode] = useState({});
  const [batchByCode, setBatchByCode] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newCategory, setNewCategory] = useState("Cardiology");
  const [newStock, setNewStock] = useState("40");
  const [newReorder, setNewReorder] = useState("25");
  const [newPrice, setNewPrice] = useState("180");
  const [newBatch, setNewBatch] = useState("BATCH-NEW01");
  const [newExpiry, setNewExpiry] = useState("2027-12");

  const [banner, setBanner] = useState(null);

  const lowStockCount = pharmacyStock.filter(
    (item) => item.stockUnits > 0 && item.stockUnits <= item.reorderLevel,
  ).length;
  const outStockCount = pharmacyStock.filter(
    (item) => item.stockUnits <= 0,
  ).length;
  const totalUnits = pharmacyStock.reduce(
    (sum, item) => sum + item.stockUnits,
    0,
  );

  const query = searchQuery.trim().toLowerCase();
  const visibleStock = pharmacyStock
    .filter((item) =>
      filterMode === "LOW" ? item.stockUnits <= item.reorderLevel : true,
    )
    .filter(
      (item) =>
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.batchNo.toLowerCase().includes(query),
    );

  function handleRestock(item) {
    const qty = Number(restockQtyByCode[item.code] ?? 25);
    const updatedBatch = batchByCode[item.code];
    const res = restockPharmacyMedicine({
      code: item.code,
      addUnits: qty,
      batchNo: updatedBatch,
    });
    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }
    setBanner({
      type: "success",
      text: `Restocked ${res.name} (${res.code}) — new shelf balance: ${res.newStock} units (Batch ${res.batchNo}).`,
    });
  }

  function handleCreateMedicine(e) {
    e.preventDefault();
    const res = addPharmacyMedicine({
      code: newCode,
      name: newName,
      category: newCategory,
      unitPrice: newPrice,
      stockUnits: newStock,
      reorderLevel: newReorder,
      batchNo: newBatch,
      expiryDate: newExpiry,
    });

    if (!res.ok) {
      setBanner({ type: "error", text: res.error });
      return;
    }

    setNewName("");
    setNewCode("");
    setNewStock("40");
    setNewReorder("25");
    setNewPrice("180");
    setNewBatch("BATCH-NEW01");
    setShowAddForm(false);
    setBanner({
      type: "success",
      text: `Added ${res.item.name} (${res.item.code}) with ${res.item.stockUnits} units to formulary.`,
    });
  }

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div className="st-kpi-grid">
        <div className="st-kpi-card">
          <span className="st-kicker">Active Formulary SKUs</span>
          <strong className="st-kpi-value">{pharmacyStock.length}</strong>
          <span className="st-kpi-sub">Hospital pharmacy formulary lines</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Low Stock Alerts</span>
          <strong
            className="st-kpi-value"
            style={{
              color: lowStockCount > 0 ? "var(--status-urgent)" : undefined,
            }}
          >
            {lowStockCount}
          </strong>
          <span className="st-kpi-sub">At or below reorder threshold</span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Out of Stock</span>
          <strong
            className="st-kpi-value"
            style={{
              color: outStockCount > 0 ? "var(--status-emergency)" : undefined,
            }}
          >
            {outStockCount}
          </strong>
          <span className="st-kpi-sub">
            Blocked from dispensing until restocked
          </span>
        </div>
        <div className="st-kpi-card">
          <span className="st-kicker">Units on Shelf</span>
          <strong className="st-kpi-value">{totalUnits}</strong>
          <span className="st-kpi-sub">
            Packs / courses currently available
          </span>
        </div>
      </div>

      {banner && (
        <div
          className={
            banner.type === "error"
              ? "st-locked-banner"
              : "st-banner-success"
          }
          role="status"
        >
          <i
            className={
              banner.type === "error"
                ? "fa-solid fa-triangle-exclamation"
                : "fa-solid fa-circle-check"
            }
          />
          <span>{banner.text}</span>
        </div>
      )}

      <div className="st-card" style={{ display: "grid", gap: "14px" }}>
        <div
          className="st-toolbar"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div
            className="st-tab-bar"
            role="tablist"
            aria-label="Stock Inventory Filters"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "ALL"}
              className={`st-tab-btn ${filterMode === "ALL" ? "is-active" : ""}`}
              onClick={() => setFilterMode("ALL")}
            >
              All Formulary ({pharmacyStock.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === "LOW"}
              className={`st-tab-btn ${filterMode === "LOW" ? "is-active" : ""}`}
              onClick={() => setFilterMode("LOW")}
            >
              Low / Reorder Alert ({lowStockCount + outStockCount})
            </button>
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <input
              type="search"
              className="st-input"
              style={{ maxWidth: "280px" }}
              placeholder="Search SKU, medicine, category, batch..."
              aria-label="Search medicine inventory"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className="st-btn st-btn-primary"
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              <i className="fa-solid fa-plus" />
              {showAddForm ? "Close New SKU Form" : "+ Add Formulary Medicine"}
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateMedicine}
            data-testid="pharmacy-add-medicine-form"
            style={{
              display: "grid",
              gap: "12px",
              padding: "16px",
              borderRadius: "12px",
              background: "var(--bg-canvas)",
              border: "1px solid var(--brand-border)",
            }}
          >
            <strong>Register New Medicine SKU in Formulary</strong>
            <div className="st-vitals-form-grid">
              <div className="st-field">
                <label htmlFor="new-med-name">Medicine Name</label>
                <input
                  id="new-med-name"
                  type="text"
                  className="st-input"
                  placeholder="e.g. Cetirizine 10 mg"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>
              <div className="st-field">
                <label htmlFor="new-med-code">SKU Code (Optional)</label>
                <input
                  id="new-med-code"
                  type="text"
                  className="st-input"
                  placeholder="Auto e.g. MED-115"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                />
              </div>
              <div className="st-field">
                <label htmlFor="new-med-cat">Therapeutic Category</label>
                <select
                  id="new-med-cat"
                  className="st-input"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="st-field">
                <label htmlFor="new-med-price">Unit Price (₹)</label>
                <input
                  id="new-med-price"
                  type="number"
                  min="1"
                  className="st-input"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  required
                />
              </div>
              <div className="st-field">
                <label htmlFor="new-med-stock">Initial Stock Units</label>
                <input
                  id="new-med-stock"
                  type="number"
                  min="0"
                  className="st-input"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  required
                />
              </div>
              <div className="st-field">
                <label htmlFor="new-med-reorder">Reorder Threshold</label>
                <input
                  id="new-med-reorder"
                  type="number"
                  min="1"
                  className="st-input"
                  value={newReorder}
                  onChange={(e) => setNewReorder(e.target.value)}
                  required
                />
              </div>
              <div className="st-field">
                <label htmlFor="new-med-batch">Batch Code</label>
                <input
                  id="new-med-batch"
                  type="text"
                  className="st-input"
                  value={newBatch}
                  onChange={(e) => setNewBatch(e.target.value)}
                  required
                />
              </div>
              <div className="st-field">
                <label htmlFor="new-med-expiry">Expiry (YYYY-MM)</label>
                <input
                  id="new-med-expiry"
                  type="text"
                  className="st-input"
                  placeholder="2027-12"
                  value={newExpiry}
                  onChange={(e) => setNewExpiry(e.target.value)}
                  required
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="submit" className="st-btn st-btn-primary">
                Save New Medicine
              </button>
              <button
                type="button"
                className="st-btn"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="st-table-wrap">
          <table className="st-table" data-testid="pharmacy-inventory-table">
            <thead>
              <tr>
                <th>SKU / Medicine</th>
                <th>Category</th>
                <th>Batch &amp; Expiry</th>
                <th>Unit Price</th>
                <th>Available Stock</th>
                <th>Restock &amp; Batch Update</th>
              </tr>
            </thead>
            <tbody>
              {visibleStock.map((item) => {
                const status =
                  item.stockUnits <= 0
                    ? "OUT"
                    : item.stockUnits <= item.reorderLevel
                      ? "LOW"
                      : "OK";
                const statusText =
                  status === "OUT"
                    ? "Out of Stock (0)"
                    : status === "LOW"
                      ? `Low (${item.stockUnits} / min ${item.reorderLevel})`
                      : `In Stock (${item.stockUnits})`;
                return (
                  <tr key={item.code}>
                    <td>
                      <span className="st-kicker">{item.code}</span>
                      <div>
                        <strong>{item.name}</strong>
                      </div>
                    </td>
                    <td>{item.category}</td>
                    <td>
                      <div className="mono-code">{item.batchNo}</div>
                      <small style={{ color: "var(--ink-muted)" }}>
                        Exp: {item.expiryDate}
                      </small>
                    </td>
                    <td className="mono-code">₹{item.unitPrice}</td>
                    <td>
                      <span className={`st-stock-chip ${status}`}>
                        {statusText}
                      </span>
                    </td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <input
                          type="text"
                          aria-label={`Batch for ${item.name}`}
                          className="st-input mono-code"
                          style={{ width: "112px", padding: "6px 8px" }}
                          value={batchByCode[item.code] ?? item.batchNo}
                          onChange={(e) =>
                            setBatchByCode((prev) => ({
                              ...prev,
                              [item.code]: e.target.value,
                            }))
                          }
                        />
                        <select
                          aria-label={`Restock quantity for ${item.name}`}
                          className="st-input"
                          style={{ width: "80px", padding: "6px 8px" }}
                          value={restockQtyByCode[item.code] ?? 25}
                          onChange={(e) =>
                            setRestockQtyByCode((prev) => ({
                              ...prev,
                              [item.code]: Number(e.target.value),
                            }))
                          }
                        >
                          <option value={25}>+25</option>
                          <option value={50}>+50</option>
                          <option value={100}>+100</option>
                        </select>
                        <button
                          type="button"
                          className="st-btn st-btn-primary"
                          aria-label={`Restock ${item.name}`}
                          onClick={() => handleRestock(item)}
                        >
                          Add Stock
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default PharmacyInventoryPage;
