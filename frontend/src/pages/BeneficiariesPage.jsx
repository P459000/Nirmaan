import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { getBeneficiaries } from "../services/beneficiaryService";

function BeneficiariesPage() {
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
    <section>
      <header className="page-header">
        <h2>Beneficiaries</h2>
        <p>Search and review beneficiary records</p>
      </header>

      <form onSubmit={onSearch} className="search-row">
        <div className="filter-field filter-field-wide">
          <Search className="filter-icon" aria-hidden="true" />
          <input
            className="filter-input has-leading-icon"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, Aadhaar, phone, email or beneficiary ID"
          />
        </div>
        <div className="filter-field-actions">
          <button type="submit" className="btn btn-primary">Search</button>
        </div>
      </form>

      {loading ? <p className="info">Loading beneficiaries...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table className="beneficiary-table">
          <thead>
            <tr>
              <th>Beneficiary ID</th>
              <th>Name</th>
              <th>Aadhaar</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Education</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.beneficiaryId}>
                <td>{item.beneficiaryId}</td>
                <td>{`${item.firstName} ${item.lastName || ""}`.trim()}</td>
                <td>{item.aadhaarNumber || "-"}</td>
                <td>{item.phone || "-"}</td>
                <td>{item.email || "-"}</td>
                <td>{item.educationLevel}</td>
                <td>
                  <Link to={`/programme-portal/beneficiaries/${item.beneficiaryId}`}>
                    View Details
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default BeneficiariesPage;
