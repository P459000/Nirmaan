import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";

function GlobalSearch({ workspace = "tracker" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") || "");
  const inputRef = useRef(null);

  useEffect(() => {
    setValue(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const onSubmit = (event) => {
    event.preventDefault();

    const trimmed = value.trim();
    const targetListPath =
      workspace === "portal" ? "/portal/beneficiaries" : "/tracker/beneficiaries";

    if (location.pathname.startsWith(targetListPath)) {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set("q", trimmed);
      } else {
        next.delete("q");
      }
      setSearchParams(next);
      return;
    }

    const destination = trimmed
      ? `${targetListPath}?q=${encodeURIComponent(trimmed)}`
      : targetListPath;
    navigate(destination);
  };

  return (
    <form className="search-bar" onSubmit={onSubmit} role="search">
      <label htmlFor="global-search" className="search-bar-input-wrap">
        <Search size={16} aria-hidden="true" />
        <input
          ref={inputRef}
          id="global-search"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search beneficiaries, IDs, programmes..."
          aria-label="Global beneficiary search"
        />
      </label>
      <button
        type="submit"
        className="search-kbd"
        aria-label="Run global search"
        title="Press ⌘K or Ctrl+K to search"
      >
        ⌘K
      </button>
    </form>
  );
}

export default GlobalSearch;
