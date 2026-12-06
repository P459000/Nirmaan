import { Link } from "react-router-dom";

function ForgotPasswordPage() {
  return (
    <main className="auth-shell-page">
      <section className="state-card auth-state-card">
        <h1>Forgot Password</h1>
        <p>
          For this hackathon demo, password reset is disabled. Use demo credentials
          or ask an admin to reset your account.
        </p>
        <p>
          Demo credentials: <strong>nirmaan / nirmaan</strong>
        </p>
        <Link className="btn btn-primary" to="/login">
          Back to login
        </Link>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;
