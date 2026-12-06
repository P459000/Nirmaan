import { useState } from "react";
import { Bell, BellRing, BriefcaseBusiness, Clock3 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

function ProfilePage() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState({
    notifyRecommendations: true,
    notifyAlerts: true,
    defaultProgramme: "SCHOOL_ADOPTION",
    timezone: "Asia/Kolkata",
  });

  const onChange = (event) => {
    const { name, value, type, checked } = event.target;
    setPreferences((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  return (
    <section>
      <header className="page-header">
        <h2>User Profile and Preferences</h2>
        <p>Profile details and notification preferences for current user</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Name</h4>
          <p>{user?.fullName || "-"}</p>
        </div>
        <div>
          <h4>Username</h4>
          <p>{user?.username || "-"}</p>
        </div>
        <div>
          <h4>Role</h4>
          <p>{user?.role || "-"}</p>
        </div>
      </div>

      <form className="beneficiary-form" aria-label="Preferences form">
        <section className="form-section">
          <div className="form-section-head">
            <h3>Notification and Workspace Preferences</h3>
            <p>Adjust how updates appear for recommendations, alerts, and default programme scope.</p>
          </div>

          <div className="form-grid">
          <label className="checkbox-row form-field">
            <input
              type="checkbox"
              name="notifyRecommendations"
              checked={preferences.notifyRecommendations}
              onChange={onChange}
            />
            <span>
              <Bell size={16} style={{ marginRight: 6, verticalAlign: "text-bottom" }} aria-hidden="true" />
              Notify on recommendations
            </span>
          </label>

          <label className="checkbox-row form-field">
            <input
              type="checkbox"
              name="notifyAlerts"
              checked={preferences.notifyAlerts}
              onChange={onChange}
            />
            <span>
              <BellRing size={16} style={{ marginRight: 6, verticalAlign: "text-bottom" }} aria-hidden="true" />
              Notify on alerts
            </span>
          </label>

            <div className="form-field">
              <label className="form-label" htmlFor="profile-default-programme">Default programme</label>
              <div className="form-control-wrap">
                <BriefcaseBusiness className="form-control-icon" aria-hidden="true" />
                <select
                  id="profile-default-programme"
                  className="form-control has-leading-icon"
                  name="defaultProgramme"
                  value={preferences.defaultProgramme}
                  onChange={onChange}
                >
                  <option value="SCHOOL_ADOPTION">School Adoption</option>
                  <option value="SKILL_DEVELOPMENT">Skill Development</option>
                  <option value="IMPACT_HIRING">Impact Hiring</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="profile-timezone">Timezone</label>
              <div className="form-control-wrap">
                <Clock3 className="form-control-icon" aria-hidden="true" />
                <input id="profile-timezone" className="form-control has-leading-icon" name="timezone" value={preferences.timezone} onChange={onChange} />
              </div>
            </div>
          </div>
        </section>
      </form>
    </section>
  );
}

export default ProfilePage;
