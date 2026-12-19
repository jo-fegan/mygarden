import { createClient } from "@supabase/supabase-js";
import { supabaseConfig, missingSupabaseVariables } from "../config.js";

export const supabase = missingSupabaseVariables.length
  ? null
  : createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
