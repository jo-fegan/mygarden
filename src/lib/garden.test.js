import assert from "node:assert/strict";
import test from "node:test";
import { makeEmptyCells, rebuildBeds } from "./garden.js";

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
      sun_exposure: "part_sun",
      cells: [{ row_index: 0, column_index: 0 }],
    },
    {
      id: "bed-2",
      name: "Tomatoes",
      sun_exposure: "full_sun",
      cells: [{ row_index: 0, column_index: 2 }],
    },
  ];

  const beds = rebuildBeds(cells, previous);

  assert.equal(beds.length, 1);
  assert.equal(beds[0].id, "bed-1");
  assert.equal(beds[0].name, "Herb bed");
  assert.equal(beds[0].sun_exposure, "part_sun");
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
    sun_exposure: "full_sun",
    cells: [0, 1, 2].map((column_index) => ({ row_index: 0, column_index })),
  }];

  const beds = rebuildBeds(cells, previous);

  assert.equal(beds.length, 2);
  assert.equal(beds[0].id, "bed-1");
  assert.equal(beds[0].name, "Long bed");
  assert.notEqual(beds[1].id, "bed-1");
  assert.equal(beds[1].cells.length, 1);
});
