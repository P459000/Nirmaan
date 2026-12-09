import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Plus, Search, ShieldCheck, UserPlus } from "lucide-react";
import { getBeneficiaries } from "../../services/beneficiaryService";
import { maskAadhaar } from "../tracker/trackerUtils";
import { useAuth } from "../../context/AuthContext";

const getInitials = (firstName = "", lastName = "", fallback = "NB") =>
  `${firstName} ${lastName}`
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || fallback;

function PortalBeneficiariesPage() {
  const { canEdit } = useAuth();
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async (nextSearch = "") => {
    try {
      setLoading(true);
      const data = await getBeneficiaries(nextSearch ? { search: nextSearch } : {});
      setRows(data);
      setError("");
    } catch (apiError) {
      setError("Unable to fetch beneficiaries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onSearch = async (event) => {
    event.preventDefault();
    await loadData(search);
  };

  return (
    <section className="portal-page portal-beneficiaries-page">
      <header className="portal-dash-header">
        <div>
          <h2>Portal Beneficiary Directory</h2>
          <p>Search, edit, enrol, and update beneficiary records</p>
        </div>
        <div className="portal-dash-header-actions">
          {canEdit ? (
            <Link className="btn btn-primary portal-cta-btn" to="/portal/beneficiaries/register">
              <Plus size={15} aria-hidden="true" />
              Register Beneficiary
            </Link>
          ) : null}
        </div>
      </header>

      <form onSubmit={onSearch} className="portal-dir-search-bar">
        <div className="filter-field">
          <Search className="filter-icon" aria-hidden="true" />
          <input
            className="filter-input has-leading-icon"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, Aadhaar, phone, email, or beneficiary ID"
          />
        </div>
        <button type="submit" className="btn btn-primary">
          <Search size={14} aria-hidden="true" /> Search
        </button>
      </form>

      {loading ? <p className="info">Loading beneficiaries...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Beneficiary</th>
              <th>Masked Aadhaar</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Education</th>
              <th>Donor</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((item) => {
                const fullName = `${item.firstName} ${item.lastName || ""}`.trim();
                const maskedId = maskAadhaar(item.aadhaarNumber);
                return (
                  <tr key={item.beneficiaryId}>
                    <td>
                      <div className="tracker-dir-user">
                        <span className="tracker-dir-avatar" aria-hidden="true">
                          {getInitials(item.firstName, item.lastName)}
                        </span>
                        <div>
                          <strong>{fullName || "-"}</strong>
                          <small>{item.beneficiaryId}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="tracker-masked-aadhaar">
                        {maskedId !== "-" ? <ShieldCheck size={14} aria-hidden="true" /> : null}
                        <span>{maskedId}</span>
                      </span>
                    </td>
                    <td>{item.phone || "-"}</td>
                    <td>{item.email || "-"}</td>
                    <td>
                      <span className="portal-edu-pill">{item.educationLevel || "-"}</span>
                    </td>
                    <td>{item.donorName || "-"}</td>
                    <td>
                      <div className="portal-dir-actions">
                        <Link
                          className="tracker-view-profile-btn"
                          to={`/portal/beneficiaries/${item.beneficiaryId}`}
                        >
                          <Eye size={13} aria-hidden="true" />
                          View
                        </Link>
                        <Link
                          className="portal-enrol-action-btn"
                          to={`/portal/enrollments/new?beneficiaryId=${item.beneficiaryId}`}
                        >
                          <UserPlus size={13} aria-hidden="true" />
                          Enrol
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7}>No beneficiaries found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default PortalBeneficiariesPage;
