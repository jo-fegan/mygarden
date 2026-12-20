import { useCallback, useEffect, useState } from "react";
import { buildPlantStageEvents, formatGardenDate } from "../lib/plants.js";
import { describeWeatherCode, weatherProvider } from "../lib/weather.js";

const overviewCache = new Map();
const weatherCache = new Map();

function addDays(date, days) {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function mondayOfWeek(date = new Date()) {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

function storedWeatherPlace(yardId) {
  try {
    return localStorage.getItem(`weather-place:${yardId}`) || "";
  } catch {
    return "";
  }
}

function YardCalendar({ yard, onLoadOverview }) {
  const [overview, setOverview] = useState(null);
  const [weatherPlace, setWeatherPlace] = useState(() => storedWeatherPlace(yard.id));
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    setWeatherError("");
    try {
      let nextOverview = refresh ? null : overviewCache.get(yard.id);
      if (!nextOverview) {
        nextOverview = await onLoadOverview(yard.id);
        overviewCache.set(yard.id, nextOverview);
      }
      setOverview(nextOverview);
      const savedPlace = storedWeatherPlace(yard.id);
      if (savedPlace) {
        let nextWeather = refresh ? null : weatherCache.get(savedPlace);
        if (!nextWeather) {
          nextWeather = await weatherProvider.getForecast(savedPlace);
          weatherCache.set(savedPlace, nextWeather);
        }
        setWeather(nextWeather);
      } else {
        setWeather(null);
      }
    } catch (loadError) {
      setWeatherError(loadError.message || "Could not load the yard overview.");
    } finally {
      setLoading(false);
    }
  }, [onLoadOverview, yard.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitWeather(event) {
    event.preventDefault();
    const place = weatherPlace.trim();
    if (!place) return;
    setLoading(true);
    setWeatherError("");
    try {
      const forecast = await weatherProvider.getForecast(place);
      weatherCache.set(place, forecast);
      try {
        localStorage.setItem(`weather-place:${yard.id}`, place);
      } catch {
        // Continue showing the requested forecast even when browser storage is disabled.
      }
      setWeather(forecast);
    } catch (weatherLoadError) {
      setWeatherError(weatherLoadError.message || "Could not load the weather forecast.");
    } finally {
      setLoading(false);
    }
  }

  if (!overview) {
    return (
      <section className="yard-calendar">
        <button type="button" className="text-button" onClick={load} disabled={loading}>
          {loading ? "Loading overview…" : "Show two-week plan"}
        </button>
        {weatherError && <p className="inline-error" role="alert">{weatherError}</p>}
      </section>
    );
  }

  const weekStart = mondayOfWeek();
  const calendarStart = new Date().toISOString().slice(0, 10);
  const calendarDays = Array.from({ length: 14 }, (_, index) => addDays(calendarStart, index));
  const summaryStart = addDays(weekStart, -21);
  const summaryEnd = addDays(weekStart, 34);
  const events = buildPlantStageEvents(overview.plantings, overview.history, yard.name);
  const weatherByDate = new Map((weather?.dates || []).map((day) => [day.date, day]));

  return (
    <section className="yard-calendar">
      <div className="calendar-heading">
        <h3>Two-week garden and weather plan</h3>
        <button type="button" className="text-button" onClick={() => load(true)} disabled={loading}>Refresh plan</button>
      </div>
      <form className="weather-location-form" onSubmit={submitWeather}>
        <label htmlFor={`weather-place-${yard.id}`}>Town or city for weather</label>
        <div>
          <input id={`weather-place-${yard.id}`} value={weatherPlace} onChange={(event) => setWeatherPlace(event.target.value)} placeholder="Enter a town or city" />
          <button type="submit" className="text-button" disabled={loading || !weatherPlace.trim()}>Get forecast</button>
        </div>
        <p className="quiet-note">Weather is requested from Open-Meteo only when you submit a place. The place is saved in this browser only.</p>
      </form>
      {weather && (
        <p className="weather-attribution">Weather for {weather.place} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>
      )}
      {weatherError && <p className="inline-error" role="alert">{weatherError}</p>}
      <div className="weather-calendar" aria-label="Two-week weather forecast">
        {calendarDays.map((date) => {
          const day = weatherByDate.get(date);
          const dayEvents = events.filter((event) => event.date === date);
          return (
            <article className="weather-day" key={date}>
              <strong>{formatGardenDate(date)}</strong>
              {day ? (
                <span>{describeWeatherCode(day.code)} · {Math.round(day.low)}–{Math.round(day.high)}°C · rain {day.rainChance ?? "—"}%</span>
              ) : <span>{weather ? "Weather unavailable" : "Weather not loaded"}</span>}
              {dayEvents.map((event) => <small key={event.key}>{event.plant} · {event.stage}</small>)}
            </article>
          );
        })}
      </div>
      <h4>Plant stage dates · {formatGardenDate(summaryStart)} – {formatGardenDate(summaryEnd)}</h4>
      {events.filter((event) => event.date >= summaryStart && event.date <= summaryEnd).length ? (
        <ul className="garden-event-list">
          {events.filter((event) => event.date >= summaryStart && event.date <= summaryEnd).map((event) => (
            <li key={event.key}><time>{formatGardenDate(event.date)}</time><span>{event.plant} · {event.yard} · {event.stage}</span></li>
          ))}
        </ul>
      ) : <p className="quiet-note">No forecast or actual stage dates fall in this eight-week window. Unavailable source durations are not guessed.</p>}
    </section>
  );
}

export default function YardHome({ yards, onCreate, onOpen, onLoadOverview, onSignOut, loading, error }) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedYardIndex, setSelectedYardIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const selectedYard = yards[selectedYardIndex];

  useEffect(() => {
    if (selectedYardIndex >= yards.length) setSelectedYardIndex(Math.max(0, yards.length - 1));
  }, [selectedYardIndex, yards.length]);

  useEffect(() => {
    if (carouselPaused || yards.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setSelectedYardIndex((current) => (current + 1) % yards.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [carouselPaused, yards.length]);

  function showYard(index) {
    setSelectedYardIndex((index + yards.length) % yards.length);
  }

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
        <h1>Your outdoor spaces</h1>
        <p>Start with a yard. You can shape its grid as your garden grows.</p>
      </section>
      {error && <p className="notice error-notice" role="alert">{error}</p>}
      {loading ? (
        <p className="loading-message" role="status">Loading your yards…</p>
      ) : yards.length ? (
        <section className="yard-carousel" aria-label="Yard plans">
          <div className="yard-carousel-controls">
            <div className="yard-carousel-position">
              <span className="eyebrow">YARD {selectedYardIndex + 1} OF {yards.length}</span>
              <div className="yard-carousel-dots" role="group" aria-label="Choose a yard plan">
                {yards.map((yard, index) => (
                  <button
                    type="button"
                    key={yard.id}
                    className={`yard-carousel-dot ${index === selectedYardIndex ? "selected" : ""}`}
                    aria-label={`Show ${yard.name} plan`}
                    aria-pressed={index === selectedYardIndex}
                    onClick={() => showYard(index)}
                  />
                ))}
              </div>
            </div>
            <div className="yard-carousel-buttons">
              <button type="button" className="quiet-button" onClick={() => showYard(selectedYardIndex - 1)} aria-label="Previous yard" disabled={yards.length < 2}>← Previous</button>
              {yards.length > 1 && (
                <button type="button" className="text-button" onClick={() => setCarouselPaused((paused) => !paused)} aria-pressed={carouselPaused}>
                  {carouselPaused ? "Resume carousel" : "Pause on this yard"}
                </button>
              )}
              <button type="button" className="quiet-button" onClick={() => showYard(selectedYardIndex + 1)} aria-label="Next yard" disabled={yards.length < 2}>Next →</button>
            </div>
          </div>
          {selectedYard && (
            <article className="yard-card-wrap" key={selectedYard.id}>
              <div className="yard-card-row">
                <button className="yard-card" onClick={() => onOpen(selectedYard)}>
                  <span className="yard-card-art" aria-hidden="true">▦</span>
                  <span className="yard-card-content">
                    <strong>{selectedYard.name}</strong>
                    <span>{selectedYard.grid_rows} × {selectedYard.grid_columns} cells</span>
                  </span>
                  <span className="yard-arrow" aria-hidden="true">↗</span>
                </button>
                <button type="button" className="primary-button" onClick={() => onOpen(selectedYard)}>Edit yard</button>
              </div>
              <YardCalendar yard={selectedYard} onLoadOverview={onLoadOverview} />
            </article>
          )}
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
