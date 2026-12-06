import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [status, setStatus] = useState("Checking backend...");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await api.get("/health");

        if (response.data?.success && response.data?.status === "UP") {
          setStatus("Backend Connected");
          return;
        }

        setStatus("Backend not ready");
      } catch (error) {
        setStatus("Backend not reachable");
      }
    };

    checkBackend();
  }, []);

  return (
    <main className="app-shell">
      <h1>Nirmaan One Platform</h1>
      <p>{status}</p>
      {!isAuthenticated ? (
        <Link className="cta-link" to="/login">
          Login
        </Link>
      ) : null}

      {isAuthenticated && ["ADMIN", "PROGRAMME_OPERATOR", "DATA_STEWARD"].includes(user?.role) ? (
        <Link className="cta-link" to="/programme-portal">
          Open Programme Portal
        </Link>
      ) : null}

      {isAuthenticated && ["ADMIN", "DATA_STEWARD", "TRACKER_VIEWER"].includes(user?.role) ? (
        <Link className="cta-link cta-alt" to="/unified-tracker">
          Open Unified Tracker
        </Link>
      ) : null}
    </main>
  );
}

export default HomePage;
