import assert from "node:assert/strict";
import test from "node:test";
import { getVisiblePlantings, makeEmptyCells, rebuildBeds } from "./garden.js";

test("new grid cells start with an unset sun level", () => {
  assert.deepEqual(makeEmptyCells(1, 2).map((cell) => cell.sun_level), ["not_set", "not_set"]);
});

test("plantings are visible only while their cells are garden beds", () => {
  const plantings = [{
    id: "plant-1",
    row_index: 0,
    column_index: 0,
    vegetable_id: "tomato",
    stage: "seedling",
  }];
  const bedCells = makeEmptyCells(1, 1).map((cell) => ({ ...cell, zone_type: "garden_bed" }));
  const lawnCells = makeEmptyCells(1, 1).map((cell) => ({ ...cell, zone_type: "lawn" }));

  assert.deepEqual(getVisiblePlantings(plantings, bedCells), plantings);
  assert.deepEqual(getVisiblePlantings(plantings, lawnCells), []);
});

test("groups garden-bed cells by edge adjacency, not diagonal contact", () => {
  const cells = makeEmptyCells(2, 2).map((cell) => ({
    ...cell,
    zone_type: cell.row_index === cell.column_index ? "garden_bed" : "lawn",
  }));

  const beds = rebuildBeds(cells, []);

  assert.equal(beds.length, 2);
  assert.deepEqual(beds.map((bed) => bed.cells.length), [1, 1]);
});

test("merges adjacent beds while retaining one existing bed's identity and details", () => {
  const cells = makeEmptyCells(1, 3).map((cell) => ({
    ...cell,
    zone_type: "garden_bed",
  }));
  const previous = [
    {
      id: "bed-1",
      name: "Herb bed",
      cells: [{ row_index: 0, column_index: 0 }],
    },
    {
      id: "bed-2",
      name: "Tomatoes",
      cells: [{ row_index: 0, column_index: 2 }],
    },
  ];

  const beds = rebuildBeds(cells, previous);

  assert.equal(beds.length, 1);
  assert.equal(beds[0].id, "bed-1");
  assert.equal(beds[0].name, "Herb bed");
  assert.equal(beds[0].cells.length, 3);
});

test("splits disconnected cells into separate beds", () => {
  const cells = makeEmptyCells(1, 3).map((cell) => ({
    ...cell,
    zone_type: cell.column_index === 1 ? "path" : "garden_bed",
  }));
  const previous = [{
    id: "bed-1",
    name: "Long bed",
    cells: [0, 1, 2].map((column_index) => ({ row_index: 0, column_index })),
  }];

  const beds = rebuildBeds(cells, previous);

  assert.equal(beds.length, 2);
  assert.equal(beds[0].id, "bed-1");
  assert.equal(beds[0].name, "Long bed");
  assert.notEqual(beds[1].id, "bed-1");
  assert.equal(beds[1].cells.length, 1);
});
