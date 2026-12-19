import { useState } from "react";

export default function YardHome({ yards, onCreate, onOpen, onSignOut, loading, error }) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    const created = await onCreate(name.trim());
    if (created) setName("");
    setCreating(false);
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand-lockup" href={window.location.pathname} aria-label="My Garden Planner home">
          <span className="brand-mark" aria-hidden="true">✿</span><span>My Garden Planner</span>
        </a>
        <button className="quiet-button" onClick={onSignOut}>Sign out</button>
      </header>
      <section className="home-intro">
        <p className="eyebrow">CAIRNS · QUEENSLAND</p>
        <h1>Your outdoor spaces</h1>
        <p>Start with a yard. You can shape its grid as your garden grows.</p>
      </section>
      {error && <p className="notice error-notice" role="alert">{error}</p>}
      {loading ? (
        <p className="loading-message" role="status">Loading your yards…</p>
      ) : yards.length ? (
        <section className="yard-list" aria-label="Your yards">
          {yards.map((yard) => (
            <button className="yard-card" key={yard.id} onClick={() => onOpen(yard)}>
              <span className="yard-card-art" aria-hidden="true">▦</span>
              <span className="yard-card-content">
                <strong>{yard.name}</strong>
                <span>{yard.grid_rows} × {yard.grid_columns} cells</span>
              </span>
              <span className="yard-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </section>
      ) : !error ? (
        <section className="empty-state">
          <span className="empty-illustration" aria-hidden="true">⌂</span>
          <h2>A fresh patch to plan</h2>
          <p>You haven’t added a yard yet. Give one a name to get started.</p>
        </section>
      ) : null}
      <section className="create-yard">
        <h2>Add a yard</h2>
        <form className="create-yard-form" onSubmit={submit}>
          <label className="visually-hidden" htmlFor="yard-name">Yard name</label>
          <input id="yard-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required placeholder="e.g. Back garden" />
          <button type="submit" className="primary-button" disabled={creating}>{creating ? "Creating…" : "Create yard"}</button>
        </form>
        <p className="quiet-note">Each yard starts with a 12 × 12 relative grid. Cells have no real-world scale.</p>
      </section>
      <footer className="page-footer">A little planning, a lot of growing.</footer>
    </main>
  );
}
