import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl) {
  throw new Error("Variabel lingkungan NEXT_PUBLIC_SUPABASE_URL belum diatur.");
}

if (!supabaseSecretKey) {
  throw new Error("Variabel lingkungan SUPABASE_SECRET_KEY belum diatur.");
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
