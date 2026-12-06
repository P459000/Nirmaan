function HelpPage() {
  return (
    <section>
      <header className="page-header">
        <h2>Help and Demo Guide</h2>
        <p>How to demonstrate the two-portal integration with fictional data</p>
      </header>

      <div className="state-card">
        <h3>What each portal represents</h3>
        <p>
          Programme Portal is the source system. Unified Tracker is the integrated
          decision workspace.
        </p>
      </div>

      <div className="state-card">
        <h3>Recommended demo flow</h3>
        <ol>
          <li>Register a beneficiary in Programme Portal.</li>
          <li>Create enrolment and update status milestones.</li>
          <li>Open Unified Tracker and review profile timeline.</li>
          <li>Review recommendations and attention items.</li>
          <li>Open integration monitor and reconciliation page.</li>
        </ol>
      </div>

      <div className="state-card">
        <h3>Webhook and API explanation</h3>
        <p>
          A webhook signals that data changed. Tracker then fetches complete
          beneficiary and enrolment data via REST APIs.
        </p>
      </div>

      <div className="state-card">
        <h3>Fictional data notice</h3>
        <p>Use only fictional beneficiary records for demonstration and testing.</p>
      </div>
    </section>
  );
}

export default HelpPage;
