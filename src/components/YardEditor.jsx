import { useEffect, useMemo, useRef, useState } from "react";
import { rebuildBeds, makeEmptyCells, positionKey, SUN_EXPOSURES, ZONES } from "../lib/garden.js";

const ZONE_LABELS = Object.fromEntries(ZONES.map(({ value, label }) => [value, label]));

export default function YardEditor({ yard, onBack, onLoad, onSave }) {
  const [cells, setCells] = useState([]);
  const [beds, setBeds] = useState([]);
  const [selectedZone, setSelectedZone] = useState("garden_bed");
  const [selectedBedId, setSelectedBedId] = useState("");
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    onLoad(yard.id).then(({ cells: savedCells, beds: savedBeds }) => {
      if (!active) return;
      const positions = new Map(savedCells.map((cell) => [positionKey(cell.row_index, cell.column_index), cell]));
      const completeCells = makeEmptyCells(yard.grid_rows, yard.grid_columns).map((cell) =>
        positions.get(positionKey(cell.row_index, cell.column_index)) || cell,
      );
      const groups = savedBeds.length ? savedBeds : rebuildBeds(completeCells, []);
      setCells(completeCells);
      setBeds(groups);
      setSelectedBedId(groups[0]?.id || "");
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

  function changeBed(field, value) {
    if (!selectedBed) return;
    setBeds((current) => current.map((bed) =>
      bed.id === selectedBed.id ? { ...bed, [field]: value } : bed,
    ));
    setDirty(true);
    setSavedMessage("");
  }

  async function save() {
    setSaving(true);
    setError("");
    setSavedMessage("");
    try {
      await onSave(yard.id, cells, beds);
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
            <p className="grid-help">Select a zone, then tap or drag over the grid to paint.</p>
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
                  paint(Number(cell.dataset.rowIndex), Number(cell.dataset.columnIndex));
                }}
              >
                {cells.map((cell) => {
                  const key = positionKey(cell.row_index, cell.column_index);
                  const bedId = bedByPosition.get(key);
                  const bed = beds.find((item) => item.id === bedId);
                  return (
                    <button
                      type="button"
                      role="gridcell"
                      key={key}
                      className={`garden-cell zone-${cell.zone_type}`}
                      data-row-index={cell.row_index}
                      data-column-index={cell.column_index}
                      aria-label={`Row ${cell.row_index + 1}, column ${cell.column_index + 1}: ${ZONE_LABELS[cell.zone_type]}${bed ? `, ${bed.name}` : ""}`}
                      onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        event.preventDefault();
                        painting.current = true;
                        paint(cell.row_index, cell.column_index);
                      }}
                      onPointerEnter={() => {
                        if (painting.current) paint(cell.row_index, cell.column_index);
                      }}
                      onClick={() => {
                        if (!painting.current && bedId && selectedZone === "garden_bed") setSelectedBedId(bedId);
                      }}
                    />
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
                  <label htmlFor="sun-exposure">Sun exposure</label>
                  <select id="sun-exposure" value={selectedBed.sun_exposure} onChange={(event) => changeBed("sun_exposure", event.target.value)}>
                    {SUN_EXPOSURES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  <p className="quiet-note">Only connected garden-bed cells are grouped into beds. Plants can be added to beds in a future update.</p>
                </div>
              )}
            </>
          ) : (
            <p className="panel-empty">Paint one or more cells as a garden bed to create your first bed.</p>
          )}
        </aside>
      </div>
      <footer className="page-footer">Grid cells are relative and do not represent a fixed distance.</footer>
    </main>
  );
}
