import { useEffect, useMemo, useRef, useState } from "react";
import { getVisiblePlantings, makeEmptyCells, PLANT_STAGES, positionKey, rebuildBeds, SUN_LEVELS, ZONES } from "../lib/garden.js";
import { GARDENATE_URL, TROPICAL_GARDENING_URL, VEGETABLES } from "../lib/plants.js";

const ZONE_LABELS = Object.fromEntries(ZONES.map(({ value, label }) => [value, label]));
const SUN_LEVEL_BY_VALUE = Object.fromEntries(SUN_LEVELS.map((level) => [level.value, level]));
const VEGETABLE_BY_ID = Object.fromEntries(VEGETABLES.map((vegetable) => [vegetable.id, vegetable]));

export default function YardEditor({ yard, onBack, onLoad, onSave }) {
  const [cells, setCells] = useState([]);
  const [beds, setBeds] = useState([]);
  const [plantings, setPlantings] = useState([]);
  const [selectedZone, setSelectedZone] = useState("garden_bed");
  const [selectedSunLevel, setSelectedSunLevel] = useState("full_sun");
  const [showSunMap, setShowSunMap] = useState(false);
  const [selectedBedId, setSelectedBedId] = useState("");
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [selectedVegetableId, setSelectedVegetableId] = useState(VEGETABLES[0].id);
  const [selectedPlantStage, setSelectedPlantStage] = useState(PLANT_STAGES[0].value);
  const [plantingMode, setPlantingMode] = useState(false);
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
          <h1>{yard.name}</h1>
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
                onClick={() => { setShowSunMap((current) => !current); setPlantingMode(false); }}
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
                ? "Choose a sun level, then tap or drag over the grid to paint the sun map."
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
                      {showSunMap && <span className={`sun-cell-icon sun-${cell.sun_level}`} aria-hidden="true">{sunLevel?.icon || "?"}</span>}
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
              <h3>Plants{selectedBed ? ` in ${selectedBed.name}` : ""}</h3>
              <span className="plant-count">{plantsInSelectedBed.length}</span>
            </div>
            {selectedBed && (
              <>
                <button
                  type="button"
                  className={`plant-mode-button ${plantingMode ? "selected" : ""}`}
                  aria-pressed={plantingMode}
                  onClick={() => { setPlantingMode((current) => !current); setSelectedPlantId(""); }}
                  disabled={showSunMap}
                >
                  {plantingMode ? "Done planting" : "Plant on grid"}
                </button>
                <label htmlFor="vegetable-select">Vegetable</label>
                <select id="vegetable-select" value={selectedVegetableId} onChange={(event) => setSelectedVegetableId(event.target.value)} disabled={showSunMap}>
                  {VEGETABLES.map((vegetable) => (
                    <option value={vegetable.id} key={vegetable.id}>{vegetable.icon} {vegetable.name}</option>
                  ))}
                </select>
                <label htmlFor="plant-stage">Stage when planting</label>
                <select id="plant-stage" value={selectedPlantStage} onChange={(event) => setSelectedPlantStage(event.target.value)} disabled={showSunMap}>
                  {PLANT_STAGES.map((stage) => <option value={stage.value} key={stage.value}>{stage.label}</option>)}
                </select>
                {selectedPlant && (
                  <div className="selected-plant">
                    <p><span aria-hidden="true">{VEGETABLE_BY_ID[selectedPlant.vegetable_id]?.icon}</span> {VEGETABLE_BY_ID[selectedPlant.vegetable_id]?.name}</p>
                    <label htmlFor="existing-plant-stage">Growth stage</label>
                    <select id="existing-plant-stage" value={selectedPlant.stage} onChange={(event) => changePlantStage(event.target.value)}>
                      {PLANT_STAGES.map((stage) => <option value={stage.value} key={stage.value}>{stage.label}</option>)}
                    </select>
                    <button type="button" className="remove-plant-button" onClick={removePlant}>Remove plant</button>
                  </div>
                )}
              </>
            )}
            <p className="quiet-note">One vegetable can be planted per bed square. Plantings outside beds are hidden and reappear if the square becomes a bed again.</p>
            <p className="plant-source-links">
              Growing guidance: <a href={GARDENATE_URL} target="_blank" rel="noreferrer">Gardenate</a> ·{" "}
              <a href={TROPICAL_GARDENING_URL} target="_blank" rel="noreferrer">Tropical Gardening</a>
            </p>
          </section>
        </aside>
      </div>
      <footer className="page-footer">Grid cells are relative and do not represent a fixed distance.</footer>
    </main>
  );
}
