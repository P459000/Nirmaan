import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import BeneficiaryForm from "../../components/BeneficiaryForm";
import { getBeneficiaryById, updateBeneficiary } from "../../services/beneficiaryService";
import { getBeneficiaryEnrollments } from "../../services/enrollmentService";
import { formatProgramLabel } from "../../config/constants";
import { useAuth } from "../../context/AuthContext";

const toStatusClassName = (status = "") =>
  `portal-status-chip portal-status-${String(status).toLowerCase().replace(/_/g, "-")}`;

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
  fatherName: beneficiary.fatherName || "",
  apaarId: beneficiary.apaarId || "",
  donorId: beneficiary.donorId || "",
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
  fatherName: form.fatherName,
  apaarId: form.apaarId,
  donorId: form.donorId,
  consentGiven: form.consentGiven,
});

function PortalBeneficiaryDetailPage() {
  const { canEdit } = useAuth();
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
    <section className="portal-page portal-beneficiary-detail-page">
      <header className="page-header">
        <h2>{beneficiary.beneficiaryId}</h2>
        <p>Registration details, source enrolments, milestones, and status updates</p>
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
        <div>
          <h4>Donor</h4>
          <p>{beneficiary.donorName || "-"}</p>
        </div>
        <div>
          <h4>Father's name</h4>
          <p>{beneficiary.fatherName || "-"}</p>
        </div>
        <div>
          <h4>APAAR ID</h4>
          <p>{beneficiary.apaarId || "-"}</p>
        </div>
        {beneficiary.identityVerification ? (
          <div>
            <h4>ID proof checked</h4>
            <p>{beneficiary.identityVerification.label}</p>
            <small>
              by {beneficiary.identityVerification.checkedBy}
              {beneficiary.identityVerification.reason === "POSSIBLE_DUPLICATE_OVERRIDE"
                ? " · registered despite a possible duplicate"
                : ""}
            </small>
          </div>
        ) : null}
      </div>

      <div className="section-head">
        <h3>Source Enrolments</h3>
        {canEdit ? (
          <Link className="inline-link" to={`/portal/enrollments/new?beneficiaryId=${beneficiary.beneficiaryId}`}>
            Create enrolment
          </Link>
        ) : null}
      </div>

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Programme</th>
              <th>Enrolment ID</th>
              <th>Enrolment Date</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Milestone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.length ? (
              enrollments.map((item) => (
                <tr key={item.enrollmentId}>
                  <td>{formatProgramLabel(item.programCode)}</td>
                  <td>{item.enrollmentId}</td>
                  <td>{item.enrollmentDate?.slice(0, 10)}</td>
                  <td>
                    <span className={toStatusClassName(item.status)}>{item.status}</span>
                  </td>
                  <td>
                    <span className="portal-progress-pill">{item.completionPercentage}%</span>
                  </td>
                  <td>{item.currentMilestone || "-"}</td>
                  <td>
                    <div className="table-actions portal-row-actions">
                      <Link to={`/portal/enrollments/${item.enrollmentId}`}>View</Link>
                      {canEdit ? (
                        <Link to={`/portal/enrollments/${item.enrollmentId}/update-status`}>Update status</Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7}>No enrolment history yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {canEdit ? (
        <BeneficiaryForm
          initialValues={initialValues}
          onSubmit={handleUpdate}
          submitLabel="Update Beneficiary"
          submitting={saving}
          serverError={saveError}
        />
      ) : null}

      <Link className="inline-link" to="/portal/beneficiaries">
        Back to beneficiaries
      </Link>
    </section>
  );
}

export default PortalBeneficiaryDetailPage;
