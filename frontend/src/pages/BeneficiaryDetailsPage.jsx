import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import BeneficiaryForm from "../components/BeneficiaryForm";
import {
  getBeneficiaryById,
  updateBeneficiary,
} from "../services/beneficiaryService";
import { getBeneficiaryEnrollments } from "../services/enrollmentService";

const toFormValues = (beneficiary) => ({
  firstName: beneficiary.firstName || "",
  lastName: beneficiary.lastName || "",
  dateOfBirth: beneficiary.dateOfBirth ? beneficiary.dateOfBirth.slice(0, 10) : "",
  aadhaarNumber: beneficiary.aadhaarNumber || "",
  phone: beneficiary.phone || "",
  email: beneficiary.email || "",
  state: beneficiary.location?.state || "",
  district: beneficiary.location?.district || "",
  city: beneficiary.location?.city || "",
  educationLevel: beneficiary.educationLevel || "",
  consentGiven: beneficiary.consentGiven === true,
});

const toPayload = (form) => ({
  firstName: form.firstName,
  lastName: form.lastName,
  dateOfBirth: form.dateOfBirth,
  aadhaarNumber: form.aadhaarNumber,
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

function BeneficiaryDetailsPage() {
  const { beneficiaryId } = useParams();
  const [beneficiary, setBeneficiary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [enrollments, setEnrollments] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await getBeneficiaryById(beneficiaryId);
        setBeneficiary(data);
        const enrollmentData = await getBeneficiaryEnrollments(beneficiaryId);
        setEnrollments(enrollmentData);
      } catch (apiError) {
        setError("Unable to fetch beneficiary details");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [beneficiaryId]);

  const initialValues = useMemo(() => {
    if (!beneficiary) {
      return undefined;
    }

    return toFormValues(beneficiary);
  }, [beneficiary]);

  const handleUpdate = async (form) => {
    try {
      setSaving(true);
      setSaveError("");
      const updated = await updateBeneficiary(beneficiaryId, toPayload(form));
      setBeneficiary(updated);
    } catch (apiError) {
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to update beneficiary";
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="info">Loading beneficiary details...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  return (
    <section>
      <header className="page-header">
        <h2>{beneficiary.beneficiaryId}</h2>
        <p>Edit beneficiary details and verify registration information</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Name</h4>
          <p>{`${beneficiary.firstName} ${beneficiary.lastName || ""}`.trim()}</p>
        </div>
        <div>
          <h4>Aadhaar</h4>
          <p>{beneficiary.aadhaarNumber || "-"}</p>
        </div>
        <div>
          <h4>Phone</h4>
          <p>{beneficiary.phone || "-"}</p>
        </div>
        <div>
          <h4>Email</h4>
          <p>{beneficiary.email || "-"}</p>
        </div>
      </div>

      <div className="section-head">
        <h3>Programme History</h3>
        <Link
          className="inline-link"
          to={`/programme-portal/enrollments?beneficiaryId=${beneficiary.beneficiaryId}`}
        >
          Enrol in programme
        </Link>
      </div>

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Programme</th>
              <th>Enrolment ID</th>
              <th>Enrolment Date</th>
              <th>Current Status</th>
              <th>Progress</th>
              <th>Milestone</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.length ? (
              enrollments.map((item) => (
                <tr key={item.enrollmentId}>
                  <td>{item.programCode}</td>
                  <td>{item.enrollmentId}</td>
                  <td>{item.enrollmentDate?.slice(0, 10)}</td>
                  <td>{item.status}</td>
                  <td>{item.completionPercentage}%</td>
                  <td>{item.currentMilestone || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>No enrolment history yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <BeneficiaryForm
        initialValues={initialValues}
        onSubmit={handleUpdate}
        submitLabel="Update Beneficiary"
        submitting={saving}
        serverError={saveError}
      />

      <Link className="inline-link" to="/programme-portal/beneficiaries">
        Back to beneficiaries
      </Link>
    </section>
  );
}

export default BeneficiaryDetailsPage;
