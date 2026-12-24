import { useEffect, useMemo, useRef, useState } from "react";
import { getVisiblePlantings, makeEmptyCells, PLANT_STAGES, positionKey, rebuildBeds, SUN_LEVELS, ZONES } from "../lib/garden.js";
import {
  calculateHarvestWindow,
  calculateForecastDates,
  daysDelta,
  daysDeltaFromWindow,
  formatGardenDate,
  recommendVegetables,
  TROPICAL_AUSTRALIA_CLIMATE,
  VEGETABLES,
} from "../lib/plants.js";
import { loadPlantProfileOverride } from "../lib/database.js";
import WeatherLocationControl from "./WeatherLocationControl.jsx";

const ZONE_LABELS = Object.fromEntries(ZONES.map(({ value, label }) => [value, label]));
const SUN_LEVEL_BY_VALUE = Object.fromEntries(SUN_LEVELS.map((level) => [level.value, level]));
const VEGETABLE_BY_ID = Object.fromEntries(VEGETABLES.map((vegetable) => [vegetable.id, vegetable]));

function ProfileFact({ label, fact }) {
  const value = Array.isArray(fact.value) ? fact.value.join(", ") : fact.value;
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value || <a href={`${window.location.pathname}?view=manual-populate&plant=${fact.plantId}`} target="_blank" rel="noreferrer">Manual populate</a>}
        {value && fact.source && <small>Source: <a href={fact.source.url} target="_blank" rel="noreferrer">{fact.source.label}</a></small>}
      </dd>
    </div>
  );
}

