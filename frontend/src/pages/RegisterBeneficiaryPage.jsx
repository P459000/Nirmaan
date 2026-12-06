import { useState } from "react";
import { useNavigate } from "react-router-dom";
import BeneficiaryForm from "../components/BeneficiaryForm";
import { createBeneficiary } from "../services/beneficiaryService";

const payloadFromForm = (form) => ({
  firstName: form.firstName,
  lastName: form.lastName,
  dateOfBirth: form.dateOfBirth,
  phone: form.phone,
  email: form.email,
  location: {
    state: form.state,
    district: form.district,
    city: form.city,
  },
  educationLevel: form.educationLevel,
  consentGiven: form.consentGiven,
});

function RegisterBeneficiaryPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (form) => {
    try {
      setSubmitting(true);
      setError("");
      const beneficiary = await createBeneficiary(payloadFromForm(form));
      navigate(`/programme-portal/beneficiaries/${beneficiary.beneficiaryId}`);
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to register beneficiary";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <header className="page-header">
        <h2>Register Beneficiary</h2>
        <p>Create a new beneficiary profile for the programme portal</p>
      </header>

      <BeneficiaryForm
        onSubmit={handleSubmit}
        submitLabel="Register Beneficiary"
        submitting={submitting}
        serverError={error}
      />
    </section>
  );
}

export default RegisterBeneficiaryPage;
