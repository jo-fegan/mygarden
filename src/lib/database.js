import { supabase } from "./supabase.js";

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

export async function loadYard(yardId) {
  const [yardResult, cellsResult, bedsResult, bedCellsResult, plantingsResult] = await Promise.all([
    supabase.from("yards").select("*").eq("id", yardId).single(),
    supabase.from("garden_cells").select("row_index, column_index, zone_type, sun_level").eq("yard_id", yardId),
    supabase.from("garden_beds").select("id, name").eq("yard_id", yardId),
    supabase.from("garden_bed_cells").select("bed_id, row_index, column_index").eq("yard_id", yardId),
    supabase.from("plantings").select("id, row_index, column_index, vegetable_id, stage").eq("yard_id", yardId),
  ]);

  for (const result of [yardResult, cellsResult, bedsResult, bedCellsResult, plantingsResult]) {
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