export default function YardEditor({ yard, onBack, onLoad, onSave, onRename, onDelete, weatherPlace, onSaveWeatherPlace }) {
  const [cells, setCells] = useState([]);
  const [beds, setBeds] = useState([]);
  const [plantings, setPlantings] = useState([]);
  const [selectedZone, setSelectedZone] = useState("garden_bed");
  const [selectedSunLevel, setSelectedSunLevel] = useState("full_sun");
  const [mapLayer, setMapLayer] = useState("plants");
  const [editorTab, setEditorTab] = useState("plants");
  const [selectedBedId, setSelectedBedId] = useState("");
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [selectedCellKey, setSelectedCellKey] = useState("");
  const [selectedVegetableId, setSelectedVegetableId] = useState(VEGETABLES[0].id);
  const [selectedPlantStage, setSelectedPlantStage] = useState(PLANT_STAGES[0].value);
  const [plantingMode, setPlantingMode] = useState("plan");
  const [plantStageDate, setPlantStageDate] = useState("");
  const [plantNoteDraft, setPlantNoteDraft] = useState("");
  const [profileOverride, setProfileOverride] = useState({});
  const [leavePrompt, setLeavePrompt] = useState(false);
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
  const selectedBed = selectedBedId === "none" ? undefined : beds.find((bed) => bed.id === selectedBedId) || beds[0];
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
  const selectedVegetable = VEGETABLE_BY_ID[selectedVegetableId] || VEGETABLES[0];
  const selectedCell = cellByPosition.get(selectedCellKey);
  const bedSunValues = selectedBed
    ? new Set(selectedBed.cells.map((position) =>
      cellByPosition.get(positionKey(position.row_index, position.column_index))?.sun_level,
    ).filter((level) => level && level !== "not_set"))
    : new Set();
  const recommendationSunLevel = selectedCell?.sun_level && selectedCell.sun_level !== "not_set"
    ? selectedCell.sun_level
    : bedSunValues.size === 1 ? [...bedSunValues][0] : null;
  const recommendations = useMemo(
    () => recommendVegetables(plantsInSelectedBed, {
      sunLevel: recommendationSunLevel,
      climate: TROPICAL_AUSTRALIA_CLIMATE,
    }),
    [plantsInSelectedBed, recommendationSunLevel],
  );
  useEffect(() => {
    let active = true;
    setProfileOverride({});
    loadPlantProfileOverride(selectedVegetable.id).then((profile) => {
      if (active) setProfileOverride(profile);
    }).catch((loadError) => {
      if (active) setError(loadError.message || "Could not load this plant's saved information.");
    });
    return () => { active = false; };
  }, [selectedVegetable.id]);
  const forecastDates = selectedPlant
    ? calculateForecastDates(
      selectedVegetable,
      selectedPlant.forecast_sown_date,
      selectedPlant.actual_dates,
    )
    : {};

  function profileFact(field, baseFact = {}) {
    const source = profileOverride.source_label && profileOverride.source_url
      ? { label: profileOverride.source_label, url: profileOverride.source_url }
      : baseFact.source;
    return {
      ...baseFact,
      value: profileOverride[field] || baseFact.value,
      source,
      plantId: selectedVegetable.id,
    };
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    onLoad(yard.id).then(({ cells: savedCells, beds: savedBeds, plantings: savedPlantings }) => {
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
      setSelectedBedId(groups[0]?.id || "");
      setSelectedPlantId("");
      setPlantingMode("plan");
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

  useEffect(() => {
    if (!dirty) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [dirty]);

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
    setSelectedPlantStage(value);
    setPlantStageDate(selectedPlant.actual_dates?.[value] || "");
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
    const key = positionKey(row, column);
    setSelectedCellKey(key);
    const existingPlant = plantByPosition.get(key);
    const bedId = bedByPosition.get(key);
    if (mapLayer === "plants") setSelectedBedId(bedId || "none");
    if (mapLayer !== "plants") {
      if (bedId) setSelectedBedId(bedId);
      if (mapLayer === "layout") setEditorTab("beds");
      return;
    }
    if (existingPlant) {
      if (plantingMode === "pull") {
        setPlantings((current) => current.filter((plant) => plant.id !== existingPlant.id));
        setSelectedPlantId("");
        setDirty(true);
        setSavedMessage("");
        return;
      }
      setSelectedPlantId(existingPlant.id);
      setSelectedVegetableId(existingPlant.vegetable_id);
      setSelectedPlantStage(existingPlant.stage);
      setPlantStageDate(existingPlant.actual_dates?.[existingPlant.stage] || "");
      setPlantNoteDraft(existingPlant.note || "");
      if (bedId) setSelectedBedId(bedId);
      setEditorTab("plants");
      return;
    }
    if (plantingMode === "plant") {
      if (!bedId) return;
      const plant = {
        id: crypto.randomUUID(),
        row_index: row,
        column_index: column,
        vegetable_id: selectedVegetableId,
        stage: selectedPlantStage,
        note: plantNoteDraft,
        forecast_sown_date: null,
        actual_dates: plantStageDate ? { [selectedPlantStage]: plantStageDate } : {},
        sun_level_at_planting: cellByPosition.get(key)?.sun_level || "not_set",
      };
      setPlantings((current) => [...current, plant]);
      setSelectedPlantId(plant.id);
      setSelectedVegetableId(plant.vegetable_id);
      setSelectedBedId(bedId);
      setDirty(true);
      setSavedMessage("");
      setEditorTab("plants");
      return;
    }
    if (bedId) setSelectedBedId(bedId);
  }

  function requestLeave() {
    if (dirty) setLeavePrompt(true);
    else onBack();
  }

  async function leaveAfterSave() {
    if (await save()) {
      setLeavePrompt(false);
      onBack();
    }
  }

  async function save() {
    setSaving(true);
    setError("");
    setSavedMessage("");
    try {
      await onSave(yard.id, cells, beds, plantings);
      setDirty(false);
      setSavedMessage("Garden saved");
      return true;
    } catch (saveError) {
      setError(saveError.message || "Could not save your garden.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-shell editor-shell">
      <header className="topbar editor-topbar">
        <button className="back-button" onClick={requestLeave}><span aria-hidden="true">←</span> All yards</button>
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
        <WeatherLocationControl value={weatherPlace} onSave={onSaveWeatherPlace} />
        <button className="primary-button save-button" onClick={save} disabled={loading || saving || !dirty}>
          {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
        </button>
      </header>
      <div className="editor-layout">
        <section className="grid-panel">
          <div className="grid-toolbar">
            <div>
              <div className="map-layer-tabs" role="tablist" aria-label="Choose what to edit on the map">
                {[
                  { id: "plants", label: "Plant layer", icon: "🌱" },
                  { id: "layout", label: "Yard layout", icon: "▦" },
                  { id: "sun", label: "Sun layer", icon: "☀" },
                ].map((layer) => (
                  <button
                    type="button"
                    role="tab"
                    key={layer.id}
                    aria-selected={mapLayer === layer.id}
                    className={`map-layer-tab ${mapLayer === layer.id ? "selected" : ""}`}
                    onClick={() => { setMapLayer(layer.id); setEditorTab(layer.id === "plants" ? "plants" : layer.id === "layout" ? "beds" : editorTab); }}
                  >
                    <span aria-hidden="true">{layer.icon}</span>{layer.label}
                  </button>
                ))}
              </div>
              {mapLayer === "sun" ? (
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
              ) : mapLayer === "layout" ? (
                <div className="zone-picker" role="group" aria-label="Choose a zone to paint">
                  {ZONES.map((zone) => (
                    <button
                      type="button"
                      key={zone.value}
                      className={`zone-option ${selectedZone === zone.value ? "selected" : ""}`}
                      aria-pressed={selectedZone === zone.value}
                      onClick={() => setSelectedZone(zone.value)}
                    >
                      <span className={`zone-swatch zone-${zone.value}`} aria-hidden="true" />
                      {zone.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="plant-layer-controls" role="group" aria-label="Choose a plant-layer mode">
                  {[
                    ["plan", "Plan"],
                    ["plant", "Plant"],
                    ["pull", "Pull"],
                  ].map(([mode, label]) => (
                    <button
                      type="button"
                      key={mode}
                      className={`plant-mode-button ${plantingMode === mode ? "selected" : ""}`}
                      aria-pressed={plantingMode === mode}
                      onClick={() => { setPlantingMode(mode); setEditorTab("plants"); }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="grid-help">
              {mapLayer === "sun"
                ? "Choose a sun level, then tap or drag over garden-bed squares. Other zones are unchanged."
                : mapLayer === "plants"
                  ? plantingMode === "plant"
                    ? "Choose a plant and details in the right pane, then tap an empty garden-bed square."
                    : plantingMode === "pull"
                      ? "Tap a planted square to pull its plan out of the garden."
                      : "Select a square to see suggested plants and learn about crops."
                  : "Choose grass, bed, path or edging, then tap or drag over the grid. Select a bed square to manage its details."}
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
                  if (mapLayer === "sun") paintSun(Number(cell.dataset.rowIndex), Number(cell.dataset.columnIndex));
                  else if (mapLayer === "layout") paint(Number(cell.dataset.rowIndex), Number(cell.dataset.columnIndex));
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
                      className={`garden-cell zone-${cell.zone_type} ${selectedCellKey === key ? "selected" : ""}`}
                      data-row-index={cell.row_index}
                      data-column-index={cell.column_index}
                      aria-label={[
                        `Row ${cell.row_index + 1}, column ${cell.column_index + 1}: ${ZONE_LABELS[cell.zone_type]}`,
                        bed?.name,
                        plant && `${VEGETABLE_BY_ID[plant.vegetable_id]?.name || plant.vegetable_id}, ${PLANT_STAGES.find((stage) => stage.value === plant.stage)?.label || plant.stage}`,
                        mapLayer === "sun" && `sun ${sunLevel?.label || "Not set"}`,
                      ].filter(Boolean).join(", ")}
                      aria-selected={selectedCellKey === key}
                      onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        if (mapLayer === "plants") return;
                        event.preventDefault();
                        painting.current = true;
                        if (mapLayer === "sun") paintSun(cell.row_index, cell.column_index);
                        else paint(cell.row_index, cell.column_index);
                      }}
                      onPointerEnter={() => {
                        if (!painting.current) return;
                        if (mapLayer === "sun") paintSun(cell.row_index, cell.column_index);
                        else if (mapLayer === "layout") paint(cell.row_index, cell.column_index);
                      }}
                      onClick={() => handleCellClick(cell.row_index, cell.column_index)}
                    >
                      {cell.zone_type === "lawn" && !plant && (
                        <svg className="grass-icon" viewBox="0 0 18 18" aria-hidden="true">
                          <path d="M3 15 5 7m2 8L8 4m2 11 2-7m1 7 2-5" />
                        </svg>
                      )}
                      {plant && <span className="plant-icon" aria-hidden="true">{VEGETABLE_BY_ID[plant.vegetable_id]?.icon || "🌱"}</span>}
                      {mapLayer === "sun" && cell.zone_type === "garden_bed" && <span className={`sun-cell-icon sun-${cell.sun_level}`} aria-hidden="true">{sunLevel?.icon || "?"}</span>}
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
        <aside className="bed-panel" aria-label="Yard editing tools">
          <div className="editor-panel-tabs" role="tablist" aria-label="Yard details">
            {[
              { id: "beds", label: "Beds" },
              { id: "plants", label: "Plants" },
              { id: "forecast", label: "Forecast" },
            ].map((tab) => (
              <button
                type="button"
                role="tab"
                key={tab.id}
                aria-selected={editorTab === tab.id}
                className={editorTab === tab.id ? "selected" : ""}
                onClick={() => setEditorTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {editorTab === "beds" && (
            <section className="bed-management-panel" aria-label="Bed management">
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
                      <p className="quiet-note">{selectedBed.cells.length} squares · {plantsInSelectedBed.length} plants</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="panel-empty">Choose the Yard layout map layer, then paint one or more squares as a garden bed.</p>
              )}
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
            </section>
          )}
          {editorTab === "plants" && (
            <section className="plant-panel" aria-label="Vegetable plantings">
              <div className="plant-panel-heading">
                <h2>{plantingMode === "plan" ? "Plan this square" : plantingMode === "plant" ? "Place a plant" : "Pull a plant"}</h2>
                <span className="plant-count">{plantsInSelectedBed.length}</span>
              </div>
              {selectedBed ? (
                <>
                  {plantingMode === "plan" ? (
                    <>
                      <p className="quiet-note">{selectedCellKey ? `Selected square ${selectedCellKey.replace(":", ", ")}` : "Select a garden-bed square to see recommendations."}</p>
                      {selectedCellKey && (
                        <div className="recommendations">
                          <h4>Suggested plants</h4>
                          {recommendations.slice(0, 5).map(({ plant }) => (
                            <button
                              type="button"
                              className="suggested-plant"
                              key={plant.id}
                              onClick={() => { setSelectedVegetableId(plant.id); setSelectedPlantId(""); setPlantingMode("plant"); }}
                            >
                              <span aria-hidden="true">{plant.icon}</span>{plant.name}
                            </button>
                          ))}
                          {!recommendations.length && <p className="panel-empty">No suggestions are available for this square yet.</p>}
                        </div>
                      )}
                      <div className="learn-plant">
                        <h4>Learn a plant</h4>
                        <label htmlFor="learn-plant-search">Search and select a plant</label>
                        <input
                          id="learn-plant-search"
                          type="search"
                          list="learn-plant-options"
                          value={selectedVegetable.name}
                          onChange={(event) => {
                            const match = VEGETABLES.find((plant) => plant.name.toLowerCase() === event.target.value.toLowerCase());
                            if (match) {
                              setSelectedVegetableId(match.id);
                              setSelectedPlantId("");
                              setSelectedPlantStage(PLANT_STAGES[0].value);
                              setPlantStageDate("");
                              setPlantNoteDraft("");
                            }
                          }}
                        />
                        <datalist id="learn-plant-options">
                          {VEGETABLES.map((plant) => <option key={plant.id} value={plant.name} />)}
                        </datalist>
                        <div className="crop-profile" aria-live="polite">
                          <h4><span aria-hidden="true">{selectedVegetable.icon}</span> {selectedVegetable.name}</h4>
                          <dl>
                            <ProfileFact label="Description" fact={profileFact("description", selectedVegetable.description)} />
                            <ProfileFact
                              label="Sow / seedling season"
                              fact={profileFact("season", {
                                ...selectedVegetable.season,
                                value: selectedVegetable.seasonalSchedule.value
                                  ? Object.entries(selectedVegetable.seasonalSchedule.value)
                                    .filter(([, schedule]) => schedule.action.startsWith("sow"))
                                    .map(([season]) => season)
                                  : selectedVegetable.season.value,
                                source: selectedVegetable.seasonalSchedule.source,
                              })}
                            />
                            <ProfileFact label="Sun preference" fact={profileFact("sun", selectedVegetable.sun)} />
                            <ProfileFact label="Avoid rotations" fact={profileFact("avoid_rotation")} />
                            <ProfileFact label="Avoid companions" fact={profileFact("avoid_companion")} />
                            <ProfileFact
                              label="Companions"
                              fact={profileFact("companions", {
                                ...selectedVegetable.companions,
                                value: Array.isArray(selectedVegetable.companions.value)
                                  ? selectedVegetable.companions.value.map((id) => VEGETABLE_BY_ID[id]?.name || id).join(", ")
                                  : selectedVegetable.companions.value,
                              })}
                            />
                          </dl>
                        </div>
                      </div>
                    </>
                  ) : plantingMode === "pull" ? (
                    <p className="panel-empty">Tap a planted square on the map to remove a mistaken plant plan. Removed plans will not affect future recommendations.</p>
                  ) : (
                    <>
                      <label htmlFor="vegetable-select">Plant</label>
                      <input
                        id="vegetable-select"
                        type="search"
                        list="place-plant-options"
                        value={selectedVegetable.name}
                        onChange={(event) => {
                          const match = VEGETABLES.find((plant) => plant.name.toLowerCase() === event.target.value.toLowerCase());
                          if (match) {
                            setSelectedVegetableId(match.id);
                            setSelectedPlantId("");
                            setSelectedPlantStage(PLANT_STAGES[0].value);
                            setPlantStageDate("");
                            setPlantNoteDraft("");
                          }
                        }}
                      />
                      <datalist id="place-plant-options">
                        {VEGETABLES.map((plant) => <option key={plant.id} value={plant.name} />)}
                      </datalist>
                      <label htmlFor="plant-stage">{selectedPlant ? "Stage" : "Stage to place"}</label>
                      <select id="plant-stage" value={selectedPlant?.stage || selectedPlantStage} onChange={(event) => {
                        if (selectedPlant) changePlantStage(event.target.value);
                        else {
                          setSelectedPlantStage(event.target.value);
                          setPlantStageDate("");
                        }
                      }}>
                        {PLANT_STAGES.map((stage) => <option value={stage.value} key={stage.value}>{stage.label}</option>)}
                      </select>
                      <label htmlFor="plant-stage-date">Date for stage</label>
                      <input
                        id="plant-stage-date"
                        type="date"
                        value={selectedPlant ? (selectedPlant.actual_dates?.[selectedPlant.stage] || "") : plantStageDate}
                        onChange={(event) => selectedPlant
                          ? changeActualDate(selectedPlant.stage, event.target.value)
                          : setPlantStageDate(event.target.value)}
                      />
                      <label htmlFor="plant-note">Notes</label>
                      <textarea
                        id="plant-note"
                        rows="3"
                        maxLength={300}
                        value={selectedPlant?.note ?? plantNoteDraft}
                        onChange={(event) => selectedPlant ? changePlant("note", event.target.value) : setPlantNoteDraft(event.target.value)}
                        placeholder="Short description or observation"
                      />
                      {selectedPlant ? (
                        <button type="button" className="remove-plant-button" onClick={removePlant}>Remove plan</button>
                      ) : <p className="quiet-note">Tap an empty garden-bed square to place this plant and its details.</p>}
                    </>
                  )}
                </>
              ) : <p className="panel-empty">{selectedCellKey && beds.length ? "Select a garden-bed square to plan or place a plant." : "Create a garden bed in the Yard layout layer before placing plants."}</p>}
              <p className="quiet-note">One plant per garden-bed square. Plantings outside beds remain stored and reappear if their square returns to a bed.</p>
            </section>
          )}
          {editorTab === "forecast" && (
            <section className="timeline-table forecast-panel" aria-label="Plant forecast and actual dates">
              <h2>Forecast vs actual</h2>
              <a className="text-button duration-page-link" href={`${window.location.pathname}?view=stage-durations`} target="_blank" rel="noreferrer">
                Open stage-duration guide in a new tab ↗
              </a>
              {!selectedPlant ? (
                <p className="panel-empty">Select a plant on the Plant layer to record actual milestone dates. Forecast dates are calculated from sourced durations where available.</p>
              ) : (
                <>
                  <h3>{selectedVegetable.icon} {selectedVegetable.name}</h3>
                  {selectedVegetable.sowingToHarvest.value && (
                    <p className="forecast-harvest-source">
                      Harvest estimate: {selectedVegetable.sowingToHarvest.value.min}–{selectedVegetable.sowingToHarvest.value.max} months after sowing
                      {" · "}Source: {selectedVegetable.sowingToHarvest.source.label}
                      {" · "}{selectedVegetable.sowingToHarvest.confidence}
                    </p>
                  )}
                  <label htmlFor="forecast-sown-date">Planned sowing date</label>
                  <input id="forecast-sown-date" type="date" value={selectedPlant.forecast_sown_date || ""} onChange={(event) => changePlant("forecast_sown_date", event.target.value || null)} />
                  <p className="date-display">Planned: {selectedPlant.forecast_sown_date ? formatGardenDate(selectedPlant.forecast_sown_date) : "Not entered"}</p>
                  {PLANT_STAGES.map((stage) => {
                    const forecast = forecastDates[stage.value];
                    const actual = selectedPlant.actual_dates?.[stage.value] || "";
                    const harvestWindow = stage.value === "harvest"
                      ? calculateHarvestWindow(selectedVegetable, selectedPlant.forecast_sown_date, selectedPlant.actual_dates)
                      : null;
                    const delta = harvestWindow
                      ? daysDeltaFromWindow(harvestWindow.start, harvestWindow.end, actual)
                      : daysDelta(forecast, actual);
                    return (
                      <div className="timeline-row" key={stage.value}>
                        <strong>{stage.label}</strong>
                        <span>Forecast: {harvestWindow
                          ? `${formatGardenDate(harvestWindow.start)} – ${formatGardenDate(harvestWindow.end)}`
                          : formatGardenDate(forecast)}</span>
                        <label htmlFor={`actual-${stage.value}`}>Actual</label>
                        <div>
                          <input id={`actual-${stage.value}`} type="date" value={actual} onChange={(event) => changeActualDate(stage.value, event.target.value)} />
                          <small className="date-display">{actual ? formatGardenDate(actual) : "Not entered"}</small>
                        </div>
                        <span className="timeline-delta">{!actual || delta === null
                          ? "Δ: —"
                          : harvestWindow && delta === 0
                            ? "Within expected window"
                            : `Δ: ${delta > 0 ? "+" : ""}${delta} days`}</span>
                      </div>
                    );
                  })}
                  <p className="quiet-note">Forecasts use actual sowing as their anchor when available. Unsupported stage durations remain unavailable rather than guessed.</p>
                </>
              )}
            </section>
          )}
        </aside>
      </div>
      <footer className="page-footer">Grid cells are relative and do not represent a fixed distance.</footer>
      {leavePrompt && (
        <div className="leave-prompt-backdrop">
          <section className="leave-prompt" role="alertdialog" aria-modal="true" aria-labelledby="leave-prompt-title">
            <h2 id="leave-prompt-title">Save changes before leaving?</h2>
            <p>Your garden has unsaved edits.</p>
            <div>
              <button type="button" className="primary-button" disabled={saving} onClick={leaveAfterSave}>Save and leave</button>
              <button type="button" className="remove-plant-button" disabled={saving} onClick={() => { setLeavePrompt(false); onBack(); }}>Discard edits</button>
              <button type="button" className="text-button" disabled={saving} onClick={() => setLeavePrompt(false)}>Stay here</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
