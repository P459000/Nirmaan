import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  {
    label: "Dashboard",
    to: "/unified-tracker",
    roles: ["ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"],
  },
  {
    label: "Beneficiary Search",
    to: "/unified-tracker/beneficiaries",
    roles: ["ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"],
  },
  {
    label: "Student Progress Tracker",
    to: "/unified-tracker/progress",
    roles: ["ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"],
  },
  {
    label: "Recommendations",
    to: "/unified-tracker/recommendations",
    roles: ["ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"],
  },
  {
    label: "Alerts",
    to: "/unified-tracker/alerts",
    roles: ["ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"],
  },
  {
    label: "Integration Monitor",
    to: "/unified-tracker/integration-monitor",
    roles: ["ADMIN", "DATA_STEWARD"],
  },
];

function UnifiedTrackerLayout() {
  const { user, logout } = useAuth();
  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <div className="tracker-shell">
      <aside className="tracker-sidebar">
        <h1>Unified Beneficiary Tracker</h1>
        <div className="user-panel">
          <p>{user?.fullName}</p>
          <p>{user?.role}</p>
          <button type="button" className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
        <nav>
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/unified-tracker"}
              className={({ isActive }) =>
                isActive ? "tracker-nav-link active" : "tracker-nav-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="tracker-content">
        <Outlet />
      </main>
    </div>
  );
}

export default UnifiedTrackerLayout;
