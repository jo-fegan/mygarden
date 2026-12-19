export default function ConfigError({ missingVariables }) {
  return (
    <main className="page-shell narrow">
      <header className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">✿</span>
        <span>My Garden Planner</span>
      </header>
      <section className="notice error-notice" role="alert">
        <h1>Supabase setup needed</h1>
        <p>The app needs these environment variables before you can sign in:</p>
        <ul>
          {missingVariables.map((variable) => <li key={variable}><code>{variable}</code></li>)}
        </ul>
        <p>For local development, add them to a <code>.env</code> file. For GitHub Pages, add them as repository Actions secrets. See the README for steps.</p>
      </section>
    </main>
  );
}
