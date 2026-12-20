import { useMemo, useState } from "react";
import {
  GARDENATE_URL,
  NOT_AVAILABLE,
  PLANT_STAGES,
  STAGE_TRANSITIONS,
  TROPICAL_GARDENING_URL,
  VEGETABLES,
  searchVegetables,
} from "../lib/plants.js";

function durationLabel(duration) {
  if (duration.value === null) return NOT_AVAILABLE;
  if (typeof duration.value === "object") {
    return `${duration.value.min}–${duration.value.max} ${duration.value.unit}`;
  }
  return `${duration.value} weeks`;
}

export default function StageDurationPage() {
  const [query, setQuery] = useState("");
  const [selectedPlantId, setSelectedPlantId] = useState(VEGETABLES[0].id);
  const plants = useMemo(() => searchVegetables(query), [query]);
  const selectedPlant = VEGETABLES.find((plant) => plant.id === selectedPlantId) || VEGETABLES[0];

  function selectPlant(plant) {
    setSelectedPlantId(plant.id);
  }

  return (
    <main className="page-shell stage-guide-shell">
      <header className="topbar">
        <a className="brand-lockup" href={window.location.pathname} aria-label="My Garden Planner home">
          <span className="brand-mark" aria-hidden="true">✿</span><span>My Garden Planner</span>
        </a>
        <a className="back-button" href={window.location.pathname}>← Return to gardens</a>
      </header>
      <section className="stage-guide-intro">
        <p className="eyebrow">TROPICAL GROWING GUIDE</p>
        <h1>Plant stage durations</h1>
        <p>Browse each crop’s sourced timing. Unverified stages remain clearly marked unavailable; a total harvest window is shown separately when a source gives one without breaking it into stages.</p>
      </section>
      <div className="stage-guide-layout">
        <section className="stage-guide-catalogue" aria-label="Choose a plant">
          <label htmlFor="stage-guide-search">Search plants</label>
          <input id="stage-guide-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search vegetables and fruit" />
          <div className="stage-plant-grid" role="group" aria-label="Plant choices">
            {plants.map((plant) => (
              <button
                type="button"
                key={plant.id}
                className={`stage-plant-card ${selectedPlant.id === plant.id ? "selected" : ""}`}
                aria-pressed={selectedPlant.id === plant.id}
                onClick={() => selectPlant(plant)}
              >
                <span aria-hidden="true">{plant.icon}</span>
                <strong>{plant.name}</strong>
              </button>
            ))}
            {!plants.length && <p className="panel-empty">No plants match that search.</p>}
          </div>
        </section>
        <section className="stage-guide-detail" aria-live="polite">
          <h2><span aria-hidden="true">{selectedPlant.icon}</span> {selectedPlant.name}</h2>
          {selectedPlant.sowingToHarvest?.value && (
            <div className="harvest-window-card">
              <span>From sowing to harvest</span>
              <strong>{durationLabel(selectedPlant.sowingToHarvest)}</strong>
              <small>Source: {selectedPlant.sowingToHarvest.source.label} · Confidence: {selectedPlant.sowingToHarvest.confidence}</small>
            </div>
          )}
          <h3>Stage-to-stage timing</h3>
          <ol className="stage-transition-list">
            {STAGE_TRANSITIONS.map(({ from, to }) => {
              const duration = selectedPlant.stageDurationsWeeks[`${from}:${to}`];
              return (
                <li key={`${from}-${to}`}>
                  <span>{PLANT_STAGES.find((stage) => stage.value === from)?.label} → {PLANT_STAGES.find((stage) => stage.value === to)?.label}</span>
                  <strong>{durationLabel(duration)}</strong>
                  <small>Source: {duration.source?.label || "not verified"} · Confidence: {duration.confidence}</small>
                </li>
              );
            })}
          </ol>
          <p className="quiet-note">Every crop uses the same lifecycle for comparison. The separate harvest window is not divided into unsupported stage durations.</p>
          <div className="plant-source-links">
            <span>Allowed tropical references:</span>
            <a href={GARDENATE_URL} target="_blank" rel="noreferrer">Gardenate tropical calendar</a>
            <a href={TROPICAL_GARDENING_URL} target="_blank" rel="noreferrer">Rob Pyne’s Tropical Gardening</a>
          </div>
        </section>
      </div>
    </main>
  );
}
