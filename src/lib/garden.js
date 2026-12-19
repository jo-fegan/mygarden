export const ZONES = [
  { value: "unassigned", label: "Unassigned" },
  { value: "garden_bed", label: "Garden bed" },
  { value: "lawn", label: "Lawn" },
  { value: "path", label: "Path" },
  { value: "edging", label: "Edging" },
];

export const SUN_EXPOSURES = [
  { value: "unknown", label: "Unknown" },
  { value: "full_sun", label: "Full sun" },
  { value: "part_sun", label: "Part sun" },
  { value: "shade", label: "Shade" },
];

export function positionKey(row, column) {
  return `${row}:${column}`;
}

export function makeEmptyCells(rows, columns) {
  return Array.from({ length: rows * columns }, (_, index) => ({
    row_index: Math.floor(index / columns),
    column_index: index % columns,
    zone_type: "unassigned",
  }));
}

export function rebuildBeds(cells, existingBeds) {
  const bedCells = new Set(
    cells.filter((cell) => cell.zone_type === "garden_bed")
      .map((cell) => positionKey(cell.row_index, cell.column_index)),
  );
  const existingByPosition = new Map();
  for (const bed of existingBeds) {
    for (const position of bed.cells) {
      existingByPosition.set(positionKey(position.row_index, position.column_index), bed);
    }
  }

  const components = [];
  while (bedCells.size) {
    const first = bedCells.values().next().value;
    const pending = [first];
    const componentKeys = new Set();
    bedCells.delete(first);

    while (pending.length) {
      const current = pending.pop();
      componentKeys.add(current);
      const [row, column] = current.split(":").map(Number);
      for (const neighbor of [
        positionKey(row - 1, column),
        positionKey(row + 1, column),
        positionKey(row, column - 1),
        positionKey(row, column + 1),
      ]) {
        if (bedCells.delete(neighbor)) pending.push(neighbor);
      }
    }

    components.push([...componentKeys]);
  }

  const usedBedIds = new Set();
  return components.map((component, index) => {
    const previous = component
      .map((key) => existingByPosition.get(key))
      .find((bed) => bed && !usedBedIds.has(bed.id));
    const id = previous?.id || crypto.randomUUID();
    usedBedIds.add(id);
    return {
      id,
      name: previous?.name || `Bed ${index + 1}`,
      sun_exposure: previous?.sun_exposure || "unknown",
      cells: component.map((key) => {
        const [row_index, column_index] = key.split(":").map(Number);
        return { row_index, column_index };
      }),
    };
  });
}
