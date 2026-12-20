export const GARDENATE_URL = "https://gardenate.com/";
export const TROPICAL_GARDENING_URL = "https://robpyne.com.au/tropical-gardening/";

export const PLANT_STAGES = [
  { value: "seed", label: "Sown" },
  { value: "seedling", label: "Seedling" },
  { value: "flowering", label: "Flowering" },
  { value: "fruiting", label: "Fruiting" },
  { value: "harvest", label: "Harvest" },
  { value: "dying", label: "Dying" },
];

export const STAGE_TRANSITIONS = [
  { from: "seed", to: "seedling" },
  { from: "seedling", to: "flowering" },
  { from: "flowering", to: "fruiting" },
  { from: "fruiting", to: "harvest" },
  { from: "harvest", to: "dying" },
];

const SOURCES = [
  { label: "Gardenate tropical calendar", url: GARDENATE_URL },
  { label: "Rob Pyne's Tropical Gardening", url: TROPICAL_GARDENING_URL },
];
const GARDENATE_PUMPKIN_SOURCE = {
  label: "Gardenate tropical calendar (pumpkin harvest window)",
  url: GARDENATE_URL,
};
const noSourceFact = { value: null, source: null, confidence: "Unavailable" };

function crop(id, name, icon, family, sowingToHarvest = noSourceFact) {
  return {
    id,
    name,
    icon,
    family,
    description: noSourceFact,
    climate: noSourceFact,
    season: noSourceFact,
    sun: noSourceFact,
    companions: noSourceFact,
    sowingToHarvest,
    stageDurationsWeeks: Object.fromEntries(
      STAGE_TRANSITIONS.map(({ from, to }) => [`${from}:${to}`, noSourceFact]),
    ),
    sources: SOURCES,
  };
}

export const VEGETABLES = [
  crop("tomato", "Big tomato (not cherry)", "🍅", "solanaceae"),
  crop("cherry_tomato", "Cherry tomato", "🍅", "solanaceae"),
  crop("capsicum", "Capsicum", "🫑", "solanaceae"),
  crop("chilli", "Chilli", "🌶️", "solanaceae"),
  crop("eggplant", "Eggplant", "🍆", "solanaceae"),
  crop("okra", "Okra", "🌿", "malvaceae"),
  crop("cucumber", "Cucumber", "🥒", "cucurbitaceae"),
  crop("cucamelon", "Cucamelon", "🍈", "cucurbitaceae"),
  crop("snake_bean", "Snake bean", "🫘", "fabaceae"),
  crop("pumpkin", "Pumpkin", "🎃", "cucurbitaceae", {
    value: { min: 4, max: 5, unit: "months" },
    source: GARDENATE_PUMPKIN_SOURCE,
    confidence: "User-referenced tropical source; not independently verified",
  }),
  crop("watermelon", "Watermelon", "🍉", "cucurbitaceae"),
  crop("sweet_potato", "Sweet potato", "🍠", "convolvulaceae"),
  crop("sweet_corn", "Sweet corn", "🌽", "poaceae"),
  crop("kangkong", "Kangkong", "🥬", "convolvulaceae"),
  crop("amaranth", "Amaranth", "🥬", "amaranthaceae"),
  crop("onion", "Onion", "🧅", "amaryllidaceae"),
  crop("lime", "Lime", "🍋", "rutaceae"),
  crop("pawpaw", "Pawpaw", "🍈", "caricaceae"),
  crop("passionfruit", "Passionfruit", "🟣", "passifloraceae"),
  crop("dragonfruit", "Dragonfruit", "🐉", "cactaceae"),
];

export const NOT_AVAILABLE = "Not yet verified against referenced sources";
export const TROPICAL_AUSTRALIA_CLIMATE = "Tropical Australia";

export function searchVegetables(query) {
  const search = query.trim().toLocaleLowerCase();
  return VEGETABLES.filter((plant) => plant.name.toLocaleLowerCase().includes(search));
}

