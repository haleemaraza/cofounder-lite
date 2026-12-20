// One Supabase client for the whole website (browser side).
// The keys come from .env.local (on your laptop) and from
// Vercel -> Settings -> Environment Variables (on the live site).
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Is the project actually connected to a real Supabase account?
// It is NOT connected if a value is missing, or if it is still the example text
// that came with the starter files ("YOUR-PROJECT", "your-anon-key", ...).
export const supabaseReady =
  Boolean(url) &&
  Boolean(key) &&
  !url.includes("YOUR-PROJECT") &&
  !key.toLowerCase().startsWith("your-");

// Warn in the terminal / browser console, so this is never a mystery.
if (!supabaseReady) {
  console.warn(
    "[Supabase] Not connected. NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY " +
      "are missing or still set to the example values. On your laptop fill them in .env.local; " +
      "on the live site add them in Vercel -> Settings -> Environment Variables."
  );
}

// createClient crashes on an empty address, so pass a harmless stand-in when the
// keys are missing. Nothing will work, but the page still loads and can explain why.
export const supabase = createClient(
  supabaseReady ? url : "https://not-configured.supabase.co",
  supabaseReady ? key : "not-configured"
);

// Turns an ugly technical error into a sentence a human can act on.
export function explainAuthError(error) {
  if (!supabaseReady) {
    return "This project is not connected to Supabase yet. Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.local.example).";
  }
  const text = String(error?.message ?? error);
  if (text.includes("Failed to fetch") || text.includes("NetworkError")) {
    return "Could not reach Supabase. Check your internet, and check that the Supabase URL and key are correct.";
  }
  if (text.includes("Invalid login credentials")) {
    return "That email and password do not match any account. If this is your first time, press 'First time? Sign up' instead.";
  }
  if (text.includes("Email not confirmed")) {
    return "This account exists but has not been confirmed yet. Check your inbox for the confirmation email from Supabase.";
  }
  if (text.includes("User already registered")) {
    return "There is already an account with this email. Use 'Sign in' instead.";
  }
  return text;
}
