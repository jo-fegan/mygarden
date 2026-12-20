import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPlantStageEvents,
  calculateHarvestWindow,
  calculateForecastDates,
  daysDelta,
  daysDeltaFromWindow,
  formatGardenDate,
  getStageDuration,
  getSunSuitability,
  NOT_AVAILABLE,
  recommendVegetables,
  searchVegetables,
  STAGE_TRANSITIONS,
  VEGETABLES,
} from "./plants.js";

test("catalogue includes the requested tropical fruits and vegetables", () => {
  const names = new Set(VEGETABLES.map((plant) => plant.name));
  for (const name of [
    "Lime", "Pawpaw", "Passionfruit", "Dragonfruit", "Cherry tomato",
    "Big tomato (not cherry)", "Cucamelon", "Sweet potato", "Watermelon", "Onion",
  ]) assert.ok(names.has(name), `${name} is in the catalogue`);
});

test("catalogue search is case-insensitive and returns matches only", () => {
  assert.deepEqual(searchVegetables("LIME").map((plant) => plant.id), ["lime"]);
  assert.deepEqual(searchVegetables("not-a-crop"), []);
});

test("unsupported profile data stays unavailable and recommendations disclose gaps", () => {
  const pumpkin = VEGETABLES.find((plant) => plant.id === "pumpkin");
  assert.equal(pumpkin.sun.value, null);
  assert.equal(getStageDuration(pumpkin, "flowering", "fruiting").value, null);
  assert.match(getSunSuitability(pumpkin, "full_sun"), /not yet verified/i);
  assert.ok(recommendVegetables().every(({ reasons }) =>
    reasons.some((reason) => reason.includes("not available")),
  ));
});

test("recommendation ranking can combine climate, season, sun, rotation, and companions", () => {
  const profile = (id, name, family, companions) => ({
    id,
    name,
    family,
    climate: { value: ["Tropical Australia"] },
    season: { value: ["Wet"] },
    sun: { value: ["full_sun"] },
    companions: { value: companions },
  });
  const catalogue = [
    profile("pumpkin", "Pumpkin", "cucurbitaceae", ["tomato"]),
    profile("tomato", "Tomato", "solanaceae", []),
  ];
  const ranked = recommendVegetables(
    [{ vegetable_id: "tomato" }],
    { catalogue, climate: "Tropical Australia", season: "Wet", sunLevel: "full_sun" },
  );
  assert.equal(ranked[0].plant.id, "pumpkin");
  assert.ok(ranked[0].reasons.some((reason) => reason.startsWith("Companion: matches")));
  assert.ok(ranked[1].reasons.some((reason) => reason.startsWith("Rotation: same")));
});

test("stage duration review uses the same lifecycle for every crop", () => {
  assert.deepEqual(STAGE_TRANSITIONS, [
    { from: "seed", to: "seedling" },
    { from: "seedling", to: "flowering" },
    { from: "flowering", to: "fruiting" },
    { from: "fruiting", to: "harvest" },
    { from: "harvest", to: "dying" },
  ]);
});

test("pumpkin harvest guidance stays a sourced range instead of invented stage durations", () => {
  const pumpkin = VEGETABLES.find((plant) => plant.id === "pumpkin");
  assert.deepEqual(pumpkin.sowingToHarvest.value, { min: 4, max: 5, unit: "months" });
  assert.match(pumpkin.sowingToHarvest.source.label, /Gardenate tropical/i);
  assert.equal(pumpkin.stageDurationsWeeks["fruiting:harvest"].value, null);
  assert.deepEqual(calculateHarvestWindow(pumpkin, "2026-01-31"), {
    start: "2026-05-31",
    end: "2026-06-30",
  });
  assert.deepEqual(calculateHarvestWindow(pumpkin, "2026-01-01", { seed: "2026-02-01" }), {
    start: "2026-06-01",
    end: "2026-07-01",
  });
  assert.equal(daysDeltaFromWindow("2026-05-31", "2026-06-30", "2026-05-20"), -11);
  assert.equal(daysDeltaFromWindow("2026-05-31", "2026-06-30", "2026-06-15"), 0);
  assert.equal(daysDeltaFromWindow("2026-05-31", "2026-06-30", "2026-07-03"), 3);
});

test("forecast dates use actual sowing as anchor and leave unsupported transitions blank", () => {
  const plant = {
    stageDurationsWeeks: {
      "seed:seedling": { value: 2 },
      "seedling:flowering": { value: null },
      "flowering:fruiting": { value: null },
      "fruiting:harvest": { value: null },
      "harvest:dying": { value: null },
    },
  };
  const forecast = calculateForecastDates(plant, "2026-03-01", { seed: "2026-03-08" });
  assert.equal(forecast.seed, "2026-03-01");
  assert.equal(forecast.seedling, "2026-03-22");
  assert.equal(forecast.flowering, null);
});

test("plant stage summaries prefer actual past dates and deduplicate plant-stage events", () => {
  const planting = {
    id: "p1",
    vegetable_id: "tomato",
    forecast_sown_date: "2026-03-01",
    actual_dates: { seed: "2026-03-03" },
  };
  const events = buildPlantStageEvents(
    [planting],
    [{ ...planting, id: "history-copy", planting_id: "p1", archived_at: "2026-03-04" }],
    "Back yard",
    "2026-04-01",
  );
  assert.equal(events.filter((event) => event.key === "p1:seed").length, 1);
  assert.equal(events.find((event) => event.key === "p1:seed").date, "2026-03-03");
  assert.equal(events.find((event) => event.key === "p1:seed").yard, "Back yard");
});

test("date formatting and deltas use day-level calendar dates", () => {
  assert.equal(formatGardenDate("2026-03-12"), "12 Mar 26");
  assert.equal(formatGardenDate(null), NOT_AVAILABLE);
  assert.equal(daysDelta("2026-03-12", "2026-03-15"), 3);
  assert.equal(daysDelta("2026-03-15", "2026-03-12"), -3);
  assert.equal(daysDelta(null, "2026-03-12"), null);
});
