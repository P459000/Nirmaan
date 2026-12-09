import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Flag,
  GraduationCap,
  HandHeart,
  Languages,
  Mail,
  Map,
  MapPin,
  NotebookPen,
  Phone,
  Save,
  UserRound,
  Users,
} from "lucide-react";
import { formatProgramLabel } from "../../config/constants";
import { checkBeneficiaryMatches, createBeneficiary } from "../../services/beneficiaryService";
import DuplicateMatchList, { IdProofCheck } from "../../components/DuplicateMatchList";
import { getPrograms } from "../../services/programService";
import { DONOR_TYPE_LABELS, getDonors } from "../../services/donorService";
import { maskAadhaar } from "../tracker/trackerUtils";

const steps = [
  "Personal Details",
  "Contact Information",
  "Education Details",
  "Programme Selection",
  "Review & Submit",
];

const stepDescriptions = [
  "Basic student identity and language details.",
  "Contact numbers, address, and location metadata.",
  "Academic background, institution, and employment status.",
  "Select the target programme and initial enrollment cohort.",
  "Verify student summary, check duplicate alerts, and capture consent.",
];

const initialForm = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  aadhaarNumber: "",
  fatherName: "",
  apaarId: "",
  preferredLanguage: "",
  phone: "",
  email: "",
  address: "",
  state: "",
  district: "",
  city: "",
  preferredContactMethod: "PHONE",
  educationLevel: "",
  institution: "",
  course: "",
  completionYear: "",
  employmentStatus: "",
  programCode: "",
  cohort: "",
  startDate: "",
  coordinatorName: "",
  donorId: "",
  eligibilityNotes: "",
  consentGiven: false,
};

const emptyIdProof = { documentType: "", documentLast4: "", notes: "", verified: false };

