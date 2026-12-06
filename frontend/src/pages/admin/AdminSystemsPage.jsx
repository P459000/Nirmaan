import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  PauseCircle,
  Plus,
  RotateCcw,
  Search,
  Server,
  Webhook,
  X,
} from "lucide-react";
import { PROGRAM_CODE_LIST, formatProgramLabel } from "../../config/constants";
import {
  createTrackerIntegrationConfig,
  getTrackerIntegrationConfigs,
  updateTrackerIntegrationConfig,
} from "../../services/trackerService";
import { formatStatusLabel } from "../tracker/trackerUtils";

const INITIAL_FORM = {
  integrationName: "",
  programmeCode: "",
  webhookUrl: "",
  webhookSecret: "",
  apiCredentialKey: "",
  subscribedEvents: "referral.approved,referral.rejected",
};

const COMMON_EVENT_TYPES = [
  "referral.created",
  "referral.approved",
  "referral.rejected",
  "enrollment.updated",
  "beneficiary.merged",
];

const parseEventsList = (value = "") =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const maskCredential = (value = "") => {
  const clean = String(value || "").trim();
  if (!clean) return "Not set";
  if (clean.length <= 6) return `••••${clean.slice(-2)}`;
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
};

const formatDateTime = (value) => {
  if (!value) return "Never synced";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Never synced";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function AdminSystemsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState("");
  const [showCreatePanel, setShowCreatePanel] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);

  const loadRows = async () => {
    try {
      setLoading(true);
      const data = await getTrackerIntegrationConfigs();
      setRows(Array.isArray(data) ? data : []);
      setError("");
    } catch (apiError) {
      setError("Unable to load integration configurations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, []);

  const onCreate = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      await createTrackerIntegrationConfig({
        integrationName: form.integrationName,
        programmeCode: form.programmeCode,
        webhookUrl: form.webhookUrl,
        webhookSecret: form.webhookSecret,
        apiCredentialKey: form.apiCredentialKey,
        subscribedEvents: parseEventsList(form.subscribedEvents),
      });
      setNotice("Integration configuration created");
      setForm(INITIAL_FORM);
      setShowSecret(false);
      setShowCreatePanel(false);
      await loadRows();
    } catch (apiError) {
      setError(apiError?.response?.data?.message || "Unable to create integration configuration");
    } finally {
      setSaving(false);
    }
  };

  const onToggleStatus = async (row) => {
    try {
      setTogglingId(row.id);
      const nextStatus = row.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await updateTrackerIntegrationConfig(row.id, { status: nextStatus });
      setNotice(`Integration ${row.integrationName} set to ${formatStatusLabel(nextStatus)}`);
      await loadRows();
    } catch (apiError) {
      setError("Unable to update integration status");
    } finally {
      setTogglingId("");
    }
  };

  const onToggleSubscribedEvent = (eventType) => {
    const currentList = parseEventsList(form.subscribedEvents);
    const exists = currentList.includes(eventType);
    const nextList = exists
      ? currentList.filter((item) => item !== eventType)
      : [...currentList, eventType];
    setForm((current) => ({ ...current, subscribedEvents: nextList.join(",") }));
  };

  const onCopyUrl = async (id, url) => {
    if (!url || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? "" : prev)), 1500);
    } catch (copyError) {
      // Ignore clipboard write denial in unsupported environments
    }
  };

  const selectedEvents = useMemo(
    () => parseEventsList(form.subscribedEvents),
    [form.subscribedEvents],
  );

  const counts = useMemo(
    () => ({
      ALL: rows.length,
      ACTIVE: rows.filter((item) => item.status === "ACTIVE").length,
      INACTIVE: rows.filter((item) => item.status !== "ACTIVE").length,
    }),
    [rows],
  );

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      if (statusFilter === "ACTIVE" && item.status !== "ACTIVE") return false;
      if (statusFilter === "INACTIVE" && item.status === "ACTIVE") return false;
      if (!query) return true;
      const haystack = [
        item.integrationName,
        item.programmeCode,
        formatProgramLabel(item.programmeCode),
        item.webhookUrl,
        ...(item.subscribedEvents || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, statusFilter, searchQuery]);

  const hasFilters = statusFilter !== "ALL" || Boolean(searchQuery.trim());

  return (
    <section className="admin-page admin-systems-page">
      <header className="page-header admin-page-header">
        <div>
          <h2>Partner & System Configuration</h2>
          <p>Operational connectivity, webhook subscriptions, and API endpoint health</p>
        </div>

        <button
          type="button"
          className={`btn ${showCreatePanel ? "admin-btn-outline" : "btn-primary"} admin-header-cta`}
          onClick={() => setShowCreatePanel((current) => !current)}
          aria-expanded={showCreatePanel}
        >
          {showCreatePanel ? <X size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
          <span>{showCreatePanel ? "Cancel New Endpoint" : "Add Integration"}</span>
        </button>
      </header>

      {error ? <p className="error">{error}</p> : null}
      {notice ? (
        <div className="admin-notice-banner" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">
            <X size={14} />
          </button>
        </div>
      ) : null}

      <section className="admin-summary-grid" aria-label="Systems summary">
        <article className="admin-summary-card">
          <div className="admin-summary-head">
            <p>Connected Systems</p>
            <span className="admin-summary-icon tone-blue" aria-hidden="true">
              <Server size={15} />
            </span>
          </div>
          <strong>{counts.ALL}</strong>
        </article>

        <article className="admin-summary-card tone-emerald">
          <div className="admin-summary-head">
            <p>Active Endpoints</p>
            <span className="admin-summary-icon tone-green" aria-hidden="true">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <strong>{counts.ACTIVE}</strong>
        </article>

        <article className="admin-summary-card">
          <div className="admin-summary-head">
            <p>Inactive / Paused</p>
            <span className="admin-summary-icon tone-muted" aria-hidden="true">
              <PauseCircle size={15} />
            </span>
          </div>
          <strong>{counts.INACTIVE}</strong>
        </article>
      </section>

      {showCreatePanel ? (
        <form className="admin-create-card admin-system-create-panel" onSubmit={onCreate}>
          <div className="admin-create-head">
            <div className="admin-create-title">
              <span className="admin-create-icon" aria-hidden="true">
                <Webhook size={15} />
              </span>
              <div>
                <h3>Register Integration Endpoint</h3>
                <p>Configure webhook destination, signing credentials, and event subscriptions</p>
              </div>
            </div>
          </div>

          <div className="admin-system-create-grid">
            <div className="admin-field">
              <label htmlFor="sys-name">Integration Name</label>
              <input
                id="sys-name"
                className="form-control"
                placeholder="e.g. School Adoption Webhook"
                value={form.integrationName}
                onChange={(event) =>
                  setForm((current) => ({ ...current, integrationName: event.target.value }))
                }
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="sys-programme">Programme Code</label>
              <input
                id="sys-programme"
                className="form-control"
                placeholder="e.g. SCHOOL_ADOPTION"
                value={form.programmeCode}
                onChange={(event) =>
                  setForm((current) => ({ ...current, programmeCode: event.target.value }))
                }
                required
              />
              <div className="admin-preset-chips">
                {PROGRAM_CODE_LIST.map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={form.programmeCode === code ? "is-selected" : ""}
                    onClick={() => setForm((current) => ({ ...current, programmeCode: code }))}
                  >
                    {formatProgramLabel(code)}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-field admin-field-span-2">
              <label htmlFor="sys-url">Webhook URL</label>
              <input
                id="sys-url"
                className="form-control"
                placeholder="https://partner.example.org/webhook"
                value={form.webhookUrl}
                onChange={(event) =>
                  setForm((current) => ({ ...current, webhookUrl: event.target.value }))
                }
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="sys-secret">Webhook Secret</label>
              <div className="admin-secret-wrap">
                <input
                  id="sys-secret"
                  className="form-control"
                  type={showSecret ? "text" : "password"}
                  placeholder="Secret signing token"
                  value={form.webhookSecret}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, webhookSecret: event.target.value }))
                  }
                />
                <button
                  type="button"
                  className="admin-secret-toggle"
                  onClick={() => setShowSecret((prev) => !prev)}
                  aria-label={showSecret ? "Hide secret" : "Show secret"}
                >
                  {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="sys-api-key">API Credential Key</label>
              <input
                id="sys-api-key"
                className="form-control"
                placeholder="e.g. key_live_91a2"
                value={form.apiCredentialKey}
                onChange={(event) =>
                  setForm((current) => ({ ...current, apiCredentialKey: event.target.value }))
                }
              />
            </div>

            <div className="admin-field admin-field-span-2">
              <label htmlFor="sys-events">Subscribed Events</label>
              <div className="admin-event-selector">
                {COMMON_EVENT_TYPES.map((eventType) => {
                  const active = selectedEvents.includes(eventType);
                  return (
                    <button
                      key={eventType}
                      type="button"
                      className={active ? "is-selected" : ""}
                      onClick={() => onToggleSubscribedEvent(eventType)}
                    >
                      {active ? <Check size={12} aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}
                      <span>{eventType}</span>
                    </button>
                  );
                })}
              </div>
              <input
                id="sys-events"
                className="form-control"
                placeholder="referral.approved,referral.rejected"
                value={form.subscribedEvents}
                onChange={(event) =>
                  setForm((current) => ({ ...current, subscribedEvents: event.target.value }))
                }
              />
            </div>
          </div>

          <div className="admin-create-actions">
            <button type="button" className="btn admin-btn-outline" onClick={() => setForm(INITIAL_FORM)}>
              Reset Fields
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Plus size={14} aria-hidden="true" />
              <span>{saving ? "Saving..." : "Create Integration"}</span>
            </button>
          </div>
        </form>
      ) : null}

      <div className="admin-toolbar-card">
        <div className="admin-segmented-tabs" role="tablist" aria-label="Integration status filters">
          {[
            { key: "ALL", label: "All", count: counts.ALL },
            { key: "ACTIVE", label: "Active", count: counts.ACTIVE },
            { key: "INACTIVE", label: "Inactive", count: counts.INACTIVE },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className={statusFilter === tab.key ? "is-active" : ""}
              onClick={() => setStatusFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="admin-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="admin-toolbar-right">
          <div className="admin-search-input admin-systems-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search system, programme, URL..."
              aria-label="Search integrations"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <span className="admin-security-badge">
            <Lock size={12} aria-hidden="true" />
            <span>Secrets masked post-save</span>
          </span>

          {hasFilters ? (
            <button
              type="button"
              className="admin-reset-btn"
              onClick={() => {
                setStatusFilter("ALL");
                setSearchQuery("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="admin-empty-card">
          <p className="info">Loading integrations...</p>
        </div>
      ) : visibleRows.length ? (
        <div className="admin-endpoint-grid">
          {visibleRows.map((item) => {
            const isActive = item.status === "ACTIVE";
            const events = (item.subscribedEvents || []).filter(Boolean);
            const copied = copiedId === item.id;

            return (
              <article
                key={item.id}
                className={`admin-endpoint-card ${isActive ? "is-active" : "is-inactive"}`}
              >
                <div className="admin-endpoint-card-head">
                  <div className="admin-system-identity">
                    <span className={`admin-system-avatar ${isActive ? "is-active" : ""}`} aria-hidden="true">
                      <Webhook size={18} />
                    </span>
                    <div className="admin-system-meta">
                      <h3>{item.integrationName}</h3>
                      <span className="admin-programme-pill">
                        {formatProgramLabel(item.programmeCode)}
                      </span>
                    </div>
                  </div>

                  <div className="admin-endpoint-head-actions">
                    <span className={`admin-status-pill ${isActive ? "is-active" : "is-inactive"}`}>
                      {formatStatusLabel(item.status)}
                    </span>
                    <button
                      type="button"
                      className={`btn ${isActive ? "admin-btn-outline" : "btn-primary"} admin-toggle-btn`}
                      onClick={() => onToggleStatus(item)}
                      disabled={togglingId === item.id}
                    >
                      {isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>

                <div className="admin-endpoint-meta-box">
                  <div className="admin-endpoint-url-row">
                    <Globe size={13} aria-hidden="true" />
                    <code title={item.webhookUrl || "Not configured"}>
                      {item.webhookUrl || "No webhook URL configured"}
                    </code>
                    {item.webhookUrl ? (
                      <button
                        type="button"
                        className="admin-copy-btn"
                        onClick={() => onCopyUrl(item.id, item.webhookUrl)}
                        aria-label={`Copy webhook URL for ${item.integrationName}`}
                      >
                        {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="admin-endpoint-subrow">
                    <span className="admin-key-chip">
                      <KeyRound size={12} aria-hidden="true" />
                      <span>{maskCredential(item.apiCredentialKey)}</span>
                    </span>
                    <span className="admin-sync-time">
                      <Clock3 size={12} aria-hidden="true" />
                      <span>{formatDateTime(item.lastSuccessfulCommunicationAt)}</span>
                    </span>
                  </div>
                </div>

                <div className="admin-endpoint-footer">
                  <span className="admin-endpoint-events-label">Subscribed Events</span>
                  {events.length ? (
                    <div className="admin-event-tags" aria-label="Subscribed events">
                      {events.map((ev) => (
                        <span key={ev} className="admin-event-tag">
                          {ev}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="admin-sync-time">No event filters configured</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="admin-empty-card">
          <p className="empty-state">No integration configurations found</p>
        </div>
      )}
    </section>
  );
}

export default AdminSystemsPage;
