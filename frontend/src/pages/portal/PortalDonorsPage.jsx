import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Eye, HandHeart, Plus, UserRound, X } from "lucide-react";
import {
  DONOR_TYPE_LABELS,
  createDonor,
  getDonorById,
  getDonors,
} from "../../services/donorService";
import { useAuth } from "../../context/AuthContext";

const emptyForm = { name: "", type: "ORGANISATION", phone: "", email: "", notes: "" };

const errorText = (apiError, fallback) =>
  apiError?.response?.data?.errors?.join(", ") ||
  apiError?.response?.data?.message ||
  fallback;

function PortalDonorsPage() {
  const { canEdit } = useAuth();
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [selectedError, setSelectedError] = useState("");

  const loadDonors = async () => {
    try {
      setLoading(true);
      setDonors(await getDonors());
      setError("");
    } catch (apiError) {
      setError(errorText(apiError, "Unable to fetch donors"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonors();
  }, []);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setFormError("");
      await createDonor(form);
      setForm(emptyForm);
      setShowForm(false);
      await loadDonors();
    } catch (apiError) {
      setFormError(errorText(apiError, "Unable to create donor"));
    } finally {
      setSaving(false);
    }
  };

  const onView = async (donorId) => {
    try {
      setSelectedError("");
      setSelected(await getDonorById(donorId));
    } catch (apiError) {
      setSelected(null);
      setSelectedError(errorText(apiError, "Unable to load donor"));
    }
  };

  return (
    <section className="portal-page portal-donors-page">
      <header className="portal-dash-header">
        <div>
          <h2>Donors</h2>
          <p>Individuals and organisations that sponsor beneficiaries</p>
        </div>
        <div className="portal-dash-header-actions" hidden={!canEdit}>
          <button
            type="button"
            className="btn btn-primary portal-cta-btn"
            onClick={() => setShowForm((prev) => !prev)}
          >
            {showForm ? <X size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            {showForm ? "Cancel" : "Add Donor"}
          </button>
        </div>
      </header>

      {showForm ? (
        <form className="beneficiary-form" onSubmit={onSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="donor-name">
                Name<span className="required-mark">*</span>
              </label>
              <div className="form-control-wrap">
                <HandHeart className="form-control-icon" aria-hidden="true" />
                <input
                  id="donor-name"
                  className="form-control has-leading-icon"
                  name="name"
                  placeholder="Person or organisation name"
                  value={form.name}
                  onChange={onChange}
                  required
                />
              </div>
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="donor-type">
                Type<span className="required-mark">*</span>
              </label>
              <select
                id="donor-type"
                className="form-control"
                name="type"
                value={form.type}
                onChange={onChange}
              >
                <option value="ORGANISATION">Organisation</option>
                <option value="INDIVIDUAL">Individual</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="donor-phone">
                Phone
              </label>
              <input
                id="donor-phone"
                className="form-control"
                name="phone"
                placeholder="10-digit mobile"
                value={form.phone}
                onChange={onChange}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="donor-email">
                Email
              </label>
              <input
                id="donor-email"
                className="form-control"
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
              />
            </div>
            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="donor-notes">
                Notes
              </label>
              <textarea
                id="donor-notes"
                className="form-control form-control-textarea"
                name="notes"
                placeholder="Optional: CSR programme, sponsorship terms"
                value={form.notes}
                onChange={onChange}
              />
            </div>
          </div>
          {formError ? <p className="error">{formError}</p> : null}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Donor"}
          </button>
        </form>
      ) : null}

      {loading ? <p className="info">Loading donors...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Donor</th>
              <th>Type</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Beneficiaries</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {donors.length ? (
              donors.map((donor) => (
                <tr key={donor.donorId}>
                  <td>
                    <strong>{donor.name}</strong>
                    <br />
                    <small>{donor.donorId}</small>
                  </td>
                  <td>
                    <span className="portal-edu-pill">
                      {donor.type === "INDIVIDUAL" ? (
                        <UserRound size={12} aria-hidden="true" />
                      ) : (
                        <Building2 size={12} aria-hidden="true" />
                      )}{" "}
                      {DONOR_TYPE_LABELS[donor.type] || donor.type}
                    </span>
                  </td>
                  <td>{donor.phone || "-"}</td>
                  <td>{donor.email || "-"}</td>
                  <td>{donor.beneficiaryCount}</td>
                  <td>
                    <button
                      type="button"
                      className="tracker-view-profile-btn"
                      onClick={() => onView(donor.donorId)}
                    >
                      <Eye size={13} aria-hidden="true" />
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>{loading ? "" : "No donors yet. Add the first donor."}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedError ? <p className="error">{selectedError}</p> : null}

      {selected ? (
        <article className="beneficiary-form portal-donor-detail">
          <div className="section-head">
            <h3>
              {selected.name} · {selected.beneficiaryCount} beneficiar
              {selected.beneficiaryCount === 1 ? "y" : "ies"}
            </h3>
            <button type="button" className="btn" onClick={() => setSelected(null)}>
              <X size={14} aria-hidden="true" /> Close
            </button>
          </div>
          {selected.notes ? <p>{selected.notes}</p> : null}
          <div className="table-wrap">
            <table className="beneficiary-table">
              <thead>
                <tr>
                  <th>Beneficiary</th>
                  <th>Education</th>
                  <th>Location</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {selected.beneficiaries.length ? (
                  selected.beneficiaries.map((item) => (
                    <tr key={item.beneficiaryId}>
                      <td>
                        <strong>{item.fullName || "-"}</strong>
                        <br />
                        <small>{item.beneficiaryId}</small>
                      </td>
                      <td>{item.educationLevel || "-"}</td>
                      <td>
                        {[item.location?.city, item.location?.state].filter(Boolean).join(", ") ||
                          "-"}
                      </td>
                      <td>
                        <Link
                          className="tracker-view-profile-btn"
                          to={`/portal/beneficiaries/${item.beneficiaryId}`}
                        >
                          <Eye size={13} aria-hidden="true" />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>This donor supports no beneficiaries yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      ) : null}
    </section>
  );
}

export default PortalDonorsPage;
