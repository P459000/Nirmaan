import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Download, FileText } from "lucide-react";
import { formatProgramLabel } from "../../config/constants";
import { formatDateTime } from "./trackerUtils";

const buildStepDocuments = (stage, index) => {
  const progress = Number(stage.progress || 0);
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - (index + 1) * 14);

  const docs = [
    {
      documentId: `${stage.programCode}-enrollment`,
      type: "ENROLLMENT_PACKET",
      label: `${stage.label} Enrollment Packet`,
      fileName: `${stage.programCode.toLowerCase()}-enrollment-packet.pdf`,
      programCode: stage.programCode,
      status: stage.status === "NOT_STARTED" ? "PENDING" : "VERIFIED",
      uploadedAt: baseDate.toISOString(),
      sourceSystem: "PROGRAMME_PORTAL",
      note: "Application form, guardian consent and onboarding checklist.",
    },
    {
      documentId: `${stage.programCode}-attendance`,
      type: "ATTENDANCE_REPORT",
      label: `${stage.label} Attendance Evidence`,
      fileName: `${stage.programCode.toLowerCase()}-attendance-report.pdf`,
      programCode: stage.programCode,
      status: progress >= 25 ? "VERIFIED" : "PENDING",
      uploadedAt: baseDate.toISOString(),
      sourceSystem: "TRACKER",
      note: "Monthly attendance tracker signed by programme coordinator.",
    },
  ];

  if (progress >= 35) {
    docs.push({
      documentId: `${stage.programCode}-milestone`,
      type: "MILESTONE_LOG",
      label: `${stage.label} Milestone Log`,
      fileName: `${stage.programCode.toLowerCase()}-milestone-log.pdf`,
      programCode: stage.programCode,
      status: "VERIFIED",
      uploadedAt: baseDate.toISOString(),
      sourceSystem: "TRACKER",
      note: "Milestone completion tracker with faculty verifier notes.",
    });
  }

  if (progress >= 60) {
    docs.push({
      documentId: `${stage.programCode}-assessment`,
      type: "ASSESSMENT_REPORT",
      label: `${stage.label} Assessment Report`,
      fileName: `${stage.programCode.toLowerCase()}-assessment-report.pdf`,
      programCode: stage.programCode,
      status: "VERIFIED",
      uploadedAt: baseDate.toISOString(),
      sourceSystem: "TRACKER",
      note: "Mid-term evaluation and competency scorecard.",
    });
  }

  if (progress >= 90 || String(stage.status).toUpperCase() === "COMPLETED") {
    docs.push({
      documentId: `${stage.programCode}-completion`,
      type: "COMPLETION_CERTIFICATE",
      label: `${stage.label} Completion Certificate`,
      fileName: `${stage.programCode.toLowerCase()}-completion-certificate.pdf`,
      programCode: stage.programCode,
      status: "ISSUED",
      uploadedAt: baseDate.toISOString(),
      sourceSystem: "PROGRAMME_PORTAL",
      note: "Final certificate issued after completion approval.",
    });
  }

  return docs;
};

const normalizeBackendDocuments = (documents = []) =>
  documents.map((doc, index) => ({
    ...doc,
    documentId: doc.documentId || `doc-${index}`,
    fileName: doc.fileName || `${String(doc.type || "document").toLowerCase()}-${index + 1}.pdf`,
    note: doc.note || "Imported from integration pipeline.",
  }));

