import { Link } from "react-router-dom";

const BAND_LABELS = {
  HIGH: "High match",
  MEDIUM: "Medium match",
  LOW: "Low match",
};

const RESULT_LABELS = {
  MATCH: "Match",
  PARTIAL: "Partial",
  MISMATCH: "Different",
  NOT_COMPARED: "Left out",
};

export const FALLBACK_ID_PROOF_TYPES = [
  { value: "APAAR_CARD", label: "APAAR ID card" },
  { value: "AADHAAR_CARD", label: "Aadhaar card (see only, do not record the number)" },
  { value: "BIRTH_CERTIFICATE", label: "Birth certificate" },
  { value: "SCHOOL_ID", label: "School ID card" },
  { value: "TRANSFER_CERTIFICATE", label: "School transfer / leaving certificate" },
  { value: "MARKS_MEMO", label: "Class 10 / 12 marks memo" },
  { value: "RATION_CARD", label: "Ration card" },
  { value: "VOTER_ID", label: "Voter ID" },
  { value: "PAN_CARD", label: "PAN card" },
  { value: "DRIVING_LICENCE", label: "Driving licence" },
  { value: "PASSPORT", label: "Passport" },
  { value: "DISABILITY_CERTIFICATE", label: "Disability certificate (UDID)" },
  { value: "OTHER", label: "Other document" },
];

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toISOString().slice(0, 10);
};

// One card per possible match: score, band, and how each field compared.
function DuplicateMatchList({ matches = [], linkBase = "/portal/beneficiaries" }) {
  if (!matches.length) return null;

  return (
    <ul className="dup-match-list">
      {matches.map((match) => (
        <li key={match.beneficiaryId} className={`dup-match-card band-${match.band.toLowerCase()}`}>
          <div className="dup-match-head">
            <div>
              <strong>{match.fullName || "-"}</strong>{" "}
              <Link to={`${linkBase}/${match.beneficiaryId}`} target="_blank" rel="noreferrer">
                {match.beneficiaryId}
              </Link>
              <small>
                DOB {formatDate(match.dateOfBirth)} · Mobile {match.phone || "-"}
                {match.fatherName ? ` · Father ${match.fatherName}` : ""}
              </small>
            </div>
            <div className="dup-match-score">
              <span className={`dup-band-pill band-${match.band.toLowerCase()}`}>
                {match.score}% · {BAND_LABELS[match.band] || match.band}
              </span>
              <span className="dup-score-track" aria-hidden="true">
                <span
                  className={`dup-score-fill band-${match.band.toLowerCase()}`}
                  style={{ width: `${match.score}%` }}
                />
              </span>
            </div>
          </div>
          <table className="dup-breakdown">
            <thead>
              <tr>
                <th>Field</th>
                <th>Weight</th>
                <th>Result</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {match.breakdown.map((item) => (
                <tr key={item.field} className={`result-${item.result.toLowerCase()}`}>
                  <td>{item.label}</td>
                  <td>{item.result === "NOT_COMPARED" ? "-" : `${item.weight}%`}</td>
                  <td>{RESULT_LABELS[item.result] || item.result}</td>
                  <td>{item.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {match.notes?.length ? <p className="dup-match-notes">{match.notes.join(". ")}.</p> : null}
        </li>
      ))}
    </ul>
  );
}

// Manual ID proof check. Staff look at an original document and confirm.
// Only the last 4 characters of the document number are stored.
export function IdProofCheck({ idProof, idProofTypes, onChange, intro }) {
  const types = idProofTypes?.length ? idProofTypes : FALLBACK_ID_PROOF_TYPES;

  return (
    <fieldset className="dup-idproof">
      <legend>Manual ID proof check</legend>
      {intro ? <p>{intro}</p> : null}
      <div className="form-grid">
        <div className="form-field">
          <label className="form-label" htmlFor="idproof-type">
            Document checked<span className="required-mark">*</span>
          </label>
          <select
            id="idproof-type"
            className="form-control"
            name="documentType"
            value={idProof.documentType}
            onChange={onChange}
          >
            <option value="">Select a document</option>
            {types.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="idproof-last4">
            Last 4 characters of document number
          </label>
          <input
            id="idproof-last4"
            className="form-control"
            name="documentLast4"
            maxLength={4}
            value={idProof.documentLast4}
            onChange={onChange}
            placeholder="Optional, e.g. 4821"
            disabled={idProof.documentType === "AADHAAR_CARD"}
          />
        </div>
        <div className="form-field form-field-full">
          <label className="form-label" htmlFor="idproof-notes">
            What did the document show?
          </label>
          <input
            id="idproof-notes"
            className="form-control"
            name="notes"
            value={idProof.notes}
            onChange={onChange}
            placeholder="e.g. Different father's name; twin of the matched student"
          />
        </div>
      </div>
      <label className="dup-idproof-confirm">
        <input type="checkbox" name="verified" checked={idProof.verified} onChange={onChange} />
        <span>
          I checked the original document. This person is <strong>not</strong> the matched
          beneficiary.
        </span>
      </label>
    </fieldset>
  );
}

export default DuplicateMatchList;
