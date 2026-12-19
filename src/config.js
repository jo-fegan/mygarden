export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL?.trim(),
  publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim(),
};

export const missingSupabaseVariables = [
  !supabaseConfig.url && "VITE_SUPABASE_URL",
  !supabaseConfig.publishableKey && "VITE_SUPABASE_PUBLISHABLE_KEY",
].filter(Boolean);
