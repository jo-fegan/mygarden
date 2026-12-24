export const GARDENATE_URL = "https://gardenate.com/"; export const TROPICAL_GARDENING_URL = "https://robpyne.com.au/tropical-gardening/"; export const BOM_YIRRGANYDJI_URL = "https://www.bom.gov.au/resources/indigenous-weather-knowledge/indigenous-seasonal-calendars/yirrganydji-calendar";

export const YIRRGANYDJI_SEASONS = [ { id: "jawarranyji", label: "Storm time-Jawarranyji[Nov-Jan]", months: [11, 12, 1] }, { id: "jimburralji", label: "Cyclone time-Jimburralji[Jan-May]", months: [1, 2, 3, 4, 5] }, { id: "jinjim", label: "Cool time-Jinjim[May-Jul]", months: [5, 6, 7] }, { id: "yiwanyji", label: "Windy time-Yiwanyji[Jul-Sep]", months: [7, 8, 9] }, { id: "wumbulji", label: "Hot/humid time-Wumbulji[Sep-Nov]", months: [9, 10, 11] }, ];

export const PLANT_STAGES = [ { value: "seed", label: "Sown" }, { value: "seedling", label: "Seedling" }, { value: "flowering", label: "Flowering" }, { value: "fruiting", label: "Fruiting" }, { value: "harvest", label: "Harvest" }, { value: "dying", label: "Dying" }, ];

export const STAGE_TRANSITIONS = [ { from: "seed", to: "seedling" }, { from: "seedling", to: "flowering" }, { from: "flowering", to: "fruiting" }, { from: "fruiting", to: "harvest" }, { from: "harvest", to: "dying" }, ];

const SOURCES = [ { label: "Gardenate tropical calendar", url: GARDENATE_URL }, { label: "Rob Pyne's Tropical Gardening", url: TROPICAL_GARDENING_URL }, { label: "BOM Yirrganydji Seasonal Calendar", url: BOM_YIRRGANYDJI_URL }, ]; const GARDENATE_PUMPKIN_SOURCE = { label: "Gardenate tropical calendar (pumpkin harvest window)", url: GARDENATE_URL, }; const YIRRGANYDJI_SOURCE = { label: "Yirrganydji Seasonal Calendar (BOM)", url: BOM_YIRRGANYDJI_URL, }; const COMPANION_SOURCE = { label: "Tropical Companion & Guild Principles", url: TROPICAL_GARDENING_URL, }; const noSourceFact = { value: null, source: null, confidence: "Unavailable" };

function crop(id, name, icon, family, sowingToHarvest = noSourceFact, seasonalSchedule = noSourceFact, companions = noSourceFact) { return { id, name, icon, family, description: noSourceFact, climate: noSourceFact, sun: noSourceFact, season: noSourceFact, companions, sowingToHarvest, seasonalSchedule, stageDurationsWeeks: Object.fromEntries( STAGE_TRANSITIONS.map(({ from, to }) => [`${from}:${to}`, noSourceFact]), ), sources: SOURCES, }; }

