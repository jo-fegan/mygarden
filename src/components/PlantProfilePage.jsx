import { useEffect, useState } from "react";
import { loadPlantProfileOverride, savePlantProfileOverride } from "../lib/database.js";
import { VEGETABLES } from "../lib/plants.js";

const EMPTY_PROFILE = {
  description: "",
  season: "",
  sun: "",
  avoid_rotation: "",
  avoid_companion: "",
  companions: "",
  source_label: "",
  source_url: "",
};

const FIELDS = [
  ["description", "Description"],
  ["season", "Sowing / seedling season"],
  ["sun", "Sun preference"],
  ["avoid_rotation", "Avoid rotations"],
  ["avoid_companion", "Avoid companions"],
  ["companions", "Companions"],
];

export default function PlantProfilePage() {
  const query = new URLSearchParams(window.location.search);
  const plant = VEGETABLES.find(({ id }) => id === query.get("plant")) || VEGETABLES[0];
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const refresh = () => loadPlantProfileOverride(plant.id).then((stored) => {
      if (!active) return;
      setProfile({ ...EMPTY_PROFILE, ...stored });
      setError("");
    }).catch((loadError) => {
      if (active) setError(loadError.message || "Could not load this plant profile.");
    });
    refresh().finally(() => {
      if (active) setLoading(false);
    });
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [plant.id]);

  function update(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  async function submit(event) {
    event.preventDefault();
    const sourceLabel = profile.source_label.trim();
    const sourceUrl = profile.source_url.trim();
    if (Boolean(sourceLabel) !== Boolean(sourceUrl)) {
      setError("Enter both a source name and URL, or leave both blank.");
      return;
    }
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      setError("Source URLs must start with http:// or https://.");
      return;
    }
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await savePlantProfileOverride(plant.id, {
        ...Object.fromEntries(FIELDS.map(([field]) => [field, profile[field].trim()])),
        source_label: sourceLabel,
        source_url: sourceUrl,
      });
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message || "Could not save this plant profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-shell stage-guide-shell">
      <header className="topbar">
        <a className="brand-lockup" href={window.location.pathname} aria-label="My Garden Planner home">
          <span className="brand-mark" aria-hidden="true">✿</span><span>My Garden Planner</span>
        </a>
        <a className="back-button" href={window.location.pathname}>← Return to gardens</a>
      </header>
      <section className="manual-profile-page">
        <p className="eyebrow">YOUR PLANT LIBRARY</p>
        <h1><span aria-hidden="true">{plant.icon}</span> Manually populate {plant.name}</h1>
        <p>Enter profile information and its reference. These details are saved to your garden account.</p>
        {loading ? <p role="status">Loading plant profile…</p> : (
          <form className="manual-profile-form" onSubmit={submit}>
            {FIELDS.map(([field, label]) => (
              <label key={field} htmlFor={`profile-${field}`}>
                {label}
                <textarea id={`profile-${field}`} rows="2" value={profile[field]} onChange={(event) => update(field, event.target.value)} />
              </label>
            ))}
            <label htmlFor="profile-source-label">Source name</label>
            <input id="profile-source-label" value={profile.source_label} onChange={(event) => update("source_label", event.target.value)} placeholder="e.g. Gardenate" />
            <label htmlFor="profile-source-url">Source URL</label>
            <input id="profile-source-url" type="url" value={profile.source_url} onChange={(event) => update("source_url", event.target.value)} placeholder="https://" />
            {error && <p className="inline-error" role="alert">{error}</p>}
            {saved && <p className="notice success-notice" role="status">Plant profile saved.</p>}
            <button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save plant information"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
