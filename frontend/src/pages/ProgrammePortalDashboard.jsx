import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPrograms } from "../services/programService";
import { programSlugFromCode } from "../utils/programUtils";

function ProgrammePortalDashboard() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPrograms = async () => {
      try {
        setLoading(true);
        const result = await getPrograms();
        setPrograms(result);
      } catch (err) {
        setError("Unable to load programmes");
      } finally {
        setLoading(false);
      }
    };

    loadPrograms();
  }, []);

  return (
    <section>
      <header className="page-header">
        <h2>Programme Portal Dashboard</h2>
        <p>Manage core programmes and beneficiary journeys</p>
      </header>

      {loading && <p className="info">Loading programmes...</p>}
      {error && <p className="error">{error}</p>}

      <div className="program-grid">
        {programs.map((program) => (
          <article className="program-card" key={program.id}>
            <h3>{program.name}</h3>
            <p>{program.description}</p>
            <p className="stat">Total beneficiaries: {program.totalBeneficiaries}</p>

            <div className="card-actions">
              <Link to={`/programme-portal/programs/${programSlugFromCode(program.code)}`}>
                View beneficiaries
              </Link>
              <Link to="/programme-portal/register-beneficiary">
                Register beneficiary
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default ProgrammePortalDashboard;
