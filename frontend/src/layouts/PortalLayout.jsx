import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  {
    label: "Dashboard",
    to: "/programme-portal",
    roles: ["ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"],
  },
  {
    label: "Programmes",
    to: "/programme-portal/programs",
    roles: ["ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"],
  },
  {
    label: "Register Beneficiary",
    to: "/programme-portal/register-beneficiary",
    roles: ["ADMIN", "PROGRAMME_OPERATOR"],
  },
  {
    label: "Enrollments",
    to: "/programme-portal/enrollments",
    roles: ["ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"],
  },
  {
    label: "Beneficiaries",
    to: "/programme-portal/beneficiaries",
    roles: ["ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"],
  },
];

function PortalLayout() {
  const { user, logout } = useAuth();
  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <h1>Nirmaan Programme Portal</h1>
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
              end={item.to === "/programme-portal"}
              className={({ isActive }) =>
                isActive ? "portal-nav-link active" : "portal-nav-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="portal-content">
        <Outlet />
      </main>
    </div>
  );
}

export default PortalLayout;
