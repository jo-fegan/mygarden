import { useEffect, useMemo, useRef, useState } from "react";
import { getVisiblePlantings, makeEmptyCells, PLANT_STAGES, positionKey, rebuildBeds, SUN_LEVELS, ZONES } from "../lib/garden.js";
import {
  calculateForecastDates,
  daysDelta,
  formatGardenDate,
  getStageDuration,
  getSunSuitability,
  GARDENATE_URL,
  NOT_AVAILABLE,
  recommendVegetables,
  searchVegetables,
  STAGE_TRANSITIONS,
  TROPICAL_AUSTRALIA_CLIMATE,
  TROPICAL_GARDENING_URL,
  VEGETABLES,
} from "../lib/plants.js";

const ZONE_LABELS = Object.fromEntries(ZONES.map(({ value, label }) => [value, label]));
const SUN_LEVEL_BY_VALUE = Object.fromEntries(SUN_LEVELS.map((level) => [level.value, level]));
const VEGETABLE_BY_ID = Object.fromEntries(VEGETABLES.map((vegetable) => [vegetable.id, vegetable]));

function ProfileFact({ label, fact }) {
  const value = Array.isArray(fact.value) ? fact.value.join(", ") : fact.value;
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value || NOT_AVAILABLE}
        <small>
          Source: {fact.source
            ? <a href={fact.source.url} target="_blank" rel="noreferrer">{fact.source.label}</a>
            : "not verified"}
          {" · "}Confidence: {fact.confidence}
        </small>
      </dd>
    </div>
  );
}

