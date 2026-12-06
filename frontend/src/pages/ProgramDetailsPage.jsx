import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProgramById, getPrograms } from "../services/programService";
import { programSlugFromCode, titleCase } from "../utils/programUtils";

function ProgramDetailsPage() {
  const { programSlug } = useParams();
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const displaySlug = useMemo(() => titleCase(programSlug.replace(/-/g, " ")), [programSlug]);

  useEffect(() => {
    const loadProgram = async () => {
      try {
        setLoading(true);
        const programs = await getPrograms();
        const matched = programs.find((item) => programSlugFromCode(item.code) === programSlug);

        if (!matched) {
          setError("Programme not found");
          return;
        }

        const details = await getProgramById(matched.id);
        setProgram(details);
      } catch (err) {
        setError("Unable to load programme details");
      } finally {
        setLoading(false);
      }
    };

    loadProgram();
  }, [programSlug]);

  if (loading) {
    return <p className="info">Loading programme details...</p>;
  }

  if (error) {
    return (
      <section>
        <h2>{displaySlug}</h2>
        <p className="error">{error}</p>
        <Link className="inline-link" to="/programme-portal/programs">
          Back to programmes
        </Link>
      </section>
    );
  }

  return (
    <section>
      <header className="page-header">
        <h2>{program.name}</h2>
        <p>{program.description}</p>
      </header>

      <div className="details-grid">
        <div>
          <h4>Programme Code</h4>
          <p>{program.code}</p>
        </div>
        <div>
          <h4>Status</h4>
          <p>{program.active ? "Active" : "Inactive"}</p>
        </div>
        <div>
          <h4>Total Beneficiaries</h4>
          <p>{program.totalBeneficiaries}</p>
        </div>
      </div>

      <Link className="inline-link" to="/programme-portal/programs">
        Back to programmes
      </Link>
    </section>
  );
}

export default ProgramDetailsPage;
