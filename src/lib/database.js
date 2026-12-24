import { supabase } from "./supabase.js";

export async function loadGardenSettings() {
  const { data, error } = await supabase
    .from("garden_settings")
    .select("weather_place")
    .maybeSingle();

  if (error) throw error;
  return data || { weather_place: "" };
}

export async function saveWeatherPlace(place) {
  const { data, error } = await supabase
    .from("garden_settings")
    .upsert({ weather_place: place.trim() }, { onConflict: "owner_id" })
    .select("weather_place")
    .single();

  if (error) throw error;
  return data.weather_place;
}

export async function loadPlantProfileOverride(vegetableId) {
  const { data, error } = await supabase
    .from("plant_profile_overrides")
    .select("profile")
    .eq("vegetable_id", vegetableId)
    .maybeSingle();

  if (error) throw error;
  return data?.profile || {};
}

export async function savePlantProfileOverride(vegetableId, profile) {
  const { error } = await supabase
    .from("plant_profile_overrides")
    .upsert({ vegetable_id: vegetableId, profile }, { onConflict: "owner_id,vegetable_id" });

  if (error) throw error;
}

export async function listYards() {
  const { data, error } = await supabase
    .from("yards")
    .select("id, name, grid_rows, grid_columns, updated_at")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data;
}

export async function createYard(name) {
  const { data, error } = await supabase
    .from("yards")
    .insert({ name, grid_rows: 12, grid_columns: 12 })
    .select("id, name, grid_rows, grid_columns, updated_at")
    .single();

  if (error) throw error;
  return data;
}

export async function renameYard(yardId, name) {
  const { data, error } = await supabase
    .from("yards")
    .update({ name })
    .eq("id", yardId)
    .select("id, name, grid_rows, grid_columns, updated_at")
    .single();

  if (error) throw error;
  return data;
}

export async function deleteYard(yardId) {
  const { error } = await supabase.from("yards").delete().eq("id", yardId);
  if (error) throw error;
}

export async function loadYard(yardId) {
  const [yardResult, cellsResult, bedsResult, bedCellsResult, plantingsResult, historyResult] = await Promise.all([
    supabase.from("yards").select("*").eq("id", yardId).single(),
    supabase.from("garden_cells").select("row_index, column_index, zone_type, sun_level").eq("yard_id", yardId),
    supabase.from("garden_beds").select("id, name").eq("yard_id", yardId),
    supabase.from("garden_bed_cells").select("bed_id, row_index, column_index").eq("yard_id", yardId),
    supabase.from("plantings").select("id, row_index, column_index, vegetable_id, stage, note, forecast_sown_date, actual_dates, sun_level_at_planting").eq("yard_id", yardId),
    supabase.from("planting_history").select("id, planting_id, row_index, column_index, vegetable_id, stage, note, forecast_sown_date, actual_dates, archived_at").eq("yard_id", yardId).order("archived_at", { ascending: false }),
  ]);

  for (const result of [yardResult, cellsResult, bedsResult, bedCellsResult, plantingsResult, historyResult]) {
    if (result.error) throw result.error;
  }

  return {
    yard: yardResult.data,
    cells: cellsResult.data,
    beds: bedsResult.data.map((bed) => ({
      ...bed,
      cells: bedCellsResult.data
        .filter((cell) => cell.bed_id === bed.id)
        .map(({ row_index, column_index }) => ({ row_index, column_index })),
    })),
    plantings: plantingsResult.data,
    plantingHistory: historyResult.data,
  };
}

export async function saveYardLayout(yardId, cells, beds, plantings) {
  const { error } = await supabase.rpc("save_yard_layout", {
    p_yard_id: yardId,
    p_cells: cells,
    p_beds: beds.map(({ id, name, cells: positions }) => ({
      id,
      name,
      cells: positions,
    })),
    p_plantings: plantings,
  });

  if (error) throw error;
}

export async function loadYardOverview(yardId) {
  const [plants, membership, beds, history] = await Promise.all([
    supabase.from("plantings").select("id, row_index, column_index, vegetable_id, stage, forecast_sown_date, actual_dates").eq("yard_id", yardId),
    supabase.from("garden_bed_cells").select("bed_id, row_index, column_index").eq("yard_id", yardId),
    supabase.from("garden_beds").select("id, name").eq("yard_id", yardId),
    supabase.from("planting_history").select("planting_id, vegetable_id, stage, forecast_sown_date, actual_dates, archived_at").eq("yard_id", yardId),
  ]);
  for (const result of [plants, membership, beds, history]) {
    if (result.error) throw result.error;
  }
  const bedNames = new Map(beds.data.map((bed) => [bed.id, bed.name]));
  const bedByCell = new Map(membership.data.map((cell) => [
    `${cell.row_index}:${cell.column_index}`,
    bedNames.get(cell.bed_id),
  ]));
  return {
    plantings: plants.data.map((plant) => ({
      ...plant,
      yard_id: yardId,
      yard_name: "",
      bed_name: bedByCell.get(`${plant.row_index}:${plant.column_index}`) || "",
    })),
    history: history.data.map((plant) => ({ ...plant, yard_id: yardId, bed_name: "" })),
  };
}
