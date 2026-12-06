import { Outlet } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import { portalNavigation, appLabels } from "../config/navigation";
import { useAuth } from "../context/AuthContext";

function ProgrammePortalLayout() {
  const { user, logout } = useAuth();

  return (
    <AppShell
      appName={appLabels.portal}
      navItems={portalNavigation}
      user={user}
      workspace="portal"
      onLogout={logout}
    >
      <Outlet />
    </AppShell>
  );
}

export default ProgrammePortalLayout;
