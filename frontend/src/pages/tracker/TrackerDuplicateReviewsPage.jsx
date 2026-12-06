import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  GitMerge,
  Info,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  decideTrackerDuplicateReview,
  detectTrackerDuplicate,
  getTrackerBeneficiaryById,
  getTrackerDuplicateReviews,
} from "../../services/trackerService";
import { formatStatusLabel, maskAadhaar } from "./trackerUtils";

const defaultDetectForm = {
  beneficiaryId: "",
  fullName: "",
  aadhaarNumber: "",
  phone: "",
  email: "",
};

const DUPLICATE_FIELDS = [
  { key: "beneficiaryId", label: "Beneficiary ID" },
  { key: "fullName", label: "Full name" },
  { key: "aadhaarNumber", label: "Aadhaar number" },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "location.state", label: "State" },
  { key: "location.district", label: "District" },
  { key: "location.city", label: "City" },
  { key: "educationLevel", label: "Education" },
  { key: "dateOfBirth", label: "Date of birth" },
];

const getByPath = (obj, path) =>
  path.split(".").reduce((current, part) => (current ? current[part] : ""), obj) || "-";

const getInitials = (name) => {
  const parts = String(name || "NA")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
};

const formatLocationLabel = (profile = {}) => {
  const loc = profile?.location;
  if (!loc) return "";
  return [loc.city, loc.district, loc.state].filter(Boolean).join(", ");
};

const normalize = (value) => String(value || "").trim().toLowerCase();

const getMatchedAttributes = (incomingPayload = {}, existingProfile = {}) => {
  const checks = [
    { key: "Aadhaar", incoming: incomingPayload?.aadhaarNumber, existing: existingProfile?.aadhaarNumber },
    { key: "Name", incoming: incomingPayload?.fullName, existing: existingProfile?.fullName },
    { key: "Phone", incoming: incomingPayload?.phone, existing: existingProfile?.phone },
    { key: "Email", incoming: incomingPayload?.email, existing: existingProfile?.email },
    { key: "DOB", incoming: incomingPayload?.dateOfBirth, existing: existingProfile?.dateOfBirth },
  ];

  return checks
    .filter((item) => normalize(item.incoming) && normalize(item.incoming) === normalize(item.existing))
    .map((item) => item.key);
};

const calculateMatchScore = (incomingPayload = {}, existingProfile = {}) => {
  const checks = [
    { weight: 40, incoming: incomingPayload?.aadhaarNumber, existing: existingProfile?.aadhaarNumber },
    { weight: 20, incoming: incomingPayload?.fullName, existing: existingProfile?.fullName },
    { weight: 20, incoming: incomingPayload?.phone, existing: existingProfile?.phone },
    { weight: 15, incoming: incomingPayload?.email, existing: existingProfile?.email },
    {
      weight: 5,
      incoming: incomingPayload?.dateOfBirth,
      existing: existingProfile?.dateOfBirth,
    },
  ];

  const scored = checks.reduce((acc, item) => {
    if (normalize(item.incoming) && normalize(item.incoming) === normalize(item.existing)) {
      return acc + item.weight;
    }

    return acc;
  }, 0);

  if (!existingProfile || !Object.keys(existingProfile).length) {
    return 72;
  }

  return Math.max(60, scored);
};

