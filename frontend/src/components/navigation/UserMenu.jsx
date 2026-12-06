import { ChevronDown, HelpCircle, LogOut, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

function UserMenu({ user, workspace, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .map((item) => item.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("") || "NU";

  const roleLabel = user?.role
    ? user.role
        .toLowerCase()
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : workspace === "tracker"
      ? "Tracker"
      : "Portal";

  useEffect(() => {
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="user-menu-wrap" ref={menuRef}>
      <button
        type="button"
        className="user-menu-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="user-menu-avatar" aria-hidden="true">
          {initials}
        </span>
        <span className="user-menu-meta">
          <strong>{user?.fullName || "Nirmaan User"}</strong>
          <small>{roleLabel}</small>
        </span>
        <ChevronDown size={15} aria-hidden="true" className={open ? "rotated" : ""} />
      </button>

      {open ? (
        <div className="user-menu-popover" role="menu">
          <Link to="/profile" role="menuitem" onClick={() => setOpen(false)}>
            <UserRound size={15} aria-hidden="true" />
            <span>Profile & Account</span>
          </Link>
          <Link to="/help" role="menuitem" onClick={() => setOpen(false)}>
            <HelpCircle size={15} aria-hidden="true" />
            <span>Help & Documentation</span>
          </Link>
          <button
            type="button"
            className="user-menu-signout"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default UserMenu;
