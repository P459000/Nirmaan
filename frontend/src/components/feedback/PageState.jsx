export function PageLoadingState({ title = "Loading" }) {
  return (
    <section className="state-card" role="status" aria-live="polite">
      <div className="state-skeleton-title" />
      <div className="state-skeleton-line" />
      <p>{title}...</p>
    </section>
  );
}

export function PageEmptyState({ title, description, action }) {
  return (
    <section className="state-card" role="status" aria-live="polite">
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </section>
  );
}

export function PageErrorState({ message, onRetry }) {
  return (
    <section className="state-card state-error" role="alert">
      <h2>Something went wrong</h2>
      <p>{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </section>
  );
}
