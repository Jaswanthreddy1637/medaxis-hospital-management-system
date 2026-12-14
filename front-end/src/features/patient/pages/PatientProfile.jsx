import { useEffect, useState } from "react";
import { useHospitalSession } from "../../shared/hospitalSessionContext.jsx";

function PatientProfile() {
  const { patient, updatePatientProfile } = useHospitalSession();
  const [phone, setPhone] = useState(patient.phone);
  const [allergies, setAllergies] = useState(patient.allergies);
  const [emergencyContact, setEmergencyContact] = useState(
    patient.emergencyContact,
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPhone(patient.phone);
    setAllergies(patient.allergies);
    setEmergencyContact(patient.emergencyContact);
    setSaved(false);
  }, [patient.mrn, patient.phone, patient.allergies, patient.emergencyContact]);

  function handleSubmit(event) {
    event.preventDefault();
    updatePatientProfile({ phone, allergies, emergencyContact });
    setSaved(true);
  }

  return (
    <div>
      <div className="pt-page-head">
        <div>
          <h1>Profile &amp; Medical Alerts</h1>
        </div>
      </div>

      {saved && (
        <div className="pt-alert is-success" role="status">
          <span>Profile and allergy alerts updated successfully.</span>
          <button
            type="button"
            className="pt-btn"
            onClick={() => setSaved(false)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="pt-grid-2">
        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Hospital Record Summary</h2>
            <span className="pt-mrn-chip">{patient.mrn}</span>
          </div>

          <div className="pt-table-wrap">
            <table className="pt-table">
              <tbody>
                <tr>
                  <th>Full Name</th>
                  <td>{patient.fullName}</td>
                </tr>
                <tr>
                  <th>Email</th>
                  <td>{patient.email}</td>
                </tr>
                <tr>
                  <th>Date of Birth</th>
                  <td className="mono-code">{patient.dob}</td>
                </tr>
                <tr>
                  <th>Gender</th>
                  <td>{patient.gender || "Not specified"}</td>
                </tr>
                <tr>
                  <th>Blood Group</th>
                  <td>
                    <strong>{patient.bloodGroup}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="pt-card">
          <div className="pt-card-head">
            <h2>Update Contact &amp; Allergies</h2>
          </div>

          <form className="pt-form" onSubmit={handleSubmit}>
            <div className="pt-field">
              <label htmlFor="prof-phone">Phone Number</label>
              <input
                id="prof-phone"
                type="tel"
                className="pt-input"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setSaved(false);
                }}
              />
            </div>

            <div className="pt-field">
              <label htmlFor="prof-allergies">Known Allergies</label>
              <input
                id="prof-allergies"
                type="text"
                className="pt-input"
                placeholder="e.g., Penicillin, Sulfa drugs, None"
                value={allergies}
                onChange={(e) => {
                  setAllergies(e.target.value);
                  setSaved(false);
                }}
              />
            </div>

            <div className="pt-field">
              <label htmlFor="prof-emergency">Emergency Contact</label>
              <input
                id="prof-emergency"
                type="text"
                className="pt-input"
                value={emergencyContact}
                onChange={(e) => {
                  setEmergencyContact(e.target.value);
                  setSaved(false);
                }}
              />
            </div>

            <button type="submit" className="pt-btn pt-btn-primary">
              Save Changes
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default PatientProfile;