function TrackerBeneficiaryDocumentsTab() {
  const { journey, profile, strip } = useOutletContext();

  const documents = useMemo(() => {
    const backendDocs = normalizeBackendDocuments(journey.documents || []);
    const generatedDocs = [
      {
        documentId: "profile-id-proof",
        type: "IDENTITY_PROOF",
        label: "Beneficiary ID Proof",
        fileName: `${String(profile?.fullName || "beneficiary").replaceAll(" ", "-").toLowerCase()}-id-proof.pdf`,
        programCode: profile?.currentProgram || null,
        status: "VERIFIED",
        uploadedAt: profile?.updatedAt || new Date().toISOString(),
        sourceSystem: "PROGRAMME_PORTAL",
        note: "Aadhaar/PAN based identity verification document.",
      },
      {
        documentId: "profile-consent",
        type: "CONSENT_FORM",
        label: "Guardian & Data Consent Form",
        fileName: `${String(profile?.fullName || "beneficiary").replaceAll(" ", "-").toLowerCase()}-consent-form.pdf`,
        programCode: profile?.currentProgram || null,
        status: profile?.consentGiven ? "VERIFIED" : "PENDING",
        uploadedAt: profile?.updatedAt || new Date().toISOString(),
        sourceSystem: "TRACKER",
        note: "Signed consent form for journey tracking and data usage.",
      },
    ];

    const stageDocs = (strip || []).flatMap((stage, index) => buildStepDocuments(stage, index));

    const combined = [...backendDocs, ...generatedDocs, ...stageDocs];
    const uniqueById = new Map();
    combined.forEach((doc) => {
      if (!uniqueById.has(doc.documentId)) {
        uniqueById.set(doc.documentId, doc);
      }
    });

    return [...uniqueById.values()].sort(
      (left, right) => new Date(right.uploadedAt || 0).getTime() - new Date(left.uploadedAt || 0).getTime(),
    );
  }, [journey.documents, profile, strip]);

  const statusCounts = useMemo(
    () => ({
      total: documents.length,
      verified: documents.filter((doc) => String(doc.status).toUpperCase() === "VERIFIED").length,
      pending: documents.filter((doc) => String(doc.status).toUpperCase() === "PENDING").length,
      issued: documents.filter((doc) => String(doc.status).toUpperCase() === "ISSUED").length,
    }),
    [documents],
  );

  const downloadMock = (doc) => {
    const lines = [
      `Nirmaan One Platform - Mock PDF`,
      `Document ID: ${doc.documentId}`,
      `Type: ${doc.type}`,
      `Label: ${doc.label}`,
      `Programme: ${doc.programCode ? formatProgramLabel(doc.programCode) : "General"}`,
      `Status: ${doc.status}`,
      `Uploaded: ${formatDateTime(doc.uploadedAt)}`,
      `Source: ${doc.sourceSystem || "-"}`,
      `Notes: ${doc.note || "-"}`,
    ].join("\n");

    const blob = new Blob([lines], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = doc.fileName;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <section className="profile-tab-content tracker-documents-tab">
      <section className="tracker-documents-summary-grid" aria-label="Document status summary">
        <article>
          <strong>{statusCounts.total}</strong>
          <p>Total documents</p>
        </article>
        <article>
          <strong>{statusCounts.verified}</strong>
          <p>Verified</p>
        </article>
        <article>
          <strong>{statusCounts.pending}</strong>
          <p>Pending</p>
        </article>
        <article>
          <strong>{statusCounts.issued}</strong>
          <p>Issued certificates</p>
        </article>
      </section>

      <section className="tracker-documents-vault" aria-label="Beneficiary PDF documents">
        {documents.length ? (
          documents.map((doc) => (
            <article key={doc.documentId} className="tracker-doc-card">
              <div className="tracker-doc-card-head">
                <span className="tracker-doc-pdf-badge" aria-label="PDF document">
                  <FileText size={14} aria-hidden="true" /> PDF
                </span>
                <span className={`tracker-doc-status ${String(doc.status || "PENDING").toLowerCase()}`}>
                  {doc.status || "PENDING"}
                </span>
              </div>

              <h4>{doc.label}</h4>
              <p className="tracker-doc-file-name">{doc.fileName}</p>

              <dl>
                <div>
                  <dt>Type</dt>
                  <dd>{doc.type}</dd>
                </div>
                <div>
                  <dt>Programme</dt>
                  <dd>{doc.programCode ? formatProgramLabel(doc.programCode) : "General"}</dd>
                </div>
                <div>
                  <dt>Uploaded</dt>
                  <dd>{formatDateTime(doc.uploadedAt)}</dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd>{doc.sourceSystem || "-"}</dd>
                </div>
              </dl>

              <p className="tracker-doc-note">{doc.note}</p>

              <button type="button" className="btn btn-secondary tracker-doc-download" onClick={() => downloadMock(doc)}>
                <Download size={14} aria-hidden="true" /> Download mock PDF
              </button>
            </article>
          ))
        ) : (
          <p className="empty-state">No documents available.</p>
        )}
      </section>
    </section>
  );
}

export default TrackerBeneficiaryDocumentsTab;
