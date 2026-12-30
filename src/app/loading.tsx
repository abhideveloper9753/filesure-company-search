export default function Loading() {
  return (
    <main className="wrap" role="status">
      <h2>Loading companies…</h2>
      {[1, 2, 3].map((i) => (
        <div key={i} className="skeleton" />
      ))}
    </main>
  );
}
