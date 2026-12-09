import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Mail,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { ROLE_LABELS, useAuth } from "../../context/AuthContext";
import { createUser, getUsers, updateUser } from "../../services/userService";

const ROLE_HELP = {
  ADMIN: "Can do everything, including creating users and changing roles.",
  PROGRAMME_OPERATOR: "Can do everything except creating users and changing roles.",
  VIEWER: "Can only view data. Cannot edit anything or open the admin section.",
};

const emptyForm = {
  fullName: "",
  username: "",
  email: "",
  role: "VIEWER",
  password: "",
};

const getInitials = (name = "") => {
  const parts = String(name || "U")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
};

const formatDateTime = (value) => {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const errorText = (apiError, fallback) =>
  apiError?.response?.data?.errors?.join(", ") || apiError?.response?.data?.message || fallback;

function AdminUsersPage() {
  const { user: currentUser, canManageUsers } = useAuth();
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState(Object.keys(ROLE_LABELS));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyUserId, setBusyUserId] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await getUsers();
      setRows(data.users);
      if (data.roles?.length) setRoles(data.roles);
      setError("");
    } catch (apiError) {
      setError(errorText(apiError, "Unable to load users"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const onFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const onCreate = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setFormError("");
      const created = await createUser(form);
      setNotice(`User ${created.username} created as ${ROLE_LABELS[created.role] || created.role}`);
      setForm(emptyForm);
      setShowForm(false);
      await loadUsers();
    } catch (apiError) {
      setFormError(errorText(apiError, "Unable to create user"));
    } finally {
      setSaving(false);
    }
  };

  const onUpdate = async (item, changes, message) => {
    try {
      setBusyUserId(item.userId);
      setError("");
      await updateUser(item.userId, changes);
      setNotice(message);
      await loadUsers();
    } catch (apiError) {
      setError(errorText(apiError, "Unable to update user"));
    } finally {
      setBusyUserId("");
    }
  };

  const onResetPassword = (item) => {
    const password = window.prompt(`New password for ${item.username} (at least 8 characters):`);
    if (!password) return;
    onUpdate(item, { password }, `Password changed for ${item.username}`);
  };

  const counts = useMemo(
    () => ({
      ALL: rows.length,
      ACTIVE: rows.filter((item) => item.active).length,
      INACTIVE: rows.filter((item) => !item.active).length,
      ADMINS: rows.filter((item) => item.role === "ADMIN" && item.active).length,
    }),
    [rows],
  );

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      if (statusFilter === "ACTIVE" && !item.active) return false;
      if (statusFilter === "INACTIVE" && item.active) return false;
      if (roleFilter && item.role !== roleFilter) return false;
      if (!query) return true;
      return [item.userId, item.fullName, item.username, item.email, item.role]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [rows, statusFilter, roleFilter, searchQuery]);

  const hasFilters = statusFilter !== "ALL" || Boolean(roleFilter) || Boolean(searchQuery.trim());

  return (
    <section className="admin-page admin-users-page">
      <header className="page-header admin-page-header">
        <div>
          <h2>User Management</h2>
          <p>
            {canManageUsers
              ? "Create users and assign roles"
              : "View users. Only an admin can create users or change roles."}
          </p>
        </div>
        {canManageUsers ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowForm((current) => !current);
              setFormError("");
            }}
          >
            {showForm ? <X size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            <span>{showForm ? "Cancel" : "Create User"}</span>
          </button>
        ) : null}
      </header>

      {showForm && canManageUsers ? (
        <form className="admin-user-form" onSubmit={onCreate}>
          <h3>New user</h3>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="new-user-name">
                Full name<span className="required-mark">*</span>
              </label>
              <input
                id="new-user-name"
                className="form-control"
                name="fullName"
                value={form.fullName}
                onChange={onFormChange}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="new-user-username">
                Username<span className="required-mark">*</span>
              </label>
              <input
                id="new-user-username"
                className="form-control"
                name="username"
                value={form.username}
                onChange={onFormChange}
                placeholder="e.g. priya.sharma"
                autoComplete="off"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="new-user-email">
                Email
              </label>
              <input
                id="new-user-email"
                className="form-control"
                name="email"
                type="email"
                value={form.email}
                onChange={onFormChange}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="new-user-password">
                Temporary password<span className="required-mark">*</span>
              </label>
              <input
                id="new-user-password"
                className="form-control"
                name="password"
                type="password"
                value={form.password}
                onChange={onFormChange}
                minLength={8}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
              />
            </div>
          </div>

          <fieldset className="admin-role-picker">
            <legend>Role</legend>
            {roles.map((role) => (
              <label key={role} className={form.role === role ? "is-selected" : ""}>
                <input
                  type="radio"
                  name="role"
                  value={role}
                  checked={form.role === role}
                  onChange={onFormChange}
                />
                <span>
                  <strong>{ROLE_LABELS[role] || role}</strong>
                  <small>{ROLE_HELP[role]}</small>
                </span>
              </label>
            ))}
          </fieldset>

          {formError ? <p className="error">{formError}</p> : null}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Creating..." : "Create User"}
          </button>
        </form>
      ) : null}

      {notice ? <p className="info">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <section className="admin-summary-grid" aria-label="User summary">
        <article className="admin-summary-card">
          <div className="admin-summary-head">
            <p>Total Accounts</p>
            <span className="admin-summary-icon tone-blue" aria-hidden="true">
              <Users size={15} />
            </span>
          </div>
          <strong>{counts.ALL}</strong>
        </article>
        <article className="admin-summary-card tone-emerald">
          <div className="admin-summary-head">
            <p>Active Users</p>
            <span className="admin-summary-icon tone-green" aria-hidden="true">
              <UserCheck size={15} />
            </span>
          </div>
          <strong>{counts.ACTIVE}</strong>
        </article>
        <article className="admin-summary-card">
          <div className="admin-summary-head">
            <p>Active Admins</p>
            <span className="admin-summary-icon tone-purple" aria-hidden="true">
              <ShieldCheck size={15} />
            </span>
          </div>
          <strong>{counts.ADMINS}</strong>
        </article>
      </section>

      <div className="admin-toolbar-card">
        <div className="admin-segmented-tabs" role="tablist" aria-label="Account status filters">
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
          <select
            className="admin-filter-select"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="">All roles</option>
            {roles.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role] || role}
              </option>
            ))}
          </select>

          <div className="admin-search-input">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search name, username, email..."
              aria-label="Search users"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          {hasFilters ? (
            <button
              type="button"
              className="admin-reset-btn"
              onClick={() => {
                setStatusFilter("ALL");
                setRoleFilter("");
                setSearchQuery("");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="table-wrap admin-table-card">
        <table className="beneficiary-table admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last Sign-in</th>
              <th>Created by</th>
              {canManageUsers ? <th>Action</th> : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading users...</td>
              </tr>
            ) : visibleRows.length ? (
              visibleRows.map((item) => {
                const isSelf = item.username === currentUser?.username;
                const busy = busyUserId === item.userId;
                return (
                  <tr key={item.userId}>
                    <td>
                      <div className="admin-user-person">
                        <span className="admin-user-avatar" aria-hidden="true">
                          {getInitials(item.fullName)}
                        </span>
                        <div>
                          <strong>
                            {item.fullName} {isSelf ? <em>(you)</em> : null}
                          </strong>
                          <small>
                            <span>
                              {item.username} · {item.userId}
                            </span>
                          </small>
                          {item.email ? (
                            <small>
                              <Mail size={11} aria-hidden="true" />
                              <span>{item.email}</span>
                            </small>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td>
                      {canManageUsers && !isSelf ? (
                        <select
                          className="admin-filter-select"
                          aria-label={`Role for ${item.username}`}
                          value={item.role}
                          disabled={busy}
                          onChange={(event) =>
                            onUpdate(
                              item,
                              { role: event.target.value },
                              `${item.username} is now ${ROLE_LABELS[event.target.value]}`,
                            )
                          }
                        >
                          {roles.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role] || role}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`admin-role-pill ${item.role === "ADMIN" ? "is-admin" : "is-operator"}`}
                        >
                          {item.role === "VIEWER" ? <Eye size={11} aria-hidden="true" /> : null}{" "}
                          {ROLE_LABELS[item.role] || item.role}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`admin-status-pill ${item.active ? "is-active" : "is-inactive"}`}>
                        <CheckCircle2 size={12} aria-hidden="true" />
                        <span>{item.active ? "Active" : "Inactive"}</span>
                      </span>
                    </td>
                    <td>{formatDateTime(item.lastLoginAt)}</td>
                    <td>{item.createdBy}</td>
                    {canManageUsers ? (
                      <td>
                        <div className="admin-user-actions">
                          {!isSelf ? (
                            <button
                              type="button"
                              className={`btn ${item.active ? "admin-btn-outline" : "btn-primary"} admin-toggle-btn`}
                              disabled={busy}
                              onClick={() =>
                                onUpdate(
                                  item,
                                  { active: !item.active },
                                  `${item.username} ${item.active ? "deactivated" : "activated"}`,
                                )
                              }
                            >
                              {item.active ? "Deactivate" : "Activate"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="btn admin-btn-outline admin-toggle-btn"
                            disabled={busy}
                            onClick={() => onResetPassword(item)}
                            title="Set a new password"
                          >
                            <KeyRound size={13} aria-hidden="true" />
                            <span>Password</span>
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6}>No users match the selected filters</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminUsersPage;
