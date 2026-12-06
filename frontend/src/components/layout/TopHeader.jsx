import { ChevronLeft, ChevronRight, Menu } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import GlobalSearch from "../navigation/GlobalSearch";
import NotificationButton from "../navigation/NotificationButton";
import UserMenu from "../navigation/UserMenu";
import { portalNavigation, trackerNavigation } from "../../config/navigation";
import { useAuth } from "../../context/AuthContext";

function TopHeader({
  user,
  workspace,
  sidebarCollapsed,
  menuOpen,
  onToggleSidebar,
  onToggleMenu,
  onLogout,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { canSwitchWorkspace, switchWorkspace } = useAuth();

  const navItems = workspace === "portal" ? portalNavigation : trackerNavigation;
  const matchedItem = [...navItems]
    .sort((left, right) => right.to.length - left.to.length)
    .find(
      (item) =>
        location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
    );

  const currentSectionLabel = matchedItem?.label ||
    (location.pathname.startsWith("/notifications")
      ? "Notifications"
      : location.pathname.startsWith("/profile")
        ? "Profile"
        : location.pathname.startsWith("/help")
          ? "Help"
          : "Workspace");

  const workspaceShortLabel =
    workspace === "portal" ? "Programme Portal" : "Unified Tracker";

  const handleWorkspaceChange = (nextWorkspace) => {
    if (nextWorkspace === workspace) {
      return;
    }

    const updated = switchWorkspace(nextWorkspace);
    navigate(updated === "portal" ? "/portal/dashboard" : "/tracker/overview");
  };

  return (
    <header className="app-header">
      <div className="header-left-group">
        <button
          type="button"
          className="icon-btn desktop-only"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
          aria-controls="primary-navigation"
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
        >
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>

        <button
          type="button"
          className="icon-btn mobile-only"
          onClick={onToggleMenu}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
        >
          <Menu size={18} />
        </button>

        <nav className="header-breadcrumb" aria-label="Current location">
          <span className="header-breadcrumb-root">{workspaceShortLabel}</span>
          <span className="header-breadcrumb-sep" aria-hidden="true">/</span>
          <strong className="header-breadcrumb-current">{currentSectionLabel}</strong>
        </nav>
      </div>

      <GlobalSearch workspace={workspace} />

      <div className="header-actions">
        {canSwitchWorkspace ? (
          <div className="header-workspace-switcher" role="group" aria-label="Switch workspace">
            <button
              type="button"
              className={workspace === "tracker" ? "active" : ""}
              onClick={() => handleWorkspaceChange("tracker")}
            >
              Tracker
            </button>
            <button
              type="button"
              className={workspace === "portal" ? "active" : ""}
              onClick={() => handleWorkspaceChange("portal")}
            >
              Portal
            </button>
          </div>
        ) : null}

        <NotificationButton />
        <UserMenu user={user} workspace={workspace} onLogout={onLogout} />
      </div>
    </header>
  );
}

export default TopHeader;
