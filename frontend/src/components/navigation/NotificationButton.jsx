import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";

function NotificationButton({ hasUnread = true }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      className="icon-btn header-notification-btn"
      onClick={() => navigate("/notifications")}
      aria-label="Notifications"
      title="View notifications"
    >
      <Bell size={17} aria-hidden="true" />
      {hasUnread ? <span className="header-notification-dot" aria-hidden="true" /> : null}
    </button>
  );
}

export default NotificationButton;
