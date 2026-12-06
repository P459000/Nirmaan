import { HelpCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  getTrackerAttentionCentre,
  getTrackerDuplicateReviews,
  getTrackerRecommendationQueue,
} from "../../services/trackerService";

function NirmaanBrandMark({ workspace }) {
  if (workspace === "portal") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="app-brand-svg"
        aria-hidden="true"
      >
        <path d="M16 2L28 9V23L16 30L4 23V9L16 2Z" fill="#0B6B4A" />
        <path d="M16 2L28 9V16L16 9L4 16V9L16 2Z" fill="#189B6B" opacity="0.55" />
        <path d="M10 10L22 22V10H26V24L22 26L10 14V24H6V10L10 10Z" fill="#C2590F" />
        <path d="M16 2L28 9L22 12.5L16 9V2Z" fill="#D97706" />
      </svg>
    );
  }

  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="app-brand-svg"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="6" height="22" rx="1.5" fill="#007A55" />
      <rect x="19" y="3" width="6" height="22" rx="1.5" fill="#18B47F" />
      <path d="M4.5 3.5L19.5 24.5H24.2L9.2 3.5H4.5Z" fill="#004D3B" />
    </svg>
  );
}

function Sidebar({ workspace, user, items, collapsed, onItemClick }) {
  const location = useLocation();
  const userRole = user?.role || "";
  const [badges, setBadges] = useState({});

  useEffect(() => {
    if (workspace !== "tracker") {
      setBadges({});
      return;
    }

    let cancelled = false;
    const loadCounts = async () => {
      const [recRes, dupRes, attRes] = await Promise.allSettled([
        getTrackerRecommendationQueue({ page: 1, pageSize: 1 }),
        getTrackerDuplicateReviews(),
        getTrackerAttentionCentre({ page: 1, pageSize: 1 }),
      ]);

      if (cancelled) {
        return;
      }

      const next = {};
      if (recRes.status === "fulfilled") {
        const pending = recRes.value?.summary?.pendingCount ?? 0;
        if (pending > 0) next.recommendations = pending;
      }
      if (dupRes.status === "fulfilled") {
        const rows = Array.isArray(dupRes.value) ? dupRes.value : [];
        const pendingDup = rows.filter((item) => item.status === "PENDING_REVIEW").length;
        if (pendingDup > 0) next.duplicates = pendingDup;
      }
      if (attRes.status === "fulfilled") {
        const openAlerts = attRes.value?.summary?.totalOpen ?? 0;
        if (openAlerts > 0) next.attention = openAlerts;
      }

      setBadges(next);
    };

    loadCounts();
    return () => {
      cancelled = true;
    };
  }, [workspace, location.pathname]);

  const visibleItems = items.filter(
    (item) => !item.roles || item.roles.includes(userRole),
  );

  const hasGroups = visibleItems.some((item) => Boolean(item.group));

  const groupedSections = hasGroups
    ? visibleItems.reduce((groups, item) => {
        const groupName = item.group || "Navigation";
        if (!groups[groupName]) {
          groups[groupName] = [];
        }
        groups[groupName].push(item);
        return groups;
      }, {})
    : { "": visibleItems };

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .map((item) => item.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("") || "NU";

  const renderNavLink = (item) => {
    const Icon = item.icon;
    const badgeCount = badges[item.key];

    return (
      <NavLink
        key={item.key}
        to={item.to}
        className={({ isActive }) => {
          const isRegisterRoute =
            location.pathname.startsWith("/portal/beneficiaries/register") ||
            location.pathname.startsWith("/tracker/beneficiaries/register");
          const isBeneficiariesRoot =
            item.to === "/portal/beneficiaries" ||
            item.to === "/tracker/beneficiaries";
          const isActiveClass =
            isActive && !(isRegisterRoute && isBeneficiariesRoot);

          return isActiveClass ? "app-nav-item active" : "app-nav-item";
        }}
        onClick={onItemClick}
        title={collapsed ? item.label : undefined}
        aria-label={collapsed ? item.label : undefined}
      >
        <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
        <span className="app-nav-item-label">{item.label}</span>
        {!collapsed && badgeCount ? (
          <span className="app-nav-badge">{badgeCount}</span>
        ) : null}
      </NavLink>
    );
  };

  return (
    <aside className={`app-sidebar workspace-${workspace}`} aria-label="Primary navigation">
      <div className={`app-brand workspace-${workspace}`}>
        <NirmaanBrandMark workspace={workspace} />
        <div className="app-brand-meta">
          <h1>Nirmaan One</h1>
          <span className={`app-workspace-pill workspace-${workspace}`}>
            {workspace === "portal" ? "Programme Portal" : "Tracker"}
          </span>
        </div>
      </div>

      <nav className="app-nav" id="primary-navigation">
        {Object.entries(groupedSections).map(([groupLabel, groupItems]) => (
          <div key={groupLabel || "default"} className="app-nav-group">
            {!collapsed && groupLabel ? (
              <p className="app-nav-group-label">{groupLabel}</p>
            ) : null}
            <div className="app-nav-group-items">
              {groupItems.map(renderNavLink)}
            </div>
          </div>
        ))}
      </nav>

      <div className="app-sidebar-footer">
        <div className="app-sidebar-footer-row">
          <NavLink
            to="/help"
            className={({ isActive }) =>
              isActive ? "app-nav-item active app-sidebar-help" : "app-nav-item app-sidebar-help"
            }
            onClick={onItemClick}
            title={collapsed ? "Help & Guide" : undefined}
            aria-label={collapsed ? "Help & Guide" : undefined}
          >
            <HelpCircle size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Help</span>
          </NavLink>

          <NavLink
            to="/profile"
            className="app-sidebar-avatar-link"
            onClick={onItemClick}
            title={user?.fullName || "Profile"}
            aria-label={`Open profile for ${user?.fullName || "Nirmaan User"}`}
          >
            <span className="app-sidebar-user-avatar" aria-hidden="true">
              {initials}
            </span>
          </NavLink>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