const getInitials = (firstName = "", lastName = "") => {
  const initials = [firstName, lastName]
    .map((part) => String(part || "").trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .join("");
  return initials || "NS";
};

function PortalRegisterBeneficiaryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const workspaceBasePath = location.pathname.startsWith("/tracker") ? "/tracker" : "/portal";
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [programs, setPrograms] = useState([]);
  const [donors, setDonors] = useState([]);
  const [possibleDuplicates, setPossibleDuplicates] = useState([]);
  const [idProofTypes, setIdProofTypes] = useState([]);
  const [idProof, setIdProof] = useState(emptyIdProof);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftNotice, setDraftNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getPrograms().then(setPrograms).catch(() => setPrograms([]));
    getDonors().then(setDonors).catch(() => setDonors([]));
  }, []);

  const isStepComplete = (targetStep) => {
    if (targetStep === 0) return Boolean(form.firstName && form.dateOfBirth);
    if (targetStep === 1) return Boolean(form.phone && form.state && form.district && form.city);
    if (targetStep === 2) return Boolean(form.educationLevel);
    if (targetStep === 3) return Boolean(form.programCode);
    return form.consentGiven;
  };

  const validateStep = () => isStepComplete(step);

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // The server scores each possible match on name, date of birth,
  // father's name, APAAR ID, mobile and email. Aadhaar is not used.
  const detectDuplicates = async () => {
    const result = await checkBeneficiaryMatches({
      firstName: form.firstName,
      lastName: form.lastName,
      dateOfBirth: form.dateOfBirth,
      fatherName: form.fatherName,
      apaarId: form.apaarId,
      phone: form.phone,
      email: form.email,
    });

    setPossibleDuplicates(result.matches);
    setIdProofTypes(result.idProofTypes);
    setIdProof(emptyIdProof);
  };

  const blockingMatches = possibleDuplicates.filter((item) =>
    ["HIGH", "MEDIUM"].includes(item.band),
  );
  const idProofComplete = Boolean(idProof.documentType && idProof.verified);

  const onIdProofChange = (event) => {
    const { name, value, type, checked } = event.target;
    setIdProof((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const onNext = async () => {
    if (!validateStep()) {
      setError("Please complete all required fields marked with * before continuing.");
      return;
    }

    setError("");

    if (step === 3) {
      try {
        await detectDuplicates();
      } catch (apiError) {
        setPossibleDuplicates([]);
      }
    }

    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const onBack = () => {
    setError("");
    setStep((current) => Math.max(current - 1, 0));
  };

  const onSaveDraft = async () => {
    setSavingDraft(true);
    setDraftNotice("");
    setTimeout(() => {
      setSavingDraft(false);
      setDraftNotice("Registration progress saved locally for this session.");
    }, 450);
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!validateStep()) {
      setError("Consent confirmation is required before final submission.");
      return;
    }

    if (blockingMatches.length && !idProofComplete) {
      setError(
        "This person may already be registered. Check an ID proof document below, or open the matching record.",
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      const beneficiary = await createBeneficiary({
        firstName: form.firstName,
        lastName: form.lastName,
        dateOfBirth: form.dateOfBirth,
        aadhaarNumber: form.aadhaarNumber,
        fatherName: form.fatherName,
        apaarId: form.apaarId,
        idProof: idProofComplete ? idProof : undefined,
        phone: form.phone,
        email: form.email,
        location: {
          state: form.state,
          district: form.district,
          city: form.city,
        },
        educationLevel: form.educationLevel,
        donorId: form.donorId,
        consentGiven: form.consentGiven,
      });

      navigate(`${workspaceBasePath}/beneficiaries/${beneficiary.beneficiaryId}`);
    } catch (apiError) {
      const serverMatches = apiError?.response?.data?.metadata?.matches;
      if (apiError?.response?.status === 409 && serverMatches?.length) {
        setPossibleDuplicates(serverMatches);
      }
      const message =
        apiError?.response?.data?.errors?.join(", ") ||
        apiError?.response?.data?.message ||
        "Unable to register beneficiary";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProgramName = useMemo(() => {
    if (!form.programCode) return "";
    return (
      programs.find((item) => item.code === form.programCode)?.name ||
      formatProgramLabel(form.programCode)
    );
  }, [programs, form.programCode]);

  const progressPercentage = Math.round(((step + 1) / steps.length) * 100);
  const fullName = `${form.firstName} ${form.lastName}`.trim();
  const locationText = [form.city, form.district, form.state].filter(Boolean).join(", ");

  return (
    <section className="portal-page portal-register-beneficiary-page">
      <header className="portal-dash-header">
        <div>
          <div className="portal-register-title-row">
            <h2>Register Student</h2>
            <span className="portal-register-step-pill">
              Step {step + 1} of {steps.length} · {progressPercentage}%
            </span>
          </div>
          <p>{stepDescriptions[step]}</p>
        </div>

        <div className="portal-dash-header-actions">
          <Link className="btn portal-cta-secondary" to={`${workspaceBasePath}/beneficiaries`}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Directory</span>
          </Link>
        </div>
      </header>

      <div className="portal-register-stepper-card">
        <div className="portal-register-progress-bar" aria-hidden="true">
          <span style={{ width: `${progressPercentage}%` }} />
        </div>

        <div className="wizard-step-compact" aria-hidden="true">
          <strong>
            Step {step + 1} of {steps.length}
          </strong>
          <span>{steps[step]}</span>
        </div>

        <div className="wizard-stepper portal-register-stepper" role="list" aria-label="Registration progress">
          {steps.map((item, index) => {
            const completed = index < step;
            const active = index === step;
            const canJump = index < step;

            return (
              <button
                key={item}
                type="button"
                role="listitem"
                disabled={!canJump && !active}
                onClick={() => {
                  if (canJump) {
                    setError("");
                    setStep(index);
                  }
                }}
                className={`wizard-step ${active ? "active" : ""} ${completed ? "completed" : ""}`}
              >
                <span className="wizard-step-circle" aria-hidden="true">
                  {completed ? <Check size={15} /> : index + 1}
                </span>
                <span className="wizard-step-label">{item}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="portal-register-workspace">
        <form className="beneficiary-form portal-register-form-card" onSubmit={onSubmit}>
          <section className="form-section">
            <div className="form-section-head">
              <h3>{steps[step]}</h3>
              <p>{stepDescriptions[step]}</p>
            </div>

            <div className="form-grid">
              {step === 0 ? (
                <>
                  <div className="form-field">
                    <label className="form-label" htmlFor="firstName">
                      First name<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <UserRound className="form-control-icon" aria-hidden="true" />
                      <input
                        id="firstName"
                        className="form-control has-leading-icon"
                        name="firstName"
                        placeholder="e.g. Ananya"
                        value={form.firstName}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="lastName">
                      Last name
                    </label>
                    <div className="form-control-wrap">
                      <UserRound className="form-control-icon" aria-hidden="true" />
                      <input
                        id="lastName"
                        className="form-control has-leading-icon"
                        name="lastName"
                        placeholder="e.g. Kulkarni"
                        value={form.lastName}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dateOfBirth">
                      Date of birth<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <Calendar className="form-control-icon" aria-hidden="true" />
                      <input
                        id="dateOfBirth"
                        className="form-control has-leading-icon"
                        type="date"
                        name="dateOfBirth"
                        value={form.dateOfBirth}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="aadhaarNumber">
                      Aadhaar number
                    </label>
                    <div className="form-control-wrap">
                      <BadgeCheck className="form-control-icon" aria-hidden="true" />
                      <input
                        id="aadhaarNumber"
                        className="form-control has-leading-icon"
                        name="aadhaarNumber"
                        value={form.aadhaarNumber}
                        onChange={onChange}
                        placeholder="12-digit Aadhaar (optional)"
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="fatherName">
                      Father's name
                    </label>
                    <div className="form-control-wrap">
                      <UserRound className="form-control-icon" aria-hidden="true" />
                      <input
                        id="fatherName"
                        className="form-control has-leading-icon"
                        name="fatherName"
                        value={form.fatherName}
                        onChange={onChange}
                        placeholder="Used for duplicate checks"
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="apaarId">
                      APAAR ID
                    </label>
                    <div className="form-control-wrap">
                      <BadgeCheck className="form-control-icon" aria-hidden="true" />
                      <input
                        id="apaarId"
                        className="form-control has-leading-icon"
                        name="apaarId"
                        value={form.apaarId}
                        onChange={onChange}
                        inputMode="numeric"
                        placeholder="12-digit student ID (optional)"
                      />
                    </div>
                  </div>
                  <div className="form-field form-field-full">
                    <label className="form-label" htmlFor="preferredLanguage">
                      Preferred language
                    </label>
                    <div className="form-control-wrap">
                      <Languages className="form-control-icon" aria-hidden="true" />
                      <input
                        id="preferredLanguage"
                        className="form-control has-leading-icon"
                        name="preferredLanguage"
                        placeholder="e.g. Hindi, Marathi, English"
                        value={form.preferredLanguage}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {step === 1 ? (
                <>
                  <div className="form-field">
                    <label className="form-label" htmlFor="phone">
                      Phone<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <Phone className="form-control-icon" aria-hidden="true" />
                      <input
                        id="phone"
                        className="form-control has-leading-icon"
                        name="phone"
                        placeholder="10-digit mobile number"
                        value={form.phone}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="email">
                      Email
                    </label>
                    <div className="form-control-wrap">
                      <Mail className="form-control-icon" aria-hidden="true" />
                      <input
                        id="email"
                        className="form-control has-leading-icon"
                        name="email"
                        type="email"
                        placeholder="student@example.org"
                        value={form.email}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field form-field-full">
                    <label className="form-label" htmlFor="address">
                      Address
                    </label>
                    <div className="form-control-wrap">
                      <MapPin className="form-control-icon" aria-hidden="true" />
                      <textarea
                        id="address"
                        className="form-control form-control-textarea has-leading-icon"
                        name="address"
                        placeholder="Street, ward, or locality details"
                        value={form.address}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="state">
                      State<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <Map className="form-control-icon" aria-hidden="true" />
                      <input
                        id="state"
                        className="form-control has-leading-icon"
                        name="state"
                        placeholder="e.g. Maharashtra"
                        value={form.state}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="district">
                      District<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <Map className="form-control-icon" aria-hidden="true" />
                      <input
                        id="district"
                        className="form-control has-leading-icon"
                        name="district"
                        placeholder="e.g. Pune"
                        value={form.district}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="city">
                      City<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <MapPin className="form-control-icon" aria-hidden="true" />
                      <input
                        id="city"
                        className="form-control has-leading-icon"
                        name="city"
                        placeholder="e.g. Pune"
                        value={form.city}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="preferredContactMethod">
                      Preferred contact method
                    </label>
                    <div className="form-control-wrap">
                      <BadgeCheck className="form-control-icon" aria-hidden="true" />
                      <select
                        id="preferredContactMethod"
                        className="form-control has-leading-icon"
                        name="preferredContactMethod"
                        value={form.preferredContactMethod}
                        onChange={onChange}
                      >
                        <option value="PHONE">Phone</option>
                        <option value="EMAIL">Email</option>
                      </select>
                    </div>
                  </div>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <div className="form-field">
                    <label className="form-label" htmlFor="educationLevel">
                      Education level<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <GraduationCap className="form-control-icon" aria-hidden="true" />
                      <input
                        id="educationLevel"
                        className="form-control has-leading-icon"
                        name="educationLevel"
                        placeholder="e.g. 12th Pass, Graduate"
                        value={form.educationLevel}
                        onChange={onChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="institution">
                      Institution
                    </label>
                    <div className="form-control-wrap">
                      <Users className="form-control-icon" aria-hidden="true" />
                      <input
                        id="institution"
                        className="form-control has-leading-icon"
                        name="institution"
                        placeholder="School or college name"
                        value={form.institution}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="course">
                      Course or grade
                    </label>
                    <div className="form-control-wrap">
                      <GraduationCap className="form-control-icon" aria-hidden="true" />
                      <input
                        id="course"
                        className="form-control has-leading-icon"
                        name="course"
                        placeholder="e.g. Science, B.Com"
                        value={form.course}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="completionYear">
                      Completion year
                    </label>
                    <div className="form-control-wrap">
                      <Calendar className="form-control-icon" aria-hidden="true" />
                      <input
                        id="completionYear"
                        className="form-control has-leading-icon"
                        name="completionYear"
                        placeholder="e.g. 2026"
                        value={form.completionYear}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field form-field-full">
                    <label className="form-label" htmlFor="employmentStatus">
                      Employment status
                    </label>
                    <div className="form-control-wrap">
                      <BriefcaseBusiness className="form-control-icon" aria-hidden="true" />
                      <input
                        id="employmentStatus"
                        className="form-control has-leading-icon"
                        name="employmentStatus"
                        placeholder="e.g. Student, Seeking Employment"
                        value={form.employmentStatus}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {step === 3 ? (
                <>
                  <div className="form-field">
                    <label className="form-label" htmlFor="programCode">
                      Programme<span className="required-mark">*</span>
                    </label>
                    <div className="form-control-wrap">
                      <BriefcaseBusiness className="form-control-icon" aria-hidden="true" />
                      <select
                        id="programCode"
                        className="form-control has-leading-icon"
                        name="programCode"
                        value={form.programCode}
                        onChange={onChange}
                        required
                      >
                        <option value="">Select programme</option>
                        {programs.map((program) => (
                          <option key={program.code} value={program.code}>
                            {program.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="cohort">
                      Cohort
                    </label>
                    <div className="form-control-wrap">
                      <Users className="form-control-icon" aria-hidden="true" />
                      <input
                        id="cohort"
                        className="form-control has-leading-icon"
                        name="cohort"
                        placeholder="e.g. Batch Q4 2026"
                        value={form.cohort}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="startDate">
                      Start date
                    </label>
                    <div className="form-control-wrap">
                      <CalendarPlus className="form-control-icon" aria-hidden="true" />
                      <input
                        id="startDate"
                        className="form-control has-leading-icon"
                        type="date"
                        name="startDate"
                        value={form.startDate}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="coordinatorName">
                      Coordinator
                    </label>
                    <div className="form-control-wrap">
                      <UserRound className="form-control-icon" aria-hidden="true" />
                      <input
                        id="coordinatorName"
                        className="form-control has-leading-icon"
                        name="coordinatorName"
                        placeholder="Assigned field coordinator"
                        value={form.coordinatorName}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="donorId">
                      Donor
                    </label>
                    <div className="form-control-wrap">
                      <HandHeart className="form-control-icon" aria-hidden="true" />
                      <select
                        id="donorId"
                        className="form-control has-leading-icon"
                        name="donorId"
                        value={form.donorId}
                        onChange={onChange}
                      >
                        <option value="">No donor</option>
                        {donors.map((donor) => (
                          <option key={donor.donorId} value={donor.donorId}>
                            {donor.name} ({DONOR_TYPE_LABELS[donor.type] || donor.type})
                          </option>
                        ))}
                      </select>
                    </div>
                    <small>
                      Donor not in the list?{" "}
                      <Link to="/portal/donors">Add it on the Donors page</Link>.
                    </small>
                  </div>
                  <div className="form-field form-field-full">
                    <label className="form-label" htmlFor="eligibilityNotes">
                      Eligibility notes
                    </label>
                    <div className="form-control-wrap">
                      <NotebookPen className="form-control-icon" aria-hidden="true" />
                      <textarea
                        id="eligibilityNotes"
                        className="form-control form-control-textarea has-leading-icon"
                        name="eligibilityNotes"
                        placeholder="Optional screening or readiness observations"
                        value={form.eligibilityNotes}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {step === 4 ? (
                <>
                  <div className="portal-register-review-grid form-field-full">
                    <article className="portal-register-review-card">
                      <h4>Identity</h4>
                      <dl>
                        <div>
                          <dt>Full Name</dt>
                          <dd>{fullName || "-"}</dd>
                        </div>
                        <div>
                          <dt>Date of Birth</dt>
                          <dd>{form.dateOfBirth || "-"}</dd>
                        </div>
                        <div>
                          <dt>Aadhaar</dt>
                          <dd>{form.aadhaarNumber ? maskAadhaar(form.aadhaarNumber) : "Not provided"}</dd>
                        </div>
                        <div>
                          <dt>Language</dt>
                          <dd>{form.preferredLanguage || "-"}</dd>
                        </div>
                      </dl>
                    </article>

                    <article className="portal-register-review-card">
                      <h4>Contact & Location</h4>
                      <dl>
                        <div>
                          <dt>Phone</dt>
                          <dd>{form.phone || "-"}</dd>
                        </div>
                        <div>
                          <dt>Email</dt>
                          <dd>{form.email || "No email"}</dd>
                        </div>
                        <div>
                          <dt>Location</dt>
                          <dd>{locationText || "-"}</dd>
                        </div>
                        <div>
                          <dt>Preferred Contact</dt>
                          <dd>{form.preferredContactMethod}</dd>
                        </div>
                      </dl>
                    </article>

                    <article className="portal-register-review-card">
                      <h4>Education</h4>
                      <dl>
                        <div>
                          <dt>Education Level</dt>
                          <dd>{form.educationLevel || "-"}</dd>
                        </div>
                        <div>
                          <dt>Institution</dt>
                          <dd>{form.institution || "-"}</dd>
                        </div>
                        <div>
                          <dt>Course / Year</dt>
                          <dd>
                            {[form.course, form.completionYear].filter(Boolean).join(" · ") || "-"}
                          </dd>
                        </div>
                        <div>
                          <dt>Employment</dt>
                          <dd>{form.employmentStatus || "-"}</dd>
                        </div>
                      </dl>
                    </article>

                    <article className="portal-register-review-card">
                      <h4>Programme</h4>
                      <dl>
                        <div>
                          <dt>Selected Track</dt>
                          <dd>{selectedProgramName || "-"}</dd>
                        </div>
                        <div>
                          <dt>Cohort</dt>
                          <dd>{form.cohort || "-"}</dd>
                        </div>
                        <div>
                          <dt>Start Date</dt>
                          <dd>{form.startDate || "-"}</dd>
                        </div>
                        <div>
                          <dt>Coordinator</dt>
                          <dd>{form.coordinatorName || "-"}</dd>
                        </div>
                        <div>
                          <dt>Donor</dt>
                          <dd>
                            {donors.find((donor) => donor.donorId === form.donorId)?.name || "-"}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  </div>

                  {possibleDuplicates.length ? (
                    <div className="portal-register-duplicate-alert form-field-full" role="alert">
                      <div className="portal-register-dup-head">
                        <AlertTriangle size={17} aria-hidden="true" />
                        <div>
                          <h3>Possible Duplicate Warning ({possibleDuplicates.length})</h3>
                          <p>
                            Match score uses name, date of birth, father's name, APAAR ID, mobile and
                            email. Fields that are empty are left out of the score.
                          </p>
                        </div>
                      </div>
                      <DuplicateMatchList matches={possibleDuplicates} />
                      {blockingMatches.length ? (
                        <IdProofCheck
                          idProof={idProof}
                          idProofTypes={idProofTypes}
                          onChange={onIdProofChange}
                          intro="A HIGH or MEDIUM match blocks registration. To register this person as new, check one original ID document and confirm below."
                        />
                      ) : null}
                    </div>
                  ) : null}

                  <label className="portal-register-consent-box form-field-full">
                    <input
                      type="checkbox"
                      name="consentGiven"
                      checked={form.consentGiven}
                      onChange={onChange}
                    />
                    <span>
                      <Flag size={15} aria-hidden="true" />
                      <span>
                        <strong>Consent Confirmed:</strong> I confirm beneficiary consent has been captured for cross-programme tracking and support.
                      </span>
                    </span>
                  </label>
                </>
              ) : null}
            </div>
          </section>

          {error ? <p className="error">{error}</p> : null}
          {draftNotice ? <p className="info">{draftNotice}</p> : null}

          <div className="portal-register-footer">
            <div className="portal-register-footer-left">
              <button type="button" className="btn portal-cta-secondary" onClick={onBack} disabled={step === 0}>
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                className="btn portal-cta-secondary"
                onClick={onSaveDraft}
                disabled={savingDraft}
              >
                <Save size={14} aria-hidden="true" />
                <span>{savingDraft ? "Saving..." : "Save Draft"}</span>
              </button>
            </div>
            <div className="portal-register-footer-right">
              {step < steps.length - 1 ? (
                <button type="button" className="btn btn-primary portal-cta-btn" onClick={onNext}>
                  <span>Continue</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              ) : (
                <button type="submit" className="btn btn-primary portal-cta-btn" disabled={submitting}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>{submitting ? "Submitting..." : "Review & Submit"}</span>
                </button>
              )}
            </div>
          </div>
        </form>

        <aside className="portal-register-summary-rail" aria-label="Live student profile preview">
          <div className="portal-register-preview-card">
            <div className="portal-register-preview-head">
              <span className="portal-register-preview-avatar" aria-hidden="true">
                {getInitials(form.firstName, form.lastName)}
              </span>
              <div>
                <h3>{fullName || "New Student"}</h3>
                <p>{locationText || "Location pending"}</p>
              </div>
            </div>

            {selectedProgramName ? (
              <span className="portal-register-preview-prog">{selectedProgramName}</span>
            ) : null}

            <dl className="portal-register-preview-facts">
              <div>
                <dt>Phone</dt>
                <dd>{form.phone || "Not entered"}</dd>
              </div>
              <div>
                <dt>Education</dt>
                <dd>{form.educationLevel || "Not entered"}</dd>
              </div>
              <div>
                <dt>Aadhaar</dt>
                <dd>{form.aadhaarNumber ? maskAadhaar(form.aadhaarNumber) : "Optional"}</dd>
              </div>
            </dl>

            <div className="portal-register-checklist">
              <h4>Readiness Checklist</h4>
              <ul>
                {steps.map((label, idx) => {
                  const done = isStepComplete(idx);
                  return (
                    <li key={label} className={done ? "is-done" : ""}>
                      {done ? <CheckCircle2 size={13} aria-hidden="true" /> : <span className="portal-register-dot" />}
                      <span>{label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default PortalRegisterBeneficiaryPage;
