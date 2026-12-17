"use client";
// Login page: one "Continue with Google" button. Supabase handles everything else.
import { supabase } from "@/lib/supabase";

export default function Login() {
  const signIn = () =>
    supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/onboarding` },
    });

  return (
    <main className="grid min-h-screen place-items-center bg-[#4497de] p-5">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
        <h1 className="text-2xl font-bold text-[#1d2a4a]">Welcome to Co-founder Lite</h1>
        <p className="mt-2 text-[#4b5675]">Sign in to start your project.</p>
        <button onClick={signIn} className="mt-6 w-full rounded-lg border border-gray-300 px-4 py-3 font-medium hover:bg-gray-50">
          Continue with Google
        </button>
      </div>
    </main>
  );
}