export function recommendVegetables(
  previousPlantings = [],
  { sunLevel = null, climate = TROPICAL_AUSTRALIA_CLIMATE, season = null, catalogue = VEGETABLES } = {},
) {
  const plantedFamilies = new Set(previousPlantings.map((plant) =>
    catalogue.find((cropItem) => cropItem.id === plant.vegetable_id)?.family,
  ).filter(Boolean));
  return [...catalogue]
    .map((plant) => ({
      plant,
      reasons: [],
      score: 0,
    }))
    .map(({ plant, reasons, score }) => {
      const climateValue = plant.climate.value;
      if (Array.isArray(climateValue)) {
        const suitable = climateValue.includes(climate);
        reasons.push(suitable ? `Climate: suitable for ${climate}.` : `Climate: not listed as suitable for ${climate}.`);
        score += suitable ? 2 : -2;
      } else {
        reasons.push("Climate: not available from verified source data.");
      }

      const seasonValue = plant.season.value;
      if (Array.isArray(seasonValue) && season) {
        const suitable = seasonValue.includes(season);
        reasons.push(suitable ? `Season: suitable for ${season}.` : `Season: not listed for ${season}.`);
        score += suitable ? 1 : -1;
      } else {
        reasons.push("Current-season guidance: not available from verified source data.");
      }

      const sunValue = plant.sun.value;
      if (Array.isArray(sunValue) && sunLevel) {
        const suitable = sunValue.includes(sunLevel);
        reasons.push(suitable ? `Sun: matches this bed (${sunLevel.replace("_", " ")}).` : `Sun: not listed for ${sunLevel.replace("_", " ")}.`);
        score += suitable ? 2 : -2;
      } else {
        reasons.push("Sun requirement: not available from verified source data.");
      }

      if (plantedFamilies.has(plant.family)) {
        reasons.push("Rotation: same plant family as a previous planting in this bed.");
        score -= 1;
      } else {
        reasons.push("Rotation: different family from recorded bed history.");
        score += 1;
      }

      const companionIds = plant.companions.value;
      if (Array.isArray(companionIds) && previousPlantings.length) {
        const companionMatch = previousPlantings.some((previous) => companionIds.includes(previous.vegetable_id));
        reasons.push(companionMatch ? "Companion: matches a recorded bed planting." : "Companion: no match in recorded bed plantings.");
        score += companionMatch ? 1 : 0;
      } else {
        reasons.push("Companion planting: not available from verified source data.");
      }
      return { plant, reasons, score };
    })
    .sort((left, right) => right.score - left.score || left.plant.name.localeCompare(right.plant.name));
}

export function getSunSuitability(plant, sunLevel) {
  if (!sunLevel || sunLevel === "not_set") return "Sun exposure has not been set for this bed square.";
  if (!plant?.sun?.value) return `Sun suitability: ${NOT_AVAILABLE.toLowerCase()}.`;
  if (plant.sun.value.includes(sunLevel)) return "Sun exposure matches the available crop guidance.";
  return "Sun exposure may not suit this plant; compare with the linked source.";
}

function isoAddDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function calculateForecastDates(plant, forecastSownDate, actualDates = {}) {
  const anchor = actualDates.seed || forecastSownDate;
  const dates = { seed: forecastSownDate || null };
  let elapsedDays = 0;
  let forecastAvailable = Boolean(anchor);
  for (const { from, to } of STAGE_TRANSITIONS) {
    const duration = plant.stageDurationsWeeks[`${from}:${to}`].value;
    if (!Number.isFinite(duration) || !forecastAvailable) {
      dates[to] = null;
      forecastAvailable = false;
      continue;
    }
    elapsedDays += duration * 7;
    dates[to] = isoAddDays(anchor, elapsedDays);
  }
  return dates;
}

function addCalendarMonths(isoDate, months) {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf())) return null;
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export function calculateHarvestWindow(plant, forecastSownDate, actualDates = {}) {
  const duration = plant?.sowingToHarvest?.value;
  const anchor = actualDates.seed || forecastSownDate;
  if (!anchor || !Number.isInteger(duration?.min) || !Number.isInteger(duration?.max)) return null;
  const start = addCalendarMonths(anchor, duration.min);
  const end = addCalendarMonths(anchor, duration.max);
  return start && end ? { start, end } : null;
}

export function daysDeltaFromWindow(start, end, actual) {
  if (!start || !end || !actual) return null;
  const before = daysDelta(start, actual);
  if (before === null) return null;
  if (before < 0) return before;
  const after = daysDelta(end, actual);
  return after > 0 ? after : 0;
}

export function formatGardenDate(value) {
  if (!value) return NOT_AVAILABLE;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf())) return NOT_AVAILABLE;
  return new Intl.DateTimeFormat("en-AU", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function daysDelta(forecast, actual) {
  if (!forecast || !actual) return null;
  const forecastTime = new Date(`${forecast}T00:00:00.000Z`).valueOf();
  const actualTime = new Date(`${actual}T00:00:00.000Z`).valueOf();
  if (Number.isNaN(forecastTime) || Number.isNaN(actualTime)) return null;
  return Math.round((actualTime - forecastTime) / 86400000);
}

export function getStageDuration(plant, from, to) {
  return plant.stageDurationsWeeks[`${from}:${to}`];
}

export function buildPlantStageEvents(plantings, history, yard, today = new Date().toISOString().slice(0, 10)) {
  const events = new Map();
  for (const plant of [...plantings, ...history]) {
    const cropItem = VEGETABLES.find((item) => item.id === plant.vegetable_id);
    if (!cropItem) continue;
    const forecasts = calculateForecastDates(cropItem, plant.forecast_sown_date, plant.actual_dates);
    for (const stage of PLANT_STAGES) {
      const actual = plant.actual_dates?.[stage.value];
      const forecast = forecasts[stage.value];
      const candidate = actual || forecast;
      if (!candidate) continue;
      const date = candidate < today ? (actual || forecast) : (forecast || actual);
      const plantingId = plant.planting_id || plant.id;
      const key = `${plantingId}:${stage.value}`;
      if (events.has(key)) continue;
      events.set(key, {
        key,
        date,
        plant: cropItem.name,
        yard,
        stage: stage.label,
      });
    }
  }
  return [...events.values()].sort((left, right) => left.date.localeCompare(right.date));
}

