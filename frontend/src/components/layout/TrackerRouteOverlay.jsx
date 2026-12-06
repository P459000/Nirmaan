import { X } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

function TrackerRouteOverlay({ title = "Details", children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const closeOverlay = () => {
    const backgroundLocation = location.state?.backgroundLocation;

    if (backgroundLocation) {
      navigate(backgroundLocation, { replace: true });
      return;
    }

    if (location.pathname.includes("/tracker/recommendations/")) {
      navigate("/tracker/recommendations", { replace: true });
      return;
    }

    if (location.pathname.includes("/tracker/integrations/")) {
      navigate("/tracker/integrations", { replace: true });
      return;
    }

    navigate("/tracker/beneficiaries", { replace: true });
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeOverlay();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [location.pathname, location.state, navigate]);

  return (
    <div className="tracker-route-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="tracker-route-overlay-backdrop" onClick={closeOverlay} />
      <section className="tracker-route-overlay-panel">
        <header className="tracker-route-overlay-header">
          <button
            type="button"
            className="tracker-route-overlay-back"
            onClick={closeOverlay}
          >
            <span aria-hidden="true">←</span> Back to list
          </button>
          <h3>{title}</h3>
          <button
            type="button"
            className="tracker-route-overlay-close"
            onClick={closeOverlay}
            aria-label="Close details overlay"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="tracker-route-overlay-content">{children}</div>
      </section>
    </div>
  );
}

export default TrackerRouteOverlay;
