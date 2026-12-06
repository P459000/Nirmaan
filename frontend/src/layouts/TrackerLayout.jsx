import { Outlet } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import { trackerNavigation, appLabels } from "../config/navigation";
import { useAuth } from "../context/AuthContext";

function TrackerLayout() {
  const { user, logout } = useAuth();

  return (
    <AppShell
      appName={appLabels.tracker}
      navItems={trackerNavigation}
      user={user}
      workspace="tracker"
      onLogout={logout}
    >
      <Outlet />
    </AppShell>
  );
}

export default TrackerLayout;
