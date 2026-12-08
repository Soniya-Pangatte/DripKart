import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="min-h-[75vh] bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased flex items-center justify-center px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-lg w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-8 sm:p-12 text-center shadow-[var(--shadow-soft)] space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-muted)]">
          404 — Page Not Found
        </p>
        <h1 className="text-4xl font-serif font-light text-[var(--text-primary)]">
          This page could not be found.
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          The link you followed may be broken or the page may have been moved.
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-2">
          <Link to="/">
            <button type="button" className="luxury-button-primary w-full sm:w-auto">
              Go Home
            </button>
          </Link>
          <Link to="/shop">
            <button type="button" className="luxury-button-secondary w-full sm:w-auto">
              Continue Shopping
            </button>
          </Link>
        </div>
      </div>
    </main>
  );
}