export const VEGETABLES = [ crop("tomato", "Big tomato (not cherry)", "🍅", "solanaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Prime sowing window. Lower humidity prevents seedling damping off." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Brisk dry winds aid pollination; fruit sets cleanly." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Final harvest window before build-up heat causes fruit rot." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "Avoid planting; early monsoon heat and storms trigger heavy fungal disease." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Avoid planting; monsoonal downpours rot root systems." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["onion", "chilli", "amaranth"], source: COMPANION_SOURCE, confidence: "High" }), crop("cherry_tomato", "Cherry tomato", "🍒", "solanaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Prime dry season sowing window." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Ideal fruiting conditions; highly prolific in dry breeze." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Harvest remaining cherry tomatoes before peak humidity." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "Fungal rot risk under heavy storm rains." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Monsoon soil saturation rots roots." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["onion", "chilli", "amaranth"], source: COMPANION_SOURCE, confidence: "High" }), crop("capsicum", "Capsicum", "🫑", "solanaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Sow seeds or plant out seedlings during cool dry spell." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Plants flower and fruit well in moderate temperatures." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Pick mature capsicums before sun-scald and build-up humidity." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "High rain causes fruit rot and bacterial spot." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Waterlogged roots cause plant loss." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["onion", "chilli", "amaranth"], source: COMPANION_SOURCE, confidence: "High" }), crop("chilli", "Chilli", "🌶️", "solanaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Sow for dry season production." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Abundant flowering and fruit setting." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "grow_and_harvest", stage: "harvest", description: "Heat increases capsaicin; continuous harvest." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "harvest_only", stage: "harvest", description: "Established bushes tolerate storms if drainage is good." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Prune back or avoid new plantings during cyclone rains." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["tomato", "capsicum", "onion"], source: COMPANION_SOURCE, confidence: "High" }), crop("eggplant", "Eggplant", "🍆", "solanaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Best sowing window for dry season development." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Strong growth and steady flowering." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "grow_and_harvest", stage: "harvest", description: "Loves heat; heavy harvesting period." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "harvest_only", stage: "harvest", description: "Harvest before heavy rain damages glossy skin." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Excessive moisture causes root rot." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["onion", "chilli", "amaranth"], source: COMPANION_SOURCE, confidence: "High" }), crop("okra", "Okra", "🌿", "malvaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow in build-up heat; seeds germinate rapidly." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Thrives in tropical heat and early storm rain." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Extremely tough wet season producer; pick pods young." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "dying", description: "Growth slows down in cooler nights." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Dormant/inactive period." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_potato", "kangkong", "chilli"], source: COMPANION_SOURCE, confidence: "High" }), crop("cucumber", "Cucumber", "🥒", "cucurbitaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Sow in dry season to avoid mildew." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Rapid growth and crisp fruit production." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Wrap up harvest before severe humidity." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "Downy mildew develops quickly in rain." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Vines rot in monsoon moisture." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_corn", "amaranth", "snake_bean"], source: COMPANION_SOURCE, confidence: "High" }), crop("cucamelon", "Cucamelon", "🍈", "cucurbitaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow as heat builds up; drought and heat tolerant." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Vigorous vine expansion in storm season." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Tolerates wet weather better than standard cucumbers." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "dying", description: "Harvest remaining tiny fruits as vine dies back." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Inactive dry spell." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_corn", "amaranth", "snake_bean"], source: COMPANION_SOURCE, confidence: "High" }), crop("snake_bean", "Snake bean", "🫘", "fabaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow seeds as soil warms during build-up heat." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Vigorous vine growth triggered by early storms." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Continuous heavy cropping throughout peak monsoon." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "dying", description: "Vines slow down as night temperatures drop." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Stalls during dry season wind and cool nights." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_corn", "pumpkin", "sweet_potato", "cucumber"], source: COMPANION_SOURCE, confidence: "High" }), crop("pumpkin", "Pumpkin", "🎃", "cucurbitaceae", { value: { min: 4, max: 5, unit: "months" }, source: GARDENATE_PUMPKIN_SOURCE, confidence: "User-referenced tropical source; not independently verified", }, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow early dry season so vines establish before peak heat." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Vines expand rapidly; pollinators active." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Harvest pumpkins before monsoonal rains cause rot." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "Excess moisture causes fungal mildew." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Waterlogged soils rot developing pumpkins." } }, source: GARDENATE_PUMPKIN_SOURCE, confidence: "User-referenced tropical source" }, { value: ["sweet_corn", "snake_bean", "sweet_potato"], source: COMPANION_SOURCE, confidence: "High" }), crop("watermelon", "Watermelon", "🍉", "cucurbitaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow in dry season for sweet fruit development." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Sunny days promote sugar accumulation in melons." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Harvest ripe melons before storm rains split them." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "Rain causes fruit splitting and stem rot." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Monsoon rain ruins melon crop." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_corn", "snake_bean", "sweet_potato"], source: COMPANION_SOURCE, confidence: "High" }), crop("sweet_potato", "Sweet potato", "🍠", "convolvulaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Plant slips in warm moist soil." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Vines spread rapidly with initial rains." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Tuber formation in warm moist soils; harvest leaves and tubers." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "harvest", description: "Main tuber harvest season as soil dries." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Dormant vine phase." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["okra", "kangkong", "snake_bean", "pumpkin", "pawpaw", "lime"], source: COMPANION_SOURCE, confidence: "High" }), crop("sweet_corn", "Sweet corn", "🌽", "poaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow in blocks during dry season." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Pollination aided by dry winds; cob formation." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Harvest cobs before corn earworm build-up." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "High winds break stalks." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "Monsoon storms flatten corn crops." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["snake_bean", "pumpkin", "cucumber", "cucamelon", "watermelon", "amaranth"], source: COMPANION_SOURCE, confidence: "High" }), crop("kangkong", "Kangkong", "🥬", "convolvulaceae", noSourceFact, { value: { "Storm time-Jawarranyji[Nov-Jan]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Sow in damp soil or wetland beds as storms start." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Cut-and-come-again harvest thrives under peak monsoon." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_and_plant", stage: "seedling", description: "Plant out cuttings as humidity climbs." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "harvest", description: "Growth slows with dry winds; keep well watered." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Prone to bolting if soil dries out." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["okra", "sweet_potato", "snake_bean"], source: COMPANION_SOURCE, confidence: "High" }), crop("amaranth", "Amaranth", "🥬", "amaranthaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow seeds in build-up heat." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Lush leafy growth under tropical summer heat." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Excellent tropical spinach substitute during wet season." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "dying", description: "Seed heads form; harvest remaining greens." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Cool winds reduce growth rate." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_corn", "tomato", "cucumber"], source: COMPANION_SOURCE, confidence: "High" }), crop("onion", "Onion", "🧅", "amaryllidaceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_direct", stage: "seed_to_seedling", description: "Sow short-day onion varieties in cool dry season." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Bulbing occurs under increasing day length and dry breeze." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "harvest_only", stage: "harvest", description: "Pull and dry bulbs before rains start." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "avoid", stage: "inactive", description: "Bulbs rot instantly in wet ground." }, "Cyclone time-Jimburralji[Jan-May]": { action: "avoid", stage: "inactive", description: "High rainfall causes total bulb decay." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["tomato", "cherry_tomato", "capsicum", "chilli", "eggplant"], source: COMPANION_SOURCE, confidence: "High" }), crop("lime", "Lime", "🍋‍🟩", "rutaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_and_plant", stage: "seedling", description: "Plant out grafted trees during build-up heat." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Heavy summer flowering triggered by rain spikes." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Peak fruit ripening and juice content." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "harvest", description: "Ongoing light harvest; steady tree growth." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Spring blossom flush." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_potato", "chilli"], source: COMPANION_SOURCE, confidence: "High" }), crop("pawpaw", "Pawpaw", "🐾", "caricaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_and_plant", stage: "seed_to_seedling", description: "Plant out trees in well-drained mounded beds." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Rapid growth and continuous flowering." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Ensure good slope drainage to prevent root rot in cyclones." }, "Cool time-Jinjim[May-Jul]": { action: "harvest_only", stage: "harvest", description: "Fruit ripens more slowly in cool dry weather." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "harvest_only", stage: "harvest", description: "Steady dry season picking." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_potato", "chilli"], source: COMPANION_SOURCE, confidence: "High" }), crop("passionfruit", "Passionfruit", "🟣", "passifloraceae", noSourceFact, { value: { "Cool time-Jinjim[May-Jul]": { action: "sow_and_plant", stage: "seedling", description: "Plant vines on sturdy trellis during dry season." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Heavy spring flowering and bee activity." }, "Hot/humid time-Wumbulji[Sep-Nov]": { action: "grow_and_harvest", stage: "harvest", description: "First fruit drop and ripening." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "harvest", description: "Second summer crop harvest." }, "Cyclone time-Jimburralji[Jan-May]": { action: "harvest_only", stage: "harvest", description: "Prune back damaged vine tendrils after heavy winds." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_potato"], source: COMPANION_SOURCE, confidence: "High" }), crop("dragonfruit", "Dragonfruit", "🐉", "cactaceae", noSourceFact, { value: { "Hot/humid time-Wumbulji[Sep-Nov]": { action: "sow_and_plant", stage: "seedling", description: "Plant cuttings as nights warm up." }, "Storm time-Jawarranyji[Nov-Jan]": { action: "grow_and_harvest", stage: "flowering_to_fruiting", description: "Night-blooming flowers triggered by humid warm nights." }, "Cyclone time-Jimburralji[Jan-May]": { action: "grow_and_harvest", stage: "harvest", description: "Multiple fruiting flushes throughout wet season." }, "Cool time-Jinjim[May-Jul]": { action: "avoid", stage: "inactive", description: "Dormant period; keep soil relatively dry." }, "Windy time-Yiwanyji[Jul-Sep]": { action: "avoid", stage: "inactive", description: "Dormant growth phase." } }, source: YIRRGANYDJI_SOURCE, confidence: "High" }, { value: ["sweet_potato"], source: COMPANION_SOURCE, confidence: "High" }), ];

export const NOT_AVAILABLE = "Not yet verified against referenced sources"; export const TROPICAL_AUSTRALIA_CLIMATE = "Tropical Australia";

export function getActiveYirrganydjiSeasons(date = new Date()) { const currentMonth = date.getUTCMonth() + 1; return YIRRGANYDJI_SEASONS.filter((season) => season.months.includes(currentMonth)); }

export function getSeasonCropAction(plant, seasonLabelOrId) { if (!plant?.seasonalSchedule?.value) { return { action: "unknown", stage: "unknown", description: "No seasonal schedule available for this crop." }; } const scheduleMap = plant.seasonalSchedule.value; if (scheduleMap[seasonLabelOrId]) return scheduleMap[seasonLabelOrId];

const seasonObj = YIRRGANYDJI_SEASONS.find(s => s.id === seasonLabelOrId || s.label === seasonLabelOrId); if (seasonObj && scheduleMap[seasonObj.label]) { return scheduleMap[seasonObj.label]; } return { action: "unknown", stage: "unknown", description: `No data for season ${seasonLabelOrId}` }; }

export function searchVegetables(query) { const search = query.trim().toLocaleLowerCase(); return VEGETABLES.filter((plant) => plant.name.toLocaleLowerCase().includes(search)); }

/**

Rebalanced Recommendation Engine:

CROP ROTATION (Highest Priority): Heavy penalty (-6) if planting same family in same bed; high reward (+4) for different family.

SEASON SUITABILITY (Medium Priority): Sowing window (+3), Seedling (+2), Grow/Harvest (+1), Avoid (-3).

SUN EXPOSURE (Medium Priority): Match (+2), Mismatch (-2).

COMPANION PLANTING (Supporting Priority): Companion match (+1). */ export function recommendVegetables( previousPlantings = [], { sunLevel = null, climate = TROPICAL_AUSTRALIA_CLIMATE, season = null, catalogue = VEGETABLES } = {}, ) { const plantedFamilies = new Set(previousPlantings.map((plant) => catalogue.find((cropItem) => cropItem.id === plant.vegetable_id)?.family, ).filter(Boolean));

const activeSeasonLabels = Array.isArray(season) ? season : typeof season === "string" ? [season] : getActiveYirrganydjiSeasons().map((s) => s.label);

return [...catalogue] .map((plant) => ({ plant, reasons: [], score: 0, })) .map(({ plant, reasons, score }) => { // --- 1. CROP ROTATION (HIGHEST PRIORITY) --- const sameFamilyRecorded = previousPlantings.some((previous) => catalogue.find((cropItem) => cropItem.id === previous.vegetable_id)?.family === plant.family); if (sameFamilyRecorded) { reasons.push(`Rotation: same plant family (${plant.family.toUpperCase()}) recorded in bed history. High pest/disease risk!`); score -= 6; // Heavy penalty overrides positive season score (+3) } else if (previousPlantings.length > 0) { reasons.push(`Rotation (PREFERRED): Different plant family (${plant.family.toUpperCase()}) from previous bed history. Excellent soil health choice.`); score += 4; // High reward for proper crop rotation } else { reasons.push("Rotation: Fresh bed history; no family conflicts."); score += 1; }

  // --- 2. SEASONAL SCHEDULE (MEDIUM PRIORITY) ---
  const scheduleMap = plant.seasonalSchedule?.value;
  if (scheduleMap) {
    let bestActionScore = -1;
    let matchedReason = "";

    for (const seasonLabel of activeSeasonLabels) {
      const schedule = scheduleMap[seasonLabel];
      if (schedule) {
        switch (schedule.action) {
          case "sow_and_plant":
          case "sow_direct":
            if (bestActionScore < 3) {
              bestActionScore = 3;
              matchedReason = `Season (${seasonLabel}): Prime sowing window right now. ${schedule.description}`;
            }
            break;
          case "plant_seedling":
            if (bestActionScore < 2) {
              bestActionScore = 2;
              matchedReason = `Season (${seasonLabel}): Ideal time to plant out seedlings. ${schedule.description}`;
            }
            break;
          case "grow_and_harvest":
            if (bestActionScore < 1) {
              bestActionScore = 1;
              matchedReason = `Season (${seasonLabel}): Active growth and fruiting period. ${schedule.description}`;
            }
            break;
          case "harvest_only":
            if (bestActionScore < 0) {
              bestActionScore = 0;
              matchedReason = `Season (${seasonLabel}): Harvest window only; do not sow new crops. ${schedule.description}`;
            }
            break;
          case "avoid":
            if (bestActionScore < -3) {
              bestActionScore = -3;
              matchedReason = `Season (${seasonLabel}): Avoid planting. ${schedule.description}`;
            } else if (matchedReason === "") {
              bestActionScore = -3;
              matchedReason = `Season (${seasonLabel}): Avoid planting. ${schedule.description}`;
            }
            break;
        }
      }
    }
    if (matchedReason) {
      reasons.push(matchedReason);
      score += bestActionScore;
    } else {
      reasons.push("Current-season guidance: no schedule match for active season.");
    }
  } else {
    reasons.push("Current-season guidance: not available from verified source data.");
  }

  // --- 3. SUN SUITABILITY (MEDIUM PRIORITY) ---
  const sunValue = plant.sun.value;
  if (Array.isArray(sunValue) && sunLevel) {
    const suitable = sunValue.includes(sunLevel);
    reasons.push(suitable ? `Sun: matches this bed square (${sunLevel.replace("_", " ")}).` : `Sun: not listed for ${sunLevel.replace("_", " ")}.`);
    score += suitable ? 2 : -2;
  } else {
    reasons.push("Sun requirement: not available from verified source data.");
  }

  // --- 4. COMPANION PLANTING (SUPPORTING PRIORITY) ---
  const companionIds = plant.companions?.value;
  if (Array.isArray(companionIds) && previousPlantings.length) {
    const companionMatch = previousPlantings.some((previous) => companionIds.includes(previous.vegetable_id));
    reasons.push(companionMatch ? "Companion: matches a recorded bed planting." : "Companion: no active companion pairing in bed history.");
    score += companionMatch ? 1 : 0;
  } else {
    reasons.push("Companion planting: no previous bed history to match against.");
  }

  // --- 5. CLIMATE SUITABILITY ---
  const climateValue = plant.climate.value;
  if (Array.isArray(climateValue)) {
    const suitable = climateValue.includes(climate);
    reasons.push(suitable ? `Climate: suitable for ${climate}.` : `Climate: not listed as suitable for ${climate}.`);
    score += suitable ? 2 : -2;
  } else {
    reasons.push("Climate: not available from verified source data.");
  }

  if (!reasons.some((reason) => reason.startsWith("Rotation:"))) {
    const sameFamilyRecorded = previousPlantings.some((previous) =>
      catalogue.find((cropItem) => cropItem.id === previous.vegetable_id)?.family === plant.family
    );
    if (sameFamilyRecorded) {
      reasons.push(`Rotation: same plant family (${plant.family.toUpperCase()}) recorded in bed history. High pest/disease risk!`);
      score -= 6;
    } else if (previousPlantings.length > 0) {
      reasons.push(`Rotation (PREFERRED): Different plant family (${plant.family.toUpperCase()}) from previous bed history. Excellent soil health choice.`);
      score += 4;
    } else {
      reasons.push("Rotation: Fresh bed history; no family conflicts.");
      score += 1;
    }
  }

  return { plant, reasons, score };
})
.sort((left, right) => right.score - left.score || left.plant.name.localeCompare(right.plant.name));

}

export function getSunSuitability(plant, sunLevel) { if (!sunLevel || sunLevel === "not_set") return "Sun exposure has not been set for this bed square."; if (!plant?.sun?.value) return `Sun suitability: ${NOT_AVAILABLE.toLowerCase()}.`; if (plant.sun.value.includes(sunLevel)) return "Sun exposure matches the available crop guidance."; return "Sun exposure may not suit this plant; compare with the linked source."; }

function isoAddDays(isoDate, days) { const date = new Date(`${isoDate}T00:00:00.000Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }

export function calculateForecastDates(plant, forecastSownDate, actualDates = {}) { const anchor = actualDates.seed || forecastSownDate; const dates = { seed: forecastSownDate || null }; let elapsedDays = 0; let forecastAvailable = Boolean(anchor); for (const { from, to } of STAGE_TRANSITIONS) { const duration = plant.stageDurationsWeeks[`${from}:${to}`]?.value; if (!Number.isFinite(duration) || !forecastAvailable) { dates[to] = null; forecastAvailable = false; continue; } elapsedDays += duration * 7; dates[to] = isoAddDays(anchor, elapsedDays); } return dates; }

function addCalendarMonths(isoDate, months) { const date = new Date(`${isoDate}T00:00:00.000Z`); if (Number.isNaN(date.valueOf())) return null; const day = date.getUTCDate(); date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() + months); const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate(); date.setUTCDate(Math.min(day, lastDay)); return date.toISOString().slice(0, 10); }

export function calculateHarvestWindow(plant, forecastSownDate, actualDates = {}) { const duration = plant?.sowingToHarvest?.value; const anchor = actualDates.seed || forecastSownDate; if (!anchor || !Number.isInteger(duration?.min) || !Number.isInteger(duration?.max)) return null; const start = addCalendarMonths(anchor, duration.min); const end = addCalendarMonths(anchor, duration.max); return start && end ? { start, end } : null; }

export function daysDeltaFromWindow(start, end, actual) { if (!start || !end || !actual) return null; const before = daysDelta(start, actual); if (before === null) return null; if (before < 0) return before; const after = daysDelta(end, actual); return after > 0 ? after : 0; }

export function formatGardenDate(value) { if (!value) return NOT_AVAILABLE; const date = new Date(`${value}T00:00:00.000Z`); if (Number.isNaN(date.valueOf())) return NOT_AVAILABLE; return new Intl.DateTimeFormat("en-AU", { day: "2-digit", month: "short", year: "2-digit", timeZone: "UTC", }).format(date); }

export function daysDelta(forecast, actual) { if (!forecast || !actual) return null; const forecastTime = new Date(`${forecast}T00:00:00.000Z`).valueOf(); const actualTime = new Date(`${actual}T00:00:00.000Z`).valueOf(); if (Number.isNaN(forecastTime) || Number.isNaN(actualTime)) return null; return Math.round((actualTime - forecastTime) / 86400000); }

export function getStageDuration(plant, from, to) { return plant.stageDurationsWeeks[`${from}:${to}`]; }

export function buildPlantStageEvents(plantings, history, yard, today = new Date().toISOString().slice(0, 10)) { const events = new Map(); for (const plant of [...plantings, ...history]) { const cropItem = VEGETABLES.find((item) => item.id === plant.vegetable_id); if (!cropItem) continue; const forecasts = calculateForecastDates(cropItem, plant.forecast_sown_date, plant.actual_dates); for (const stage of PLANT_STAGES) { const actual = plant.actual_dates?.[stage.value]; const forecast = forecasts[stage.value]; const candidate = actual || forecast; if (!candidate) continue; const date = candidate < today ? (actual || forecast) : (forecast || actual); const plantingId = plant.planting_id || plant.id; const key = `${plantingId}:${stage.value}`; if (events.has(key)) continue; events.set(key, { key, date, plant: cropItem.name, yard, stage: stage.label, }); } } return [...events.values()].sort((left, right) => left.date.localeCompare(right.date)); }