export default function YardEditor({ yard, onBack, onLoad, onSave, onRename, onDelete }) {
  const [cells, setCells] = useState([]);
  const [beds, setBeds] = useState([]);
  const [plantings, setPlantings] = useState([]);
  const [plantingHistory, setPlantingHistory] = useState([]);
  const [selectedZone, setSelectedZone] = useState("garden_bed");
  const [selectedSunLevel, setSelectedSunLevel] = useState("full_sun");
  const [showSunMap, setShowSunMap] = useState(false);
  const [selectedBedId, setSelectedBedId] = useState("");
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [selectedVegetableId, setSelectedVegetableId] = useState(VEGETABLES[0].id);
  const [selectedPlantStage, setSelectedPlantStage] = useState(PLANT_STAGES[0].value);
  const [plantingMode, setPlantingMode] = useState(false);
  const [plantSearch, setPlantSearch] = useState("");
  const [plantPane, setPlantPane] = useState("information");
  const [editingYardName, setEditingYardName] = useState(false);
  const [yardNameDraft, setYardNameDraft] = useState(yard.name);
  const [confirmDeleteYard, setConfirmDeleteYard] = useState(false);
  const [deleteYardName, setDeleteYardName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const painting = useRef(false);
  const selectedBed = beds.find((bed) => bed.id === selectedBedId) || beds[0];
  const cellByPosition = useMemo(
    () => new Map(cells.map((cell) => [positionKey(cell.row_index, cell.column_index), cell])),
    [cells],
  );
  const bedByPosition = useMemo(() => {
    const map = new Map();
    for (const bed of beds) {
      for (const position of bed.cells) map.set(positionKey(position.row_index, position.column_index), bed.id);
    }
    return map;
  }, [beds]);
  const plantByPosition = useMemo(() => {
    const map = new Map();
    for (const plant of getVisiblePlantings(plantings, cells)) {
      const key = positionKey(plant.row_index, plant.column_index);
      map.set(key, plant);
    }
    return map;
  }, [plantings, cells]);
  const selectedPlant = plantings.find((plant) => plant.id === selectedPlantId && (
    bedByPosition.has(positionKey(plant.row_index, plant.column_index))
  ));
  const plantsInSelectedBed = selectedBed
    ? plantings.filter((plant) => selectedBed.cells.some(
      (position) => position.row_index === plant.row_index && position.column_index === plant.column_index,
    ))
    : [];
  const selectedVegetable = VEGETABLE_BY_ID[selectedPlant?.vegetable_id || selectedVegetableId] || VEGETABLES[0];
  const filteredVegetables = searchVegetables(plantSearch);
  const bedCropHistory = selectedBed
    ? plantingHistory.filter((plant) => selectedBed.cells.some(
      (position) => position.row_index === plant.row_index && position.column_index === plant.column_index,
    ))
    : [];
  const bedSunValues = selectedBed
    ? new Set(selectedBed.cells.map((position) =>
      cellByPosition.get(positionKey(position.row_index, position.column_index))?.sun_level,
    ).filter((level) => level && level !== "not_set"))
    : new Set();
  const recommendationSunLevel = bedSunValues.size === 1 ? [...bedSunValues][0] : null;
  const recommendations = useMemo(
    () => recommendVegetables([...plantsInSelectedBed, ...bedCropHistory], {
      sunLevel: recommendationSunLevel,
      climate: TROPICAL_AUSTRALIA_CLIMATE,
    }),
    [plantsInSelectedBed, bedCropHistory, recommendationSunLevel],
  );
  const selectedPlantCell = selectedPlant
    ? cellByPosition.get(positionKey(selectedPlant.row_index, selectedPlant.column_index))
    : null;
  const forecastDates = selectedPlant
    ? calculateForecastDates(
      selectedVegetable,
      selectedPlant.forecast_sown_date,
      selectedPlant.actual_dates,
    )
    : {};

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    onLoad(yard.id).then(({ cells: savedCells, beds: savedBeds, plantings: savedPlantings, plantingHistory: savedHistory }) => {
      if (!active) return;
      const positions = new Map(savedCells.map((cell) => [positionKey(cell.row_index, cell.column_index), cell]));
      const completeCells = makeEmptyCells(yard.grid_rows, yard.grid_columns).map((cell) => ({
        ...cell,
        ...positions.get(positionKey(cell.row_index, cell.column_index)),
      }));
      const groups = savedBeds.length ? savedBeds : rebuildBeds(completeCells, []);
      setCells(completeCells);
      setBeds(groups);
      setPlantings(savedPlantings);
      setPlantingHistory(savedHistory || []);
      setSelectedBedId(groups[0]?.id || "");
      setSelectedPlantId("");
      setPlantingMode(false);
      setDirty(false);
      setLoading(false);
    }).catch((loadError) => {
      if (!active) return;
      setError(loadError.message || "Could not load this yard.");
      setLoading(false);
    });
    return () => { active = false; };
  }, [yard.id, yard.grid_rows, yard.grid_columns, onLoad]);

  useEffect(() => {
    const endPainting = () => { painting.current = false; };
    window.addEventListener("pointerup", endPainting);
    window.addEventListener("pointercancel", endPainting);
    return () => {
      window.removeEventListener("pointerup", endPainting);
      window.removeEventListener("pointercancel", endPainting);
    };
  }, []);

  function paint(row, column) {
    const key = positionKey(row, column);
    if (cellByPosition.get(key)?.zone_type === selectedZone) return;
    const nextCells = cells.map((cell) =>
      cell.row_index === row && cell.column_index === column ? { ...cell, zone_type: selectedZone } : cell,
    );
    setCells(nextCells);
    setBeds((current) => rebuildBeds(nextCells, current));
    setDirty(true);
    setSavedMessage("");
  }

  function paintSun(row, column) {
    const key = positionKey(row, column);
    if (cellByPosition.get(key)?.zone_type !== "garden_bed") return;
    if (cellByPosition.get(key)?.sun_level === selectedSunLevel) return;
    setCells((current) => current.map((cell) =>
      cell.row_index === row && cell.column_index === column
        ? { ...cell, sun_level: selectedSunLevel }
        : cell,
    ));
    setDirty(true);
    setSavedMessage("");
  }

  function changeBed(field, value) {
    if (!selectedBed) return;
    setBeds((current) => current.map((bed) =>
      bed.id === selectedBed.id ? { ...bed, [field]: value } : bed,
    ));
    setDirty(true);
    setSavedMessage("");
  }

  function changePlantStage(value) {
    if (!selectedPlant) return;
    setPlantings((current) => current.map((plant) =>
      plant.id === selectedPlant.id ? { ...plant, stage: value } : plant,
    ));
    setDirty(true);
    setSavedMessage("");
  }

  function changePlant(field, value) {
    if (!selectedPlant) return;
    setPlantings((current) => current.map((plant) =>
      plant.id === selectedPlant.id ? { ...plant, [field]: value } : plant,
    ));
    setDirty(true);
    setSavedMessage("");
  }

  function changeActualDate(stage, value) {
    if (!selectedPlant) return;
    setPlantings((current) => current.map((plant) =>
      plant.id === selectedPlant.id
        ? { ...plant, actual_dates: { ...plant.actual_dates, [stage]: value || null } }
        : plant,
    ));
    setDirty(true);
    setSavedMessage("");
  }

  async function saveYardName(event) {
    event.preventDefault();
    const name = yardNameDraft.trim();
    if (!name || name.length > 80) return;
    setError("");
    try {
      await onRename(yard.id, name);
      setEditingYardName(false);
    } catch (renameError) {
      setError(renameError.message || "Could not rename this yard.");
    }
  }

  async function deleteYard() {
    if (deleteYardName.trim() !== yard.name) return;
    setError("");
    try {
      await onDelete(yard.id);
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this yard.");
    }
  }

  function removePlant() {
    if (!selectedPlant) return;
    setPlantings((current) => current.filter((plant) => plant.id !== selectedPlant.id));
    setSelectedPlantId("");
    setDirty(true);
    setSavedMessage("");
  }

  function handleCellClick(row, column) {
    if (showSunMap) return;
    const key = positionKey(row, column);
    const existingPlant = plantByPosition.get(key);
    const bedId = bedByPosition.get(key);
    if (existingPlant) {
      setSelectedPlantId(existingPlant.id);
      if (bedId) setSelectedBedId(bedId);
      return;
    }
    if (plantingMode) {
      if (!bedId) return;
      const plant = {
        id: crypto.randomUUID(),
        row_index: row,
        column_index: column,
        vegetable_id: selectedVegetableId,
        stage: selectedPlantStage,
        note: "",
        forecast_sown_date: null,
        actual_dates: {},
        sun_level_at_planting: cellByPosition.get(key)?.sun_level || "not_set",
      };
      setPlantings((current) => [...current, plant]);
      setSelectedPlantId(plant.id);
      setSelectedBedId(bedId);
      setDirty(true);
      setSavedMessage("");
      return;
    }
    if (bedId) setSelectedBedId(bedId);
  }

  async function save() {
    setSaving(true);
    setError("");
    setSavedMessage("");
    try {
      await onSave(yard.id, cells, beds, plantings);
      setDirty(false);
      setSavedMessage("Garden saved");
    } catch (saveError) {
      setError(saveError.message || "Could not save your garden.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-shell editor-shell">
      <header className="topbar editor-topbar">
        <button className="back-button" onClick={onBack}><span aria-hidden="true">←</span> All yards</button>
        <div className="editor-heading">
          <p className="eyebrow">YOUR GARDEN PLAN</p>
          {editingYardName ? (
            <form className="yard-rename-form" onSubmit={saveYardName}>
              <label className="visually-hidden" htmlFor="yard-title-edit">Yard name</label>
              <input id="yard-title-edit" value={yardNameDraft} maxLength={80} onChange={(event) => setYardNameDraft(event.target.value)} autoFocus />
              <button type="submit" className="text-button">Save</button>
              <button type="button" className="text-button" onClick={() => { setEditingYardName(false); setYardNameDraft(yard.name); }}>Cancel</button>
            </form>
          ) : (
            <button type="button" className="yard-title-button" onClick={() => { setYardNameDraft(yard.name); setEditingYardName(true); }}>
              <h1>{yard.name}</h1><span aria-hidden="true">✎</span>
            </button>
          )}
        </div>
        <button className="primary-button save-button" onClick={save} disabled={loading || saving || !dirty}>
          {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
        </button>
      </header>
      <div className="editor-layout">
        <section className="grid-panel">
          <div className="grid-toolbar">
            <div>
              <button
                type="button"
                className={`zone-option sun-map-toggle ${showSunMap ? "selected" : ""}`}
                aria-pressed={showSunMap}
                onClick={() => { setShowSunMap((current) => !current); setPlantingMode(false); setSelectedZone("garden_bed"); }}
              >
                {showSunMap ? "Hide sun map" : "Show sun map"}
              </button>
              {showSunMap ? (
                <div className="zone-picker sun-level-picker" role="group" aria-label="Choose a sun level to paint">
                  {SUN_LEVELS.map((level) => (
                    <button
                      type="button"
                      key={level.value}
                      className={`zone-option ${selectedSunLevel === level.value ? "selected" : ""}`}
                      aria-pressed={selectedSunLevel === level.value}
                      onClick={() => setSelectedSunLevel(level.value)}
                    >
                      <span className="sun-map-icon" aria-hidden="true">{level.icon}</span>
                      {level.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="zone-picker" role="group" aria-label="Choose a zone to paint">
                  {ZONES.map((zone) => (
                    <button
                      type="button"
                      key={zone.value}
                      className={`zone-option ${selectedZone === zone.value ? "selected" : ""}`}
                      aria-pressed={selectedZone === zone.value}
                      onClick={() => { setSelectedZone(zone.value); setPlantingMode(false); }}
                    >
                      <span className={`zone-swatch zone-${zone.value}`} aria-hidden="true" />
                      {zone.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="grid-help">
              {showSunMap
                ? "Choose a sun level, then tap or drag over garden-bed squares. Other zones are unchanged."
                : plantingMode
                  ? "Tap an empty garden-bed square to plant the selected vegetable."
                  : "Select a zone, then tap or drag over the grid to paint."}
            </p>
          </div>
          {loading ? <div className="grid-loading" role="status">Loading your garden…</div> : (
            <div className="grid-scroll">
              <div
                className="garden-grid"
                role="grid"
                aria-label={`${yard.name} garden grid`}
                style={{ "--columns": yard.grid_columns }}
                onPointerMove={(event) => {
                  if (!painting.current) return;
                  const target = document.elementFromPoint(event.clientX, event.clientY);
                  const cell = target?.closest("[data-row-index][data-column-index]");
                  if (!cell || !event.currentTarget.contains(cell)) return;
                  if (showSunMap) paintSun(Number(cell.dataset.rowIndex), Number(cell.dataset.columnIndex));
                  else paint(Number(cell.dataset.rowIndex), Number(cell.dataset.columnIndex));
                }}
              >
                {cells.map((cell) => {
                  const key = positionKey(cell.row_index, cell.column_index);
                  const bedId = bedByPosition.get(key);
                  const bed = beds.find((item) => item.id === bedId);
                  const plant = plantByPosition.get(key);
                  const sunLevel = SUN_LEVEL_BY_VALUE[cell.sun_level];
                  return (
                    <button
                      type="button"
                      role="gridcell"
                      key={key}
                      className={`garden-cell zone-${cell.zone_type}`}
                      data-row-index={cell.row_index}
                      data-column-index={cell.column_index}
                      aria-label={[
                        `Row ${cell.row_index + 1}, column ${cell.column_index + 1}: ${ZONE_LABELS[cell.zone_type]}`,
                        bed?.name,
                        plant && `${VEGETABLE_BY_ID[plant.vegetable_id]?.name || plant.vegetable_id}, ${PLANT_STAGES.find((stage) => stage.value === plant.stage)?.label || plant.stage}`,
                        showSunMap && `sun ${sunLevel?.label || "Not set"}`,
                      ].filter(Boolean).join(", ")}
                      onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        if (plantingMode && !showSunMap) return;
                        event.preventDefault();
                        painting.current = true;
                        if (showSunMap) paintSun(cell.row_index, cell.column_index);
                        else paint(cell.row_index, cell.column_index);
                      }}
                      onPointerEnter={() => {
                        if (!painting.current) return;
                        if (showSunMap) paintSun(cell.row_index, cell.column_index);
                        else paint(cell.row_index, cell.column_index);
                      }}
                      onClick={() => handleCellClick(cell.row_index, cell.column_index)}
                    >
                      {cell.zone_type === "lawn" && !plant && (
                        <svg className="grass-icon" viewBox="0 0 18 18" aria-hidden="true">
                          <path d="M3 15 5 7m2 8L8 4m2 11 2-7m1 7 2-5" />
                        </svg>
                      )}
                      {plant && <span className="plant-icon" aria-hidden="true">{VEGETABLE_BY_ID[plant.vegetable_id]?.icon || "🌱"}</span>}
                      {showSunMap && cell.zone_type === "garden_bed" && <span className={`sun-cell-icon sun-${cell.sun_level}`} aria-hidden="true">{sunLevel?.icon || "?"}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {error && <p className="notice error-notice editor-message" role="alert">{error}</p>}
          {savedMessage && <p className="notice success-notice editor-message" role="status">{savedMessage}</p>}
          {dirty && !saving && <p className="save-hint" role="status">You have unsaved changes.</p>}
        </section>
        <aside className="bed-panel" aria-label="Garden bed details">
          <div className="panel-title-row">
            <div><p className="eyebrow">CONNECTED GARDEN-BED CELLS</p><h2>{beds.length} {beds.length === 1 ? "bed" : "beds"}</h2></div>
            <span className="bed-count">{beds.length}</span>
          </div>
          {beds.length ? (
            <>
              <label htmlFor="bed-select">Choose a bed</label>
              <select id="bed-select" value={selectedBed?.id || ""} onChange={(event) => setSelectedBedId(event.target.value)}>
                {beds.map((bed) => <option value={bed.id} key={bed.id}>{bed.name} · {bed.cells.length} {bed.cells.length === 1 ? "cell" : "cells"}</option>)}
              </select>
              {selectedBed && (
                <div className="bed-fields">
                  <label htmlFor="bed-name">Bed name</label>
                  <input id="bed-name" value={selectedBed.name} maxLength={80} onChange={(event) => changeBed("name", event.target.value)} />
                </div>
              )}
            </>
          ) : (
            <p className="panel-empty">Paint one or more cells as a garden bed to create your first bed.</p>
          )}
          <section className="plant-panel" aria-label="Vegetable plantings">
            <div className="plant-panel-heading">
              <h3>{selectedPlant ? "Plant details" : `Plants${selectedBed ? ` in ${selectedBed.name}` : ""}`}</h3>
              <span className="plant-count">{plantsInSelectedBed.length}</span>
            </div>
            <div className="plant-pane-tabs" role="tablist" aria-label="Plant information pages">
              <button type="button" role="tab" aria-selected={plantPane === "information"} className={plantPane === "information" ? "selected" : ""} onClick={() => setPlantPane("information")}>Information</button>
              <button type="button" role="tab" aria-selected={plantPane === "durations"} className={plantPane === "durations" ? "selected" : ""} onClick={() => setPlantPane("durations")}>Stage durations</button>
            </div>
            {selectedBed && (
              <>
                {plantPane === "information" ? (
                  <>
                    <label htmlFor="plant-search">Search fruit and vegetables</label>
                    <input id="plant-search" type="search" value={plantSearch} onChange={(event) => setPlantSearch(event.target.value)} placeholder="e.g. pumpkin, lime" />
                    <label htmlFor="vegetable-select">Selected plant</label>
                    <select id="vegetable-select" value={selectedPlant?.vegetable_id || selectedVegetableId} onChange={(event) => { setSelectedVegetableId(event.target.value); setSelectedPlantId(""); }} disabled={showSunMap}>
                      {filteredVegetables.map((vegetable) => (
                        <option value={vegetable.id} key={vegetable.id}>{vegetable.icon} {vegetable.name}</option>
                      ))}
                    </select>
                    {!filteredVegetables.length && <p className="panel-empty">No crops match that search.</p>}
                    <div className="crop-profile" aria-live="polite">
                      <h4><span aria-hidden="true">{selectedVegetable.icon}</span> {selectedVegetable.name}</h4>
                      <dl>
                        <ProfileFact label="Description" fact={selectedVegetable.description} />
                        <ProfileFact label={`Climate (${TROPICAL_AUSTRALIA_CLIMATE})`} fact={selectedVegetable.climate} />
                        <ProfileFact label="Season" fact={selectedVegetable.season} />
                        <ProfileFact label="Sun preference" fact={selectedVegetable.sun} />
                        <ProfileFact label="Companions" fact={selectedVegetable.companions} />
                      </dl>
                      {selectedPlant && (
                        <p className={`sun-suitability ${selectedVegetable.sun.value && selectedPlantCell?.sun_level !== "not_set" && !selectedVegetable.sun.value.includes(selectedPlantCell?.sun_level) ? "sun-warning" : ""}`}>
                          <strong>Square sun:</strong> {getSunSuitability(selectedVegetable, selectedPlantCell?.sun_level)}
                        </p>
                      )}
                      <div className="plant-source-links">
                        Sources: {selectedVegetable.sources.map((source) => (
                          <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.label}</a>
                        ))}
                      </div>
                    </div>
                    {selectedPlant ? (
                      <div className="selected-plant">
                        <label htmlFor="existing-plant-stage">Current stage</label>
                        <select id="existing-plant-stage" value={selectedPlant.stage} onChange={(event) => changePlantStage(event.target.value)}>
                          {PLANT_STAGES.map((stage) => <option value={stage.value} key={stage.value}>{stage.label}</option>)}
                        </select>
                        <label htmlFor="plant-note">Notes for this plant</label>
                        <textarea id="plant-note" rows="3" maxLength="300" value={selectedPlant.note || ""} onChange={(event) => changePlant("note", event.target.value)} placeholder="Short description or observation" />
                        <label htmlFor="forecast-sown-date">Planned sowing date</label>
                        <input id="forecast-sown-date" type="date" value={selectedPlant.forecast_sown_date || ""} onChange={(event) => changePlant("forecast_sown_date", event.target.value || null)} />
                        <p className="date-display">Planned: {selectedPlant.forecast_sown_date ? formatGardenDate(selectedPlant.forecast_sown_date) : "Not entered"}</p>
                        <div className="timeline-table">
                          <h4>Forecast vs actual milestones</h4>
                          {PLANT_STAGES.map((stage) => {
                            const forecast = forecastDates[stage.value];
                            const actual = selectedPlant.actual_dates?.[stage.value] || "";
                            const delta = daysDelta(forecast, actual);
                            return (
                              <div className="timeline-row" key={stage.value}>
                                <strong>{stage.label}</strong>
                                <span>Forecast: {formatGardenDate(forecast)}</span>
                                <label htmlFor={`actual-${stage.value}`}>Actual</label>
                                <div>
                                  <input id={`actual-${stage.value}`} type="date" value={actual} onChange={(event) => changeActualDate(stage.value, event.target.value)} />
                                  <small className="date-display">{actual ? formatGardenDate(actual) : "Not entered"}</small>
                                </div>
                                <span className="timeline-delta">{delta === null ? "Δ: —" : `Δ: ${delta > 0 ? "+" : ""}${delta} days`}</span>
                              </div>
                            );
                          })}
                          <p className="quiet-note">Forecasts are not available where the referenced crop sources do not provide stage durations. Forecasts use actual sowing as their anchor when available.</p>
                        </div>
                        <button type="button" className="remove-plant-button" onClick={removePlant}>Remove plant</button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`plant-mode-button ${plantingMode ? "selected" : ""}`}
                          aria-pressed={plantingMode}
                          onClick={() => { setPlantingMode((current) => !current); setSelectedPlantId(""); }}
                          disabled={showSunMap}
                        >
                          {plantingMode ? "Done planting" : "Plant selected on grid"}
                        </button>
                        <label htmlFor="plant-stage">Stage when planting</label>
                        <select id="plant-stage" value={selectedPlantStage} onChange={(event) => setSelectedPlantStage(event.target.value)} disabled={showSunMap}>
                          {PLANT_STAGES.map((stage) => <option value={stage.value} key={stage.value}>{stage.label}</option>)}
                        </select>
                        {!plantsInSelectedBed.length && (
                          <div className="recommendations">
                            <h4>Suggestions for this bed</h4>
                            <p className="quiet-note">Ranked with available bed-history data. Climate, season, sun requirements and companion facts are not verified here, so no suitability is assumed.</p>
                            {recommendations.slice(0, 5).map(({ plant, reasons }) => (
                              <article className="recommendation-card" key={plant.id}>
                                <strong>{plant.icon} {plant.name}</strong>
                                <ul>{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                                <div className="recommendation-sources">
                                  {plant.sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.label}</a>)}
                                </div>
                                <button type="button" className="text-button" onClick={() => { setSelectedVegetableId(plant.id); setPlantingMode(true); }}>Select to plant</button>
                              </article>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <div className="stage-duration-page">
                    <label htmlFor="duration-crop">Crop</label>
                    <select id="duration-crop" value={selectedVegetableId} onChange={(event) => setSelectedVegetableId(event.target.value)}>
                      {VEGETABLES.map((plant) => <option value={plant.id} key={plant.id}>{plant.name}</option>)}
                    </select>
                    <h4>{selectedVegetable.name}: stage durations</h4>
                    <ol>
                      {STAGE_TRANSITIONS.map(({ from, to }) => {
                        const duration = getStageDuration(selectedVegetable, from, to);
                        return (
                          <li key={`${from}-${to}`}>
                            <span>{PLANT_STAGES.find((stage) => stage.value === from)?.label} → {PLANT_STAGES.find((stage) => stage.value === to)?.label}</span>
                            <strong>{duration.value === null ? NOT_AVAILABLE : `${duration.value} weeks`}</strong>
                            <small>Source: {duration.source || "not verified"} · Confidence: {duration.confidence}</small>
                          </li>
                        );
                      })}
                    </ol>
                    <p className="quiet-note">All crops use the same stage sequence. Unsupported durations are shown as unavailable rather than inferred.</p>
                    <p className="plant-source-links">
                      Sources: <a href={GARDENATE_URL} target="_blank" rel="noreferrer">Gardenate tropical calendar</a> ·{" "}
                      <a href={TROPICAL_GARDENING_URL} target="_blank" rel="noreferrer">Rob Pyne's Tropical Gardening</a>
                    </p>
                  </div>
                )}
              </>
            )}
            <p className="quiet-note">One plant per garden-bed square. Plantings outside beds remain stored and reappear if their square returns to a bed.</p>
          </section>
          <section className="yard-delete-panel">
            {!confirmDeleteYard ? (
              <button type="button" className="remove-plant-button" onClick={() => setConfirmDeleteYard(true)}>Delete this yard…</button>
            ) : (
              <div>
                <p><strong>Permanently delete {yard.name}?</strong> Its beds, map, plantings, and archived plant history will be removed.</p>
                <label htmlFor="confirm-yard-name">Type “{yard.name}” to confirm</label>
                <input id="confirm-yard-name" value={deleteYardName} onChange={(event) => setDeleteYardName(event.target.value)} />
                <button type="button" className="remove-plant-button" disabled={deleteYardName.trim() !== yard.name} onClick={deleteYard}>Delete yard permanently</button>
                <button type="button" className="text-button" onClick={() => { setConfirmDeleteYard(false); setDeleteYardName(""); }}>Cancel</button>
              </div>
            )}
          </section>
        </aside>
      </div>
      <footer className="page-footer">Grid cells are relative and do not represent a fixed distance.</footer>
    </main>
  );
}
