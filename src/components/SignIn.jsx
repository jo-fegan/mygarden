import { useState } from "react";
import { supabase } from "../lib/supabase.js";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.href },
    });
    if (signInError) {
      setError(signInError.message);
      setStatus("idle");
      return;
    }
    setStatus("sent");
  }

  return (
    <main className="page-shell auth-layout">
      <section className="auth-card">
        <header className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">✿</span>
          <span>My Garden Planner</span>
        </header>
        <div className="auth-copy">
          <p className="eyebrow">YOUR GARDEN, GROWING</p>
          <h1>Make room for good things.</h1>
          <p>A calm place to plan the beds, paths and green spaces in your garden.</p>
        </div>
        {status === "sent" ? (
          <div className="notice success-notice" role="status">
            <h2>Check your inbox</h2>
            <p>We sent a sign-in link to <strong>{email}</strong>. Open it in this browser to continue.</p>
            <button className="text-button" onClick={() => setStatus("idle")}>Use a different email</button>
          </div>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            {error && <p className="inline-error" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending link…" : "Email me a sign-in link"}
            </button>
            <p className="quiet-note">No password needed. Your personal garden is only visible to your account.</p>
          </form>
        )}
      </section>
    </main>
  );
}
