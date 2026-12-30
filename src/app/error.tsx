"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap empty" role="alert">
      <h2>Company data unavailable</h2>
      <p>
        We couldn’t load or validate the company directory. Please try again.
      </p>
      <button className="primary" onClick={reset}>
        Retry
      </button>
    </main>
  );
}
