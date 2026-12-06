import { useState } from "react";
import Sidebar from "./Sidebar";
import TopHeader from "./TopHeader";

function AppShell({ appName, navItems, user, workspace, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div
      className={`app-shell workspace-${workspace}${sidebarCollapsed ? " sidebar-collapsed" : ""}`}
    >
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className={`sidebar-wrapper ${menuOpen ? "open" : ""}`}>
        <Sidebar
          appName={appName}
          workspace={workspace}
          user={user}
          items={navItems}
          collapsed={sidebarCollapsed}
          onItemClick={() => setMenuOpen(false)}
        />
      </div>

      {menuOpen ? (
        <button
          type="button"
          className="sidebar-backdrop mobile-only"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="content-wrapper">
        <TopHeader
          user={user}
          workspace={workspace}
          sidebarCollapsed={sidebarCollapsed}
          menuOpen={menuOpen}
          onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
          onToggleMenu={() => setMenuOpen((value) => !value)}
          onLogout={onLogout}
        />

        <main id="main-content" className="page-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppShell;
