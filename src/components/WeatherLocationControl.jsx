import { useEffect, useState } from "react";

export default function WeatherLocationControl({ value, onSave }) {
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setDraft(value), [value]);

  async function submit(event) {
    event.preventDefault();
    const place = draft.trim();
    if (!place || place === value) return;
    setSaving(true);
    setError("");
    try {
      await onSave(place);
    } catch (saveError) {
      setError(saveError.message || "Could not save the weather location.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="global-weather-form" onSubmit={submit}>
      <label className="visually-hidden" htmlFor="global-weather-place">Garden weather city</label>
      <input
        id="global-weather-place"
        value={draft}
        maxLength={120}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Weather city"
        aria-describedby={error ? "global-weather-error" : undefined}
      />
      <button type="submit" className="text-button" disabled={saving || !draft.trim() || draft.trim() === value}>
        {saving ? "Saving…" : "Set weather"}
      </button>
      {error && <span id="global-weather-error" className="inline-error" role="alert">{error}</span>}
    </form>
  );
}
