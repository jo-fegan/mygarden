export const ZONES = [
  { value: "unassigned", label: "Unassigned" },
  { value: "garden_bed", label: "Garden bed" },
  { value: "lawn", label: "Lawn" },
  { value: "path", label: "Path" },
  { value: "edging", label: "Edging" },
];

export const SUN_LEVELS = [
  { value: "full_sun", label: "Full sun", icon: "☀" },
  { value: "partial_sun", label: "Partial sun", icon: "◐" },
  { value: "full_shade", label: "Full shade", icon: "○" },
  { value: "not_set", label: "Not set", icon: "?" },
];

export const PLANT_STAGES = [
  { value: "seed", label: "Sown" },
  { value: "seedling", label: "Seedling" },
  { value: "flowering", label: "Flowering" },
  { value: "fruiting", label: "Fruiting" },
  { value: "harvest", label: "Harvest" },
  { value: "dying", label: "Dying" },
];

export function positionKey(row, column) {
  return `${row}:${column}`;
}

export function makeEmptyCells(rows, columns) {
  return Array.from({ length: rows * columns }, (_, index) => ({
    row_index: Math.floor(index / columns),
    column_index: index % columns,
    zone_type: "unassigned",
    sun_level: "not_set",
  }));
}

export function getVisiblePlantings(plantings, cells) {
  const bedCells = new Set(
    cells.filter((cell) => cell.zone_type === "garden_bed")
      .map((cell) => positionKey(cell.row_index, cell.column_index)),
  );
  return plantings.filter((plant) => bedCells.has(positionKey(plant.row_index, plant.column_index)));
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
      cells: component.map((key) => {
        const [row_index, column_index] = key.split(":").map(Number);
        return { row_index, column_index };
      }),
    };
  });
}
