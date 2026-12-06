import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { formatStatusLabel } from "../tracker/trackerUtils";

const initialUsers = [
  {
    id: "USR-1001",
    name: "Admin User",
    email: "admin@nirmaan.demo",
    role: "ADMIN",
    status: "ACTIVE",
    lastSignIn: "2026-11-27T08:30:00.000Z",
    programmeAccess: "All",
  },
  {
    id: "USR-1002",
    name: "Programme Operator",
    email: "operator@nirmaan.demo",
    role: "PROGRAMME_OPERATOR",
    status: "ACTIVE",
    lastSignIn: "2026-11-26T14:15:00.000Z",
    programmeAccess: "School Adoption",
  },
];

const getInitials = (name = "") => {
  const parts = String(name || "U")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
};

const formatDateTime = (value) => {
  if (!value) return "-";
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

function AdminUsersPage() {
  const [rows, setRows] = useState(initialUsers);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const toggleStatus = (id) => {
    setRows((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }
          : item,
      ),
    );
  };

  const counts = useMemo(
    () => ({
      ALL: rows.length,
      ACTIVE: rows.filter((item) => item.status === "ACTIVE").length,
      INACTIVE: rows.filter((item) => item.status !== "ACTIVE").length,
      ADMINS: rows.filter((item) => item.role === "ADMIN").length,
    }),
    [rows],
  );

  const roleOptions = useMemo(() => [...new Set(rows.map((item) => item.role))], [rows]);

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      if (statusFilter === "ACTIVE" && item.status !== "ACTIVE") return false;
      if (statusFilter === "INACTIVE" && item.status === "ACTIVE") return false;
      if (roleFilter && item.role !== roleFilter) return false;
      if (!query) return true;
      const haystack = [item.id, item.name, item.email, item.role, item.programmeAccess]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, statusFilter, roleFilter, searchQuery]);

  const hasFilters = statusFilter !== "ALL" || Boolean(roleFilter) || Boolean(searchQuery.trim());

  return (
    <section className="admin-page admin-users-page">
      <header className="page-header admin-page-header">
        <div>
          <h2>User Management</h2>
          <p>Admin controls for role assignment, programme access, and account status</p>
        </div>
      </header>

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
            <p>Admin Accounts</p>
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
            {roleOptions.map((role) => (
              <option key={role} value={role}>
                {formatStatusLabel(role)}
              </option>
            ))}
          </select>

          <div className="admin-search-input">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search name, email, programme..."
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
              <th>Programme Access</th>
              <th>Status</th>
              <th>Last Sign-in</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((item) => {
                const isActive = item.status === "ACTIVE";
                const isAdmin = item.role === "ADMIN";
                return (
                  <tr key={item.id}>
                    <td>
                      <div className="admin-user-person">
                        <span className="admin-user-avatar" aria-hidden="true">
                          {getInitials(item.name)}
                        </span>
                        <div>
                          <strong>{item.name}</strong>
                          <small>
                            <Mail size={11} aria-hidden="true" />
                            <span>{item.email}</span>
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`admin-role-pill ${isAdmin ? "is-admin" : "is-operator"}`}>
                        {formatStatusLabel(item.role)}
                      </span>
                    </td>
                    <td>
                      <span className="admin-programme-pill">
                        {item.programmeAccess === "All" ? "All Programmes" : item.programmeAccess}
                      </span>
                    </td>
                    <td>
                      <span className={`admin-status-pill ${isActive ? "is-active" : "is-inactive"}`}>
                        <CheckCircle2 size={12} aria-hidden="true" />
                        <span>{formatStatusLabel(item.status)}</span>
                      </span>
                    </td>
                    <td>{formatDateTime(item.lastSignIn)}</td>
                    <td>
                      <button
                        type="button"
                        className={`btn ${isActive ? "admin-btn-outline" : "btn-primary"} admin-toggle-btn`}
                        onClick={() => toggleStatus(item.id)}
                      >
                        {isActive ? "Deactivate" : "Activate"}
                      </button>
                    </td>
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
