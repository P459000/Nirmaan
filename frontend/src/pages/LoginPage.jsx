import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  Lock,
  School,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import nirmaanLogo from "../assets/nirmaan-logo.png";
import careerGuidanceAvif from "../assets/carrer-gudance.avif";
import careerGuidanceWebp from "../assets/carrer-gudance.webp";
import careerGuidanceImage from "../assets/carrer-gudance.png";
import childEducationAvif from "../assets/child-education.avif";
import childEducationWebp from "../assets/child-education.webp";
import childEducationImage from "../assets/child-education.png";
import digitalLabAvif from "../assets/digital-lab.avif";
import digitalLabWebp from "../assets/digital-lab.webp";
import digitalLabImage from "../assets/digital-lab.png";
import upskillingAvif from "../assets/job-upskilling.avif";
import upskillingWebp from "../assets/job-upskilling.webp";
import upskillingImage from "../assets/job-upskilling.png";
import placementAvif from "../assets/job_placement.avif";
import placementWebp from "../assets/job_placement.webp";
import placementImage from "../assets/job_placement.png";
import mentorshipAvif from "../assets/mentorship.avif";
import mentorshipWebp from "../assets/mentorship.webp";
import mentorshipImage from "../assets/mentorship.png";

const programmeCards = [
  {
    key: "child-education",
    title: "Child Education",
    description: "Learning support and school continuity for young students.",
    image: {
      avif: childEducationAvif,
      webp: childEducationWebp,
      png: childEducationImage,
    },
    imageClass: "program-child",
  },
  {
    key: "job-upskilling",
    title: "Job Upskilling",
    description: "Practical skill-building that improves employability.",
    image: {
      avif: upskillingAvif,
      webp: upskillingWebp,
      png: upskillingImage,
    },
    imageClass: "program-upskilling",
  },
  {
    key: "job-placement",
    title: "Job Placement",
    description: "Career pathways through interviews, offers, and placement.",
    image: {
      avif: placementAvif,
      webp: placementWebp,
      png: placementImage,
    },
    imageClass: "program-placement",
  },
  {
    key: "digital-lab",
    title: "Digital Lab",
    description: "Technology-enabled learning access for underserved communities.",
    image: {
      avif: digitalLabAvif,
      webp: digitalLabWebp,
      png: digitalLabImage,
    },
    imageClass: "program-digital-lab",
  },
  {
    key: "mentorship",
    title: "Mentorship",
    description: "Guidance from volunteers and professionals for sustained growth.",
    image: {
      avif: mentorshipAvif,
      webp: mentorshipWebp,
      png: mentorshipImage,
    },
    imageClass: "program-mentorship",
  },
  {
    key: "career-guidance",
    title: "Career Guidance",
    description: "Career awareness, pathways, and planning for better outcomes.",
    image: {
      avif: careerGuidanceAvif,
      webp: careerGuidanceWebp,
      png: careerGuidanceImage,
    },
    imageClass: "program-career-guidance",
  },
];

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    username: "admin",
    password: "Nirmaan@123",
    workspace: "tracker",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showDemo, setShowDemo] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const touchStartXRef = useRef(null);
  const dragStartXRef = useRef(null);

  const onPrevHero = () => {
    setHeroIndex((current) =>
      (current - 1 + programmeCards.length) % programmeCards.length,
    );
  };

  const onNextHero = () => {
    setHeroIndex((current) => (current + 1) % programmeCards.length);
  };

  const onHeroTouchStart = (event) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const onHeroTouchEnd = (event) => {
    if (touchStartXRef.current === null) {
      return;
    }

    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    const swipeThreshold = 35;

    if (deltaX > swipeThreshold) {
      onPrevHero();
    } else if (deltaX < -swipeThreshold) {
      onNextHero();
    }

    touchStartXRef.current = null;
  };

  const onHeroMouseDown = (event) => {
    dragStartXRef.current = event.clientX;
  };

  const onHeroMouseUp = (event) => {
    if (dragStartXRef.current === null) {
      return;
    }

    const deltaX = event.clientX - dragStartXRef.current;
    const dragThreshold = 45;

    if (deltaX > dragThreshold) {
      onPrevHero();
    } else if (deltaX < -dragThreshold) {
      onNextHero();
    }

    dragStartXRef.current = null;
  };

  const onHeroMouseLeave = () => {
    dragStartXRef.current = null;
  };

  const onHeroKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      onPrevHero();
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      onNextHero();
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");
      const auth = await login(form);

      if (auth.workspace === "portal") {
        navigate("/portal/dashboard", { replace: true });
        return;
      }

      navigate("/tracker/overview", { replace: true });
    } catch (apiError) {
      setError(apiError?.response?.data?.message || "Unable to login");
    } finally {
      setLoading(false);
    }
  };

  const activeWorkspaceLabel =
    form.workspace === "portal" ? "Programme Portal" : "Unified Tracker";

  return (
    <main className="login-ref-page">
      <section className="login-ref-shell">
        <aside className="login-ref-left">
          <div className="login-ref-brand-row">
            <div className="login-ref-logo-badge">
              <img
                src={nirmaanLogo}
                alt="Nirmaan"
                className="login-ref-brand-logo"
              />
            </div>
            <div>
              <h1>Nirmaan One Platform</h1>
              <p>Lifecycle Beneficiary Tracking</p>
            </div>
          </div>

          <div className="login-ref-hero-copy">
            <h2>Connecting journeys. Creating brighter futures.</h2>
            <p className="login-ref-subcopy">
              Unified beneficiary lifecycle tracking and programme impact management
              across education, skills, and employment.
            </p>
          </div>

          <ul className="login-ref-benefits">
            <li>
              <span className="login-ref-benefit-icon" aria-hidden="true">
                <School size={16} />
              </span>
              <div>
                <strong>Better Education</strong>
                <span>Stronger Foundations</span>
              </div>
            </li>
            <li>
              <span className="login-ref-benefit-icon" aria-hidden="true">
                <Users size={16} />
              </span>
              <div>
                <strong>Greater Opportunities</strong>
                <span>Skills for Future</span>
              </div>
            </li>
            <li>
              <span className="login-ref-benefit-icon" aria-hidden="true">
                <Briefcase size={16} />
              </span>
              <div>
                <strong>Lasting Impact</strong>
                <span>Lives Moving Forward</span>
              </div>
            </li>
          </ul>

          <div className="login-ref-media-block">
            <figure
              className="login-ref-hero-media"
              tabIndex={0}
              onKeyDown={onHeroKeyDown}
              aria-label="Programme image slider. Use left and right arrow keys to navigate."
            >
              <picture className="login-ref-hero-picture">
                <source srcSet={programmeCards[heroIndex].image.avif} type="image/avif" />
                <source srcSet={programmeCards[heroIndex].image.webp} type="image/webp" />
                <img
                  src={programmeCards[heroIndex].image.png}
                  alt={programmeCards[heroIndex].title}
                  loading="eager"
                  className={`login-ref-hero-image ${programmeCards[heroIndex].imageClass}`}
                  onTouchStart={onHeroTouchStart}
                  onTouchEnd={onHeroTouchEnd}
                  onMouseDown={onHeroMouseDown}
                  onMouseUp={onHeroMouseUp}
                  onMouseLeave={onHeroMouseLeave}
                />
              </picture>
              <div className="login-ref-hero-controls" aria-label="Hero image controls">
                <button
                  type="button"
                  className="login-ref-hero-nav"
                  onClick={onPrevHero}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="login-ref-hero-nav"
                  onClick={onNextHero}
                  aria-label="Next image"
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
              <figcaption>
                <strong>{programmeCards[heroIndex].title}</strong>
                <span>{programmeCards[heroIndex].description}</span>
              </figcaption>
            </figure>

            <div className="login-ref-dots" role="tablist" aria-label="Select programme highlight">
              {programmeCards.map((card, index) => (
                <button
                  key={card.key}
                  type="button"
                  role="tab"
                  aria-selected={heroIndex === index}
                  aria-label={card.title}
                  className={`login-ref-dot${heroIndex === index ? " active" : ""}`}
                  onClick={() => setHeroIndex(index)}
                />
              ))}
            </div>
          </div>
        </aside>

        <section className="login-ref-right">
          <div className="login-ref-right-inner">
            <p className="login-ref-secure-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Secure Sign-In</span>
            </p>
            <h3>Welcome back</h3>
            <p className="login-ref-subtitle">
              Choose your workspace and sign in to continue
            </p>

            <form className="login-form login-ref-form" onSubmit={onSubmit}>
              <fieldset className="workspace-fieldset login-ref-workspaces">
                <legend>Workspace</legend>

                <label
                  className={`workspace-option login-ref-workspace-card${
                    form.workspace === "tracker" ? " selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="workspace"
                    checked={form.workspace === "tracker"}
                    onChange={() =>
                      setForm((current) => ({ ...current, workspace: "tracker" }))
                    }
                  />
                  <div className="login-ref-workspace-top">
                    <span className="login-ref-workspace-icon" aria-hidden="true">
                      <Compass size={17} />
                    </span>
                    <span className="login-ref-workspace-radio" aria-hidden="true" />
                  </div>
                  <span className="login-ref-workspace-copy">
                    <strong>Unified Tracker</strong>
                    <small>Lifecycle analytics & cross-programme insights</small>
                  </span>
                </label>

                <label
                  className={`workspace-option login-ref-workspace-card${
                    form.workspace === "portal" ? " selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="workspace"
                    checked={form.workspace === "portal"}
                    onChange={() =>
                      setForm((current) => ({ ...current, workspace: "portal" }))
                    }
                  />
                  <div className="login-ref-workspace-top">
                    <span className="login-ref-workspace-icon" aria-hidden="true">
                      <FolderKanban size={17} />
                    </span>
                    <span className="login-ref-workspace-radio" aria-hidden="true" />
                  </div>
                  <span className="login-ref-workspace-copy">
                    <strong>Programme Portal</strong>
                    <small>Field registration, enrolments & updates</small>
                  </span>
                </label>
              </fieldset>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="login-username">
                  Username<span className="required-mark">*</span>
                </label>
                <div className="form-control-wrap">
                  <User className="form-control-icon" aria-hidden="true" />
                  <input
                    id="login-username"
                    className="form-control has-leading-icon"
                    placeholder="Enter your username"
                    value={form.username}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, username: event.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="login-password">
                  Password<span className="required-mark">*</span>
                </label>
                <div className="form-control-wrap">
                  <Lock className="form-control-icon" aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    className="form-control has-leading-icon has-trailing-icon"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, password: event.target.value }))
                    }
                    required
                  />
                  <button
                    type="button"
                    className="form-control-trailing-btn"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="login-ref-support-row">
                <label className="login-ref-remember-me" htmlFor="remember-me">
                  <input
                    id="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  <span>Remember me</span>
                </label>
                <Link className="inline-link" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              {error ? <p className="error" role="alert">{error}</p> : null}

              <button
                type="submit"
                className="btn btn-primary login-submit-btn"
                disabled={loading}
              >
                {loading ? "Signing in..." : `Sign in to ${activeWorkspaceLabel}`}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>

            <div className="login-ref-demo-wrap">
              <button
                type="button"
                className="login-ref-demo-chip"
                onClick={() => setShowDemo((current) => !current)}
                aria-expanded={showDemo}
              >
                <KeyRound size={14} aria-hidden="true" />
                <span>Demo Credentials</span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={showDemo ? "rotated" : ""}
                />
              </button>

              {showDemo ? (
                <div className="login-ref-demo">
                  <div>
                    <strong>Demo access</strong>
                    <p>Username: admin &nbsp;|&nbsp; Password: Nirmaan@123</p>
                  </div>
                  <button
                    type="button"
                    className="login-ref-demo-fill"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        username: "admin",
                        password: "Nirmaan@123",
                      }))
                    }
                  >
                    Fill
                  </button>
                </div>
              ) : null}
            </div>

            <footer className="login-ref-footer" aria-label="Legal and support links">
              <a href="https://nirmaan.org/privacy-policy" target="_blank" rel="noreferrer">
                Privacy
              </a>
              <span aria-hidden="true">·</span>
              <a href="https://nirmaan.org/terms-and-conditions" target="_blank" rel="noreferrer">
                Terms
              </a>
              <span aria-hidden="true">·</span>
              <a href="mailto:contact@nirmaan.org">Contact</a>
              <span aria-hidden="true">·</span>
              <a href="https://nirmaan.org/our-story" target="_blank" rel="noreferrer">
                About Nirmaan
              </a>
            </footer>
          </div>
        </section>
      </section>
    </main>
  );
}

export default LoginPage;
