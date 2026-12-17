// One Supabase client for the whole website (browser side).
// The keys come from .env.local (on your laptop) and Vercel → Settings → Environment Variables (live site).
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
