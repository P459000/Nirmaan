import { useMemo, useState } from "react";

const mockNotifications = [
  {
    id: "N-1001",
    type: "RECOMMENDATIONS",
    message: "3 recommendations pending review",
    read: false,
  },
  {
    id: "N-1002",
    type: "ATTENTION_ALERTS",
    message: "1 high severity alert requires action",
    read: false,
  },
  {
    id: "N-1003",
    type: "INTEGRATION_FAILURES",
    message: "Webhook processing failed for event EVT-1034",
    read: true,
  },
];

function NotificationsPage() {
  const [items, setItems] = useState(mockNotifications);

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read).length,
    [items],
  );

  const markRead = (id) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  };

  const markAllRead = () => {
    setItems((current) => current.map((item) => ({ ...item, read: true })));
  };

  return (
    <section>
      <header className="page-header">
        <h2>Notifications Centre</h2>
        <p>Unread notifications: {unreadCount}</p>
      </header>

      <div className="table-actions" style={{ marginBottom: "16px" }}>
        <button type="button" className="btn" onClick={markAllRead}>
          Mark all read
        </button>
      </div>

      <div className="timeline-list">
        {items.map((item) => (
          <article key={item.id} className="timeline-item">
            <h4>{item.type.replace(/_/g, " ")}</h4>
            <p>{item.message}</p>
            <div className="table-actions">
              <span className={item.read ? "attention-ok" : "attention-chip"}>
                {item.read ? "Read" : "Unread"}
              </span>
              {!item.read ? (
                <button type="button" className="inline-action" onClick={() => markRead(item.id)}>
                  Mark read
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default NotificationsPage;
