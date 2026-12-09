import { useEffect, useState } from "react";
import { Calendar, GraduationCap, HandHeart, Mail, Map, MapPin, Phone, UserRound } from "lucide-react";
import { DONOR_TYPE_LABELS, getDonors } from "../services/donorService";

const initialState = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  aadhaarNumber: "",
  phone: "",
  email: "",
  state: "",
  district: "",
  city: "",
  educationLevel: "",
  fatherName: "",
  apaarId: "",
  donorId: "",
  consentGiven: false,
};

function BeneficiaryForm({
  initialValues,
  onSubmit,
  submitLabel,
  submitting,
  serverError,
}) {
  const [form, setForm] = useState(initialValues || initialState);
  const [donors, setDonors] = useState([]);

  useEffect(() => {
    getDonors().then(setDonors).catch(() => setDonors([]));
  }, []);

  useEffect(() => {
    if (initialValues) {
      setForm(initialValues);
    }
  }, [initialValues]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit(form);
  };

  return (
    <form className="beneficiary-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-first-name">
            First name<span className="required-mark">*</span>
          </label>
          <div className="form-control-wrap">
            <UserRound className="form-control-icon" aria-hidden="true" />
            <input id="beneficiary-first-name" className="form-control has-leading-icon" name="firstName" value={form.firstName} onChange={handleChange} required />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-last-name">Last name</label>
          <div className="form-control-wrap">
            <UserRound className="form-control-icon" aria-hidden="true" />
            <input id="beneficiary-last-name" className="form-control has-leading-icon" name="lastName" value={form.lastName} onChange={handleChange} />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-dob">
            Date of birth<span className="required-mark">*</span>
          </label>
          <div className="form-control-wrap">
            <Calendar className="form-control-icon" aria-hidden="true" />
            <input
              id="beneficiary-dob"
              className="form-control has-leading-icon"
              type="date"
              name="dateOfBirth"
              value={form.dateOfBirth}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-aadhaar">Aadhaar number</label>
          <div className="form-control-wrap">
            <UserRound className="form-control-icon" aria-hidden="true" />
            <input
              id="beneficiary-aadhaar"
              className="form-control has-leading-icon"
              name="aadhaarNumber"
              value={form.aadhaarNumber}
              onChange={handleChange}
              placeholder="123412341234"
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-phone">Phone</label>
          <div className="form-control-wrap">
            <Phone className="form-control-icon" aria-hidden="true" />
            <input
              id="beneficiary-phone"
              className="form-control has-leading-icon"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="9876543210"
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-email">Email</label>
          <div className="form-control-wrap">
            <Mail className="form-control-icon" aria-hidden="true" />
            <input
              id="beneficiary-email"
              className="form-control has-leading-icon"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="name@example.com"
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-education">
            Education level<span className="required-mark">*</span>
          </label>
          <div className="form-control-wrap">
            <GraduationCap className="form-control-icon" aria-hidden="true" />
            <input
              id="beneficiary-education"
              className="form-control has-leading-icon"
              name="educationLevel"
              value={form.educationLevel}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-father">
            Father's name
          </label>
          <div className="form-control-wrap">
            <UserRound className="form-control-icon" aria-hidden="true" />
            <input
              id="beneficiary-father"
              className="form-control has-leading-icon"
              name="fatherName"
              value={form.fatherName || ""}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-apaar">
            APAAR ID
          </label>
          <input
            id="beneficiary-apaar"
            className="form-control"
            name="apaarId"
            inputMode="numeric"
            placeholder="12-digit student ID (optional)"
            value={form.apaarId || ""}
            onChange={handleChange}
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-donor">
            Donor
          </label>
          <div className="form-control-wrap">
            <HandHeart className="form-control-icon" aria-hidden="true" />
            <select
              id="beneficiary-donor"
              className="form-control has-leading-icon"
              name="donorId"
              value={form.donorId || ""}
              onChange={handleChange}
            >
              <option value="">No donor</option>
              {donors.map((donor) => (
                <option key={donor.donorId} value={donor.donorId}>
                  {donor.name} ({DONOR_TYPE_LABELS[donor.type] || donor.type})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-state">
            State<span className="required-mark">*</span>
          </label>
          <div className="form-control-wrap">
            <Map className="form-control-icon" aria-hidden="true" />
            <input id="beneficiary-state" className="form-control has-leading-icon" name="state" value={form.state} onChange={handleChange} required />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-district">
            District<span className="required-mark">*</span>
          </label>
          <div className="form-control-wrap">
            <Map className="form-control-icon" aria-hidden="true" />
            <input id="beneficiary-district" className="form-control has-leading-icon" name="district" value={form.district} onChange={handleChange} required />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="beneficiary-city">
            City<span className="required-mark">*</span>
          </label>
          <div className="form-control-wrap">
            <MapPin className="form-control-icon" aria-hidden="true" />
            <input id="beneficiary-city" className="form-control has-leading-icon" name="city" value={form.city} onChange={handleChange} required />
          </div>
        </div>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          name="consentGiven"
          checked={form.consentGiven}
          onChange={handleChange}
        />
        Consent captured from beneficiary
      </label>

      {serverError ? <p className="error">{serverError}</p> : null}

      <button type="submit" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}

export default BeneficiaryForm;