function TrackerDuplicateReviewsPage() {
  const [rows, setRows] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [showDetectPanel, setShowDetectPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [matchedProfiles, setMatchedProfiles] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [detectForm, setDetectForm] = useState(defaultDetectForm);
  const [reviewDialog, setReviewDialog] = useState({
    open: false,
    loading: false,
    saving: false,
    error: "",
    review: null,
    existingProfile: null,
    notes: "",
  });

  const loadRows = async () => {
    try {
      setLoading(true);
      const data = await getTrackerDuplicateReviews();
      const matchedIds = [...new Set(data.map((item) => item.matchedBeneficiaryId).filter(Boolean))];

      const profileEntries = await Promise.all(
        matchedIds.map(async (beneficiaryId) => {
          try {
            const profile = await getTrackerBeneficiaryById(beneficiaryId);
            return [beneficiaryId, profile || null];
          } catch (apiError) {
            return [beneficiaryId, null];
          }
        }),
      );

      setRows(data);
      setMatchedProfiles(Object.fromEntries(profileEntries));
      setError("");
    } catch (apiError) {
      setError("Unable to load duplicate reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery, sortBy]);

  const statusChipClass = (status = "") => {
    if (status === "PENDING_REVIEW") {
      return "status-chip status-chip-on-hold";
    }

    if (status === "CONFIRMED_NEW") {
      return "status-chip status-chip-completed";
    }

    if (status === "MERGED") {
      return "status-chip status-chip-enrolled";
    }

    if (status === "REJECTED") {
      return "status-chip status-chip-dropped";
    }

    return "status-chip status-chip-muted";
  };

  const toDateLabel = (value) => {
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

  const statusCounts = useMemo(
    () => ({
      ALL: rows.length,
      PENDING_REVIEW: rows.filter((item) => item.status === "PENDING_REVIEW").length,
      CONFIRMED_NEW: rows.filter((item) => item.status === "CONFIRMED_NEW").length,
      REJECTED: rows.filter((item) => item.status === "REJECTED").length,
      MERGED: rows.filter((item) => item.status === "MERGED").length,
    }),
    [rows],
  );

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = rows.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const matchedProfile = matchedProfiles[item.matchedBeneficiaryId] || {};
      const haystack = [
        item.reviewId,
        item.matchedBeneficiaryId,
        matchedProfile.fullName,
        matchedProfile.phone,
        matchedProfile.aadhaarNumber,
        item.incomingPayload?.beneficiaryId,
        item.incomingPayload?.fullName,
        item.incomingPayload?.phone,
        item.incomingPayload?.aadhaarNumber,
        item.incomingPayload?.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "score") {
        const scoreA = calculateMatchScore(a.incomingPayload, matchedProfiles[a.matchedBeneficiaryId] || {});
        const scoreB = calculateMatchScore(b.incomingPayload, matchedProfiles[b.matchedBeneficiaryId] || {});
        return scoreB - scoreA;
      }

      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortBy === "oldest" ? timeA - timeB : timeB - timeA;
    });
  }, [rows, statusFilter, searchQuery, sortBy, matchedProfiles]);

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  const paginatedRows = visibleRows.slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize);

  const onDetectDuplicate = async (event) => {
    event.preventDefault();

    try {
      setDetecting(true);
      const review = await detectTrackerDuplicate(detectForm);

      if (!review) {
        setNotice("No duplicate detected for the provided details");
      } else {
        setNotice(`Potential duplicate detected: ${review.reviewId}`);
        setShowDetectPanel(false);
      }

      setDetectForm(defaultDetectForm);
      await loadRows();
    } catch (apiError) {
      setError(
        apiError?.response?.data?.errors?.join(", ") ||
          apiError?.response?.data?.message ||
          "Unable to detect duplicate",
      );
    } finally {
      setDetecting(false);
    }
  };

  const openReviewDialog = async (review) => {
    setReviewDialog({
      open: true,
      loading: true,
      saving: false,
      error: "",
      review,
      existingProfile: matchedProfiles[review.matchedBeneficiaryId] || null,
      notes: "",
    });

    try {
      const existingProfile = matchedProfiles[review.matchedBeneficiaryId]
        ? matchedProfiles[review.matchedBeneficiaryId]
        : review.matchedBeneficiaryId
        ? await getTrackerBeneficiaryById(review.matchedBeneficiaryId)
        : null;

      setReviewDialog((current) => ({
        ...current,
        loading: false,
        existingProfile,
      }));
    } catch (apiError) {
      setReviewDialog((current) => ({
        ...current,
        loading: false,
        error: "Unable to load matched beneficiary details",
      }));
    }
  };

  const closeReviewDialog = () => {
    setReviewDialog({
      open: false,
      loading: false,
      saving: false,
      error: "",
      review: null,
      existingProfile: null,
      notes: "",
    });
  };

  const resolveFromDialog = async (action) => {
    if (!reviewDialog.review) {
      return;
    }

    const payload = {
      action,
      notes: reviewDialog.notes.trim() || `Resolved from duplicate comparison with action ${action}`,
    };

    if (action === "MERGE") {
      const sourceBeneficiaryId = reviewDialog.review.incomingPayload?.beneficiaryId;
      const targetBeneficiaryId = reviewDialog.review.matchedBeneficiaryId;

      if (!sourceBeneficiaryId || !targetBeneficiaryId) {
        setReviewDialog((current) => ({
          ...current,
          error: "Merge requires both incoming and matched beneficiary IDs",
        }));
        return;
      }

      payload.sourceBeneficiaryId = sourceBeneficiaryId;
      payload.targetBeneficiaryId = targetBeneficiaryId;
    }

    try {
      setReviewDialog((current) => ({ ...current, saving: true, error: "" }));
      const updated = await decideTrackerDuplicateReview(reviewDialog.review.reviewId, payload);
      setNotice(`Duplicate review ${updated.reviewId} closed as ${formatStatusLabel(updated.status)}`);
      closeReviewDialog();
      await loadRows();
    } catch (apiError) {
      setReviewDialog((current) => ({
        ...current,
        saving: false,
        error:
          apiError?.response?.data?.errors?.join(", ") ||
          apiError?.response?.data?.message ||
          "Unable to save duplicate decision",
      }));
    }
  };

  const summaryCards = [
    {
      key: "total",
      label: "Total Reviews",
      value: statusCounts.ALL,
      icon: Users,
      tone: "neutral",
    },
    {
      key: "pending",
      label: "Pending Review",
      value: statusCounts.PENDING_REVIEW,
      icon: Clock3,
      tone: "warning",
    },
    {
      key: "merged",
      label: "Merged",
      value: statusCounts.MERGED,
      icon: GitMerge,
      tone: "success",
    },
    {
      key: "confirmed",
      label: "Confirmed New",
      value: statusCounts.CONFIRMED_NEW,
      icon: CheckCircle2,
      tone: "info",
    },
  ];

  const hasFilters = statusFilter !== "ALL" || Boolean(searchQuery.trim()) || sortBy !== "newest";

  return (
    <section className="tracker-duplicates-page">
      <header className="page-header tracker-dup-header">
        <div>
          <h2>Duplicate Reviews</h2>
          <p>Detect, compare, and resolve potential beneficiary duplicates across programmes</p>
        </div>
        <button
          type="button"
          className={`btn ${showDetectPanel ? "tracker-dup-detect-toggle-active" : "btn-primary"} tracker-dup-run-btn`}
          onClick={() => setShowDetectPanel((current) => !current)}
          aria-expanded={showDetectPanel}
        >
          {showDetectPanel ? <X size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
          <span>{showDetectPanel ? "Cancel Scan" : "Run Detection"}</span>
        </button>
      </header>

      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="info">{notice}</p> : null}

      <section className="tracker-dup-summary-grid" aria-label="Duplicate review summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.key} className={`tracker-dup-summary-card ${card.tone}`}>
              <div className="tracker-dup-summary-head">
                <p>{card.label}</p>
                <span className="tracker-dup-summary-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
              </div>
              <strong>{card.value}</strong>
            </article>
          );
        })}
      </section>

      {showDetectPanel ? (
        <form className="tracker-dup-detect-panel" onSubmit={onDetectDuplicate}>
          <div className="tracker-dup-detect-head">
            <div className="tracker-dup-head">
              <span className="tracker-dup-head-icon" aria-hidden="true">
                <Search size={15} />
              </span>
              <div>
                <h3>Scan Potential Duplicate</h3>
                <p>Enter incoming beneficiary identifiers to scan against existing records</p>
              </div>
            </div>
          </div>

          <div className="tracker-dup-detect-form-grid">
            <label className="tracker-dup-detect-field">
              <span>Beneficiary ID</span>
              <input
                className="form-control"
                placeholder="e.g. BEN-IN-7001"
                value={detectForm.beneficiaryId}
                onChange={(event) =>
                  setDetectForm((current) => ({ ...current, beneficiaryId: event.target.value }))
                }
              />
            </label>
            <label className="tracker-dup-detect-field">
              <span>Full Name</span>
              <input
                className="form-control"
                placeholder="e.g. Aarav Patel"
                value={detectForm.fullName}
                onChange={(event) =>
                  setDetectForm((current) => ({ ...current, fullName: event.target.value }))
                }
              />
            </label>
            <label className="tracker-dup-detect-field">
              <span>Incoming Aadhaar</span>
              <input
                className="form-control"
                placeholder="12-digit Aadhaar"
                value={detectForm.aadhaarNumber}
                onChange={(event) =>
                  setDetectForm((current) => ({ ...current, aadhaarNumber: event.target.value }))
                }
              />
            </label>
            <label className="tracker-dup-detect-field">
              <span>Incoming Phone</span>
              <input
                className="form-control"
                placeholder="10-digit mobile"
                value={detectForm.phone}
                onChange={(event) =>
                  setDetectForm((current) => ({ ...current, phone: event.target.value }))
                }
              />
            </label>
            <label className="tracker-dup-detect-field">
              <span>Incoming Email</span>
              <input
                className="form-control"
                placeholder="student@example.org"
                value={detectForm.email}
                onChange={(event) =>
                  setDetectForm((current) => ({ ...current, email: event.target.value }))
                }
              />
            </label>
          </div>

          <div className="tracker-dup-detect-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setDetectForm(defaultDetectForm)}
            >
              Clear Fields
            </button>
            <button type="submit" className="btn btn-primary tracker-dup-submit-btn" disabled={detecting}>
              <Search size={14} aria-hidden="true" />
              <span>{detecting ? "Scanning..." : "Detect Duplicates"}</span>
            </button>
          </div>
        </form>
      ) : null}

      <div className="tracker-dup-toolbar-card">
        <div className="tracker-dup-tabs" role="tablist" aria-label="Duplicate status filters">
          {[
            { key: "ALL", label: "All", count: statusCounts.ALL, icon: CheckCircle2 },
            { key: "PENDING_REVIEW", label: "Pending", count: statusCounts.PENDING_REVIEW, icon: Clock3 },
            { key: "CONFIRMED_NEW", label: "Confirmed", count: statusCounts.CONFIRMED_NEW, icon: Check },
            { key: "MERGED", label: "Merged", count: statusCounts.MERGED, icon: ArrowLeftRight },
            { key: "REJECTED", label: "Rejected", count: statusCounts.REJECTED, icon: XCircle },
          ].map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                className={statusFilter === tab.key ? "is-active" : ""}
                onClick={() => setStatusFilter(tab.key)}
              >
                <TabIcon size={13} aria-hidden="true" />
                <span>{tab.label}</span>
                <span className="tracker-dup-tab-count">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="tracker-dup-toolbar-right">
          <div className="tracker-dup-search">
            <Search className="tracker-dup-search-icon" size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search ID, name, Aadhaar..."
              aria-label="Search duplicate reviews"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <select
            className="tracker-dup-sort-select"
            aria-label="Sort duplicate reviews"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="score">Highest match score</option>
          </select>

          {hasFilters ? (
            <button
              type="button"
              className="tracker-dup-reset-btn"
              onClick={() => {
                setStatusFilter("ALL");
                setSearchQuery("");
                setSortBy("newest");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="tracker-dup-empty-card">
          <p className="info">Loading duplicate reviews...</p>
        </div>
      ) : paginatedRows.length ? (
        <div className="tracker-dup-match-list">
          {paginatedRows.map((item) => {
            const matchedProfile = matchedProfiles[item.matchedBeneficiaryId] || {};
            const matchScore = calculateMatchScore(item.incomingPayload, matchedProfile);
            const matchedAttrs = getMatchedAttributes(item.incomingPayload, matchedProfile);
            const reviewer = item.decisions?.slice().reverse().find((decision) =>
              ["CONFIRM_NEW", "MERGE", "REJECT"].includes(decision.action),
            );
            const matchedName = matchedProfile.fullName || item.matchedBeneficiaryId || "Existing Record";
            const incomingName =
              item.incomingPayload?.fullName || item.incomingPayload?.beneficiaryId || "Incoming Candidate";
            const matchedLoc = formatLocationLabel(matchedProfile);
            const incomingLoc = formatLocationLabel(item.incomingPayload);
            const scoreTone =
              matchScore >= 85 ? "tone-high" : matchScore >= 70 ? "tone-medium" : "tone-low";
            const isPending = item.status === "PENDING_REVIEW";

            return (
              <article
                key={item.reviewId}
                className={`tracker-dup-review-card ${isPending ? "is-pending" : ""}`}
              >
                <div className="tracker-dup-card-top">
                  <div className="tracker-dup-card-top-left">
                    <code className="tracker-dup-review-id-chip">{item.reviewId}</code>
                    <span className="tracker-dup-card-date">{toDateLabel(item.createdAt)}</span>
                    {reviewer?.actor ? (
                      <span className="tracker-dup-reviewer-pill">Reviewed by {reviewer.actor}</span>
                    ) : null}
                  </div>
                  <div className="tracker-dup-card-top-right">
                    <div className={`tracker-dup-score-pill ${scoreTone}`}>
                      <ArrowLeftRight size={13} aria-hidden="true" />
                      <span>{matchScore}% Match</span>
                    </div>
                    <span className={statusChipClass(item.status)}>
                      {formatStatusLabel(item.status)}
                    </span>
                  </div>
                </div>

                <div className="tracker-dup-card-compare">
                  <div className="tracker-dup-record-box is-existing">
                    <div className="tracker-dup-record-head">
                      <span className="tracker-dup-side-eyebrow">Existing Matched Beneficiary</span>
                      <code className="tracker-dup-id-pill">{item.matchedBeneficiaryId || "-"}</code>
                    </div>
                    <div className="tracker-dup-person-row">
                      <span className="tracker-dup-avatar is-existing" aria-hidden="true">
                        {getInitials(matchedName)}
                      </span>
                      <div className="tracker-dup-person-info">
                        <strong>{matchedName}</strong>
                        <p>{matchedLoc || "Location not recorded"}</p>
                      </div>
                    </div>
                    <dl className="tracker-dup-record-attrs">
                      <div>
                        <dt>Aadhaar</dt>
                        <dd>{maskAadhaar(matchedProfile.aadhaarNumber)}</dd>
                      </div>
                      <div>
                        <dt>Phone</dt>
                        <dd>{matchedProfile.phone || "-"}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="tracker-dup-vs-bridge" aria-hidden="true">
                    <span className="tracker-dup-vs-circle">VS</span>
                  </div>

                  <div className="tracker-dup-record-box is-incoming">
                    <div className="tracker-dup-record-head">
                      <span className="tracker-dup-side-eyebrow">Incoming Candidate</span>
                      <code className="tracker-dup-id-pill">
                        {item.incomingPayload?.beneficiaryId || "New Submission"}
                      </code>
                    </div>
                    <div className="tracker-dup-person-row">
                      <span
                        className={`tracker-dup-avatar ${isPending ? "is-candidate-pending" : "is-candidate"}`}
                        aria-hidden="true"
                      >
                        {getInitials(incomingName)}
                      </span>
                      <div className="tracker-dup-person-info">
                        <strong>{incomingName}</strong>
                        <p>{incomingLoc || "Location not provided"}</p>
                      </div>
                    </div>
                    <dl className="tracker-dup-record-attrs">
                      <div>
                        <dt>Aadhaar</dt>
                        <dd>{maskAadhaar(item.incomingPayload?.aadhaarNumber)}</dd>
                      </div>
                      <div>
                        <dt>Phone</dt>
                        <dd>{item.incomingPayload?.phone || "-"}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="tracker-dup-card-footer">
                  <div className="tracker-dup-matched-strip">
                    <span>Matched attributes:</span>
                    {matchedAttrs.length ? (
                      <div className="tracker-dup-attr-chips">
                        {matchedAttrs.map((attr) => (
                          <span key={attr} className="tracker-dup-attr-chip">
                            {attr}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="tracker-dup-none-label">Profile similarity heuristic</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`btn ${isPending ? "btn-primary tracker-dup-resolve-btn" : "tracker-dup-view-btn"}`}
                    onClick={() => openReviewDialog(item)}
                  >
                    {isPending ? (
                      <>
                        <ShieldAlert size={14} aria-hidden="true" />
                        <span>Compare & Resolve</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <Eye size={14} aria-hidden="true" />
                        <span>View Details</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="tracker-dup-empty-card">
          <p className="empty-state">No duplicate reviews found for the selected criteria</p>
        </div>
      )}

      <footer className="tracker-dup-pagination">
        <div>
          Showing {(page - 1) * pageSize + (visibleRows.length ? 1 : 0)} -{" "}
          {Math.min(page * pageSize, visibleRows.length)} of {visibleRows.length} records
        </div>
        <div className="tracker-dup-pagination-controls">
          <button
            type="button"
            className="tracker-pagination-btn"
            onClick={() => setCurrentPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
          >
            Prev
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="tracker-pagination-btn"
            onClick={() => setCurrentPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
          >
            Next
          </button>
          <select
            className="tracker-dup-page-size-select"
            aria-label="Records per page"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value) || 5);
              setCurrentPage(1);
            }}
          >
            {[5, 10, 20].map((size) => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </select>
        </div>
      </footer>

      {reviewDialog.open ? (
        <div className="tracker-decision-modal-backdrop" role="presentation" onClick={closeReviewDialog}>
          <div
            className="tracker-decision-modal tracker-duplicate-review-modal tracker-dup-review-shell"
            role="dialog"
            aria-modal="true"
            aria-labelledby="duplicate-review-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="tracker-dup-review-header">
              <div>
                <h3 id="duplicate-review-detail-title">
                  Duplicate Comparison — {reviewDialog.review?.reviewId}
                </h3>
                <p>Compare existing and incoming beneficiary attributes side-by-side before taking action.</p>
              </div>
              <button
                type="button"
                className="tracker-route-overlay-close"
                onClick={closeReviewDialog}
                aria-label="Close review"
              >
                <X size={16} />
              </button>
            </header>

            {reviewDialog.loading ? <p className="info">Loading comparison...</p> : null}
            {reviewDialog.error ? <p className="error">{reviewDialog.error}</p> : null}

            {!reviewDialog.loading ? (
              <div className="tracker-dup-review-grid">
                <div className="tracker-duplicate-compare-grid">
                  <div>
                    <h4>Matched existing beneficiary</h4>
                    <dl>
                      {DUPLICATE_FIELDS.map((field) => {
                        const existingVal = getByPath(reviewDialog.existingProfile || {}, field.key);
                        const incomingVal = getByPath(reviewDialog.review?.incomingPayload || {}, field.key);
                        const isMatch =
                          existingVal !== "-" && normalize(existingVal) === normalize(incomingVal);
                        return (
                          <div key={field.key} className={isMatch ? "is-field-match" : ""}>
                            <dt>{field.label}</dt>
                            <dd>{existingVal}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                  <div>
                    <h4>Incoming candidate</h4>
                    <dl>
                      {DUPLICATE_FIELDS.map((field) => {
                        const existingVal = getByPath(reviewDialog.existingProfile || {}, field.key);
                        const incomingVal = getByPath(reviewDialog.review?.incomingPayload || {}, field.key);
                        const isMatch =
                          incomingVal !== "-" && normalize(existingVal) === normalize(incomingVal);
                        return (
                          <div key={field.key} className={isMatch ? "is-field-match" : ""}>
                            <dt>{field.label}</dt>
                            <dd>{incomingVal}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>

                  <div className="tracker-dup-score-note" role="note">
                    <Info size={14} />
                    <strong>
                      Match Score:{" "}
                      {calculateMatchScore(
                        reviewDialog.review?.incomingPayload,
                        reviewDialog.existingProfile,
                      )}
                      %
                    </strong>
                    <span>
                      Highlighted rows indicate exact matches across Aadhaar, name, phone, email, or date of birth.
                    </span>
                  </div>
                </div>

                <aside className="tracker-dup-review-actions-panel">
                  <h4>Resolution Actions</h4>
                  <p>Choose how to resolve this potential duplicate record.</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => resolveFromDialog("MERGE")}
                    disabled={reviewDialog.saving || reviewDialog.loading}
                  >
                    <GitMerge size={14} aria-hidden="true" />
                    <span>Merge records</span>
                  </button>
                  <button
                    type="button"
                    className="btn tracker-dup-btn-danger"
                    onClick={() => resolveFromDialog("REJECT")}
                    disabled={reviewDialog.saving || reviewDialog.loading}
                  >
                    <XCircle size={14} aria-hidden="true" />
                    <span>Reject duplicate</span>
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => resolveFromDialog("CONFIRM_NEW")}
                    disabled={reviewDialog.saving || reviewDialog.loading}
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>Approve as new beneficiary</span>
                  </button>

                  <label className="tracker-overview-field-label" htmlFor="duplicate-review-dialog-notes">
                    Review notes
                  </label>
                  <textarea
                    id="duplicate-review-dialog-notes"
                    className="tracker-decision-modal-textarea"
                    rows={4}
                    value={reviewDialog.notes}
                    onChange={(event) =>
                      setReviewDialog((current) => ({ ...current, notes: event.target.value }))
                    }
                    placeholder="Add your reviewer notes here"
                  />

                  <div className="tracker-dup-review-meta">
                    <h5>Review Information</h5>
                    <p>
                      <strong>Created at</strong> {toDateLabel(reviewDialog.review?.createdAt)}
                    </p>
                    <p>
                      <strong>Status</strong> {formatStatusLabel(reviewDialog.review?.status || "")}
                    </p>
                    <p>
                      <strong>Reviewed by</strong> {reviewDialog.review?.decisions?.at(-1)?.actor || "-"}
                    </p>
                  </div>
                </aside>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default TrackerDuplicateReviewsPage;
