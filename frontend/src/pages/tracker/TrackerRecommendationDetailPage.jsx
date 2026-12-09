import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, MessageCircleMore, X } from "lucide-react";
import { formatProgramLabel } from "../../config/constants";
import {
  getTrackerRecommendationById,
  updateTrackerRecommendationStatus,
} from "../../services/trackerService";
import { PageErrorState, PageLoadingState } from "../../components/feedback/PageState";

const STATUS_CHIP_CLASS = {
  PENDING_REVIEW: "status-chip status-chip-enrolled",
  APPROVED: "status-chip status-chip-completed",
  REJECTED: "status-chip status-chip-dropped",
  ENROLLED: "status-chip status-chip-in-progress",
};

const toStatusLabel = (value = "") => value.replaceAll("_", " ");

const toDateTimeLabel = (value) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function TrackerRecommendationDetailPage() {
  const { recommendationId } = useParams();
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [decisionDialog, setDecisionDialog] = useState({
    open: false,
    status: "",
    actionLabel: "",
    notePrefix: "",
    reason: "",
  });

  const loadDetail = async () => {
    try {
      setLoading(true);
      const detail = await getTrackerRecommendationById(recommendationId);
      setRecommendation(detail || null);
      setError("");
    } catch (apiError) {
      setError("Unable to load recommendation detail");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [recommendationId]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setNotice("");
    }, 4000);

    return () => window.clearTimeout(timerId);
  }, [notice]);

  const onDecision = async (status, actionLabel, reason) => {
    try {
      await updateTrackerRecommendationStatus(recommendationId, { status, reviewNotes: reason });
      setNotice(`${actionLabel} completed. Concerned system has been notified.`);
      await loadDetail();
    } catch (apiError) {
      setError(`Unable to mark recommendation as ${status}`);
    }
  };

  const openDecisionDialog = ({ status, actionLabel, notePrefix = "" }) => {
    setError("");
    setDecisionDialog({
      open: true,
      status,
      actionLabel,
      notePrefix,
      reason: "",
    });
  };

  const closeDecisionDialog = () => {
    setDecisionDialog({
      open: false,
      status: "",
      actionLabel: "",
      notePrefix: "",
      reason: "",
    });
  };

  const confirmDecisionDialog = async () => {
    const reason = decisionDialog.reason.trim();

    if (!reason) {
      setError(`Reason is required for ${decisionDialog.actionLabel.toLowerCase()}`);
      return;
    }

    const finalReason = decisionDialog.notePrefix
      ? `${decisionDialog.notePrefix}${reason}`
      : reason;

    await onDecision(decisionDialog.status, decisionDialog.actionLabel, finalReason);
    closeDecisionDialog();
  };

  if (loading) {
    return <PageLoadingState title="Loading recommendation" />;
  }

  if (error) {
    return <PageErrorState message={error} onRetry={loadDetail} />;
  }

  if (!recommendation) {
    return (
      <section className="state-card">
        <h2>Recommendation not found</h2>
        <p>The item may have been archived or filtered out.</p>
        <Link to="/tracker/recommendations">Back to recommendations</Link>
      </section>
    );
  }

  return (
    <section className="profile-tab-content tracker-recommendation-detail-page">
      <header className="tracker-recommendation-hero">
        <div>
          <p className="tracker-recommendation-kicker">Decision Workspace</p>
          <h2>Recommendation Detail</h2>
          <p className="tracker-recommendation-id">{recommendation.recommendationId}</p>
        </div>
        <span className={STATUS_CHIP_CLASS[recommendation.status] || "status-chip status-chip-muted"}>
          {toStatusLabel(recommendation.status)}
        </span>
      </header>

      <section className="tracker-recommendation-metrics" aria-label="Recommendation summary">
        <article>
          <h4>Beneficiary</h4>
          <p>{recommendation.beneficiaryId}</p>
        </article>
        <article>
          <h4>Recommended programme</h4>
          <p>{formatProgramLabel(recommendation.recommendedProgram)}</p>
        </article>
        <article>
          <h4>Generated</h4>
          <p>{toDateTimeLabel(recommendation.createdAt)}</p>
        </article>
        <article>
          <h4>Last reviewed</h4>
          <p>{toDateTimeLabel(recommendation.reviewedAt)}</p>
        </article>
      </section>

      <section className="tracker-recommendation-detail-grid">
        <article className="state-card tracker-recommendation-evidence-card">
          <h3>Eligibility and Evidence</h3>
          <div className="tracker-recommendation-evidence-list">
            <div>
              <span>Rule matched</span>
              <strong>{recommendation.ruleMatched || "Standard progression rule"}</strong>
            </div>
            <div>
              <span>Reason</span>
              <strong>{recommendation.reason || "-"}</strong>
            </div>
            <div>
              <span>Missing criteria</span>
              <strong>{recommendation.missingCriteria || "None reported by rule engine"}</strong>
            </div>
            <div>
              <span>Decision notes</span>
              <strong>{recommendation.reviewNotes || "No review notes added yet"}</strong>
            </div>
          </div>
        </article>

        <article className="state-card tracker-recommendation-decision-card">
          <div className="tracker-recommendation-actions-panel">
            <h3>Decision Actions</h3>
            <p>Choose how this recommendation should proceed.</p>
          {notice ? (
            <div className="tracker-action-notice" role="status" aria-live="polite">
              <span className="tracker-action-notice-icon" aria-hidden="true">
                <CheckCircle2 size={16} />
              </span>
              <div className="tracker-action-notice-content">
                <strong>Update saved</strong>
                <p>{notice}</p>
              </div>
              <button
                type="button"
                className="tracker-action-notice-dismiss"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <div className="tracker-recommendation-actions-grid">
            <button data-edit-only
              type="button"
              className="btn btn-primary tracker-recommendation-action-btn"
              onClick={() =>
                openDecisionDialog({
                  status: "APPROVED",
                  actionLabel: "Approval",
                })
              }
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              Approve recommendation
            </button>
            <button data-edit-only
              type="button"
              className="btn tracker-recommendation-action-btn tracker-rec-btn-danger"
              onClick={() =>
                openDecisionDialog({
                  status: "REJECTED",
                  actionLabel: "Rejection",
                })
              }
            >
              <AlertTriangle size={16} aria-hidden="true" />
              Reject recommendation
            </button>
            <button data-edit-only
              type="button"
              className="btn tracker-recommendation-action-btn tracker-rec-btn-muted"
              onClick={() =>
                openDecisionDialog({
                  status: "REJECTED",
                  actionLabel: "More information request",
                  notePrefix: "REQUEST_MORE_INFORMATION: ",
                })
              }
            >
              <MessageCircleMore size={16} aria-hidden="true" />
              Ask for more information
            </button>
          </div>
          </div>
        </article>
      </section>

      {decisionDialog.open ? (
        <div className="tracker-decision-modal-backdrop" role="presentation" onClick={closeDecisionDialog}>
          <div
            className="tracker-decision-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tracker-decision-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="tracker-decision-modal-title">{decisionDialog.actionLabel}</h3>
            <p>Add reason for this decision:</p>
            <textarea
              className="tracker-decision-modal-textarea"
              value={decisionDialog.reason}
              onChange={(event) =>
                setDecisionDialog((current) => ({ ...current, reason: event.target.value }))
              }
              rows={4}
              placeholder="Type your reason"
            />
            <div className="tracker-decision-modal-actions">
              <button type="button" className="secondary-button" onClick={closeDecisionDialog}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmDecisionDialog}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default TrackerRecommendationDetailPage;
