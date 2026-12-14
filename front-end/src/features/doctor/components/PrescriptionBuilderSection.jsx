import {
  COMMON_MEDICINE_PRESETS,
  findAllergyMedConflicts,
} from "../../shared/hospitalSessionHelpers.js";

function createEmptyMedRow() {
  return { name: "", dosage: "1 Tablet", frequency: "", duration: "7 Days" };
}

function PrescriptionBuilderSection({
  title = "Digital Prescription Builder",
  allergies = "",
  medicines,
  onChangeMedicines,
  rxMaxRefills,
  onChangeRefills,
  refillSelectId = "doc-refills",
}) {
  const allergyConflictMsg = findAllergyMedConflicts(allergies, medicines);

  function handleAddPreset(preset) {
    onChangeMedicines((prev) => {
      if (prev.some((m) => m.name.toLowerCase() === preset.name.toLowerCase())) {
        return prev;
      }
      return [...prev, { ...preset }];
    });
  }

  function handleUpdateRow(index, field, value) {
    onChangeMedicines((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  }

  function handleRemoveRow(index) {
    onChangeMedicines((prev) => prev.filter((_, idx) => idx !== index));
  }

  return (
    <div className="st-assign-box">
      <div className="st-queue-item-top">
        <strong style={{ fontSize: "0.86rem" }}>{title}</strong>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label
            htmlFor={refillSelectId}
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--ink-muted)",
            }}
          >
            Refills:
          </label>
          <select
            id={refillSelectId}
            className="st-input"
            style={{ width: 95, padding: "4px 8px" }}
            value={rxMaxRefills}
            onChange={(e) => onChangeRefills(e.target.value)}
          >
            <option value="0">0</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
          </select>
        </div>
      </div>

      <div className="st-preset-row">
        {COMMON_MEDICINE_PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            className="st-preset-btn"
            onClick={() => handleAddPreset(preset)}
          >
            + {preset.name}
          </button>
        ))}
        <button
          type="button"
          className="st-preset-btn"
          onClick={() =>
            onChangeMedicines((prev) => [...prev, createEmptyMedRow()])
          }
        >
          + Custom Medicine Row
        </button>
      </div>

      {allergyConflictMsg && (
        <div
          className="st-clinical-flag-box"
          role="alert"
          data-testid="rx-allergy-conflict"
        >
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          <span>{allergyConflictMsg}</span>
        </div>
      )}

      {medicines.length > 0 && (
        <div style={{ display: "grid", gap: 8 }}>
          {medicines.map((med, idx) => (
            <div className="st-med-builder-row" key={idx}>
              <input
                type="text"
                className="st-input"
                aria-label={`Medicine ${idx + 1} Name`}
                placeholder="Medicine name & strength"
                value={med.name}
                onChange={(e) => handleUpdateRow(idx, "name", e.target.value)}
              />
              <input
                type="text"
                className="st-input"
                aria-label={`Medicine ${idx + 1} Dosage`}
                placeholder="Dosage"
                value={med.dosage}
                onChange={(e) => handleUpdateRow(idx, "dosage", e.target.value)}
              />
              <input
                type="text"
                className="st-input"
                aria-label={`Medicine ${idx + 1} Schedule`}
                placeholder="Schedule (e.g. Once daily)"
                value={med.frequency}
                onChange={(e) =>
                  handleUpdateRow(idx, "frequency", e.target.value)
                }
              />
              <input
                type="text"
                className="st-input"
                aria-label={`Medicine ${idx + 1} Duration`}
                placeholder="Duration"
                value={med.duration}
                onChange={(e) =>
                  handleUpdateRow(idx, "duration", e.target.value)
                }
              />
              <button
                type="button"
                className="st-btn"
                aria-label={`Remove medicine ${idx + 1}`}
                onClick={() => handleRemoveRow(idx)}
              >
                <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PrescriptionBuilderSection;
