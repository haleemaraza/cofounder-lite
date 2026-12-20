"use client";
// LOGIN PAGE
// One box with an email and a password. Two buttons: Sign up (first time) and Sign in (after that).
// Supabase does all the hard work (checking the password, remembering who is logged in).

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, supabaseReady, explainAuthError } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();

  // These 3 boxes remember what the user typed / what went wrong.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  // Both buttons use this first: if a box is empty, say so and stop.
  // Without it Supabase gets an empty email and replies
  // "Anonymous sign-ins are disabled", which means nothing to a user.
  function missingDetails() {
    if (!email.trim() || !password) {
      setMessage("Please type your email and your password first.");
      return true;
    }
    if (password.length < 6) {
      setMessage("Your password must be at least 6 letters.");
      return true;
    }
    return false;
  }

  // Make a NEW account.
  async function signUp() {
    setMessage("");
    if (missingDetails()) return;
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setMessage(explainAuthError(error));
      } else if (!data.session) {
        // The account was made, but Supabase is set to email a confirmation link first,
        // so we are NOT logged in yet. Without this check the app would send us to
        // /onboarding, find no login, and bounce straight back here with no explanation.
        setMessage(
          "Account created. Supabase has emailed you a confirmation link - click it, then come back and press Sign in."
        );
      } else {
        router.push("/onboarding");
      }
    } catch (e) {
      setMessage(explainAuthError(e));
    }
  }

  // Log in to an account that already exists.
  async function signIn() {
    setMessage("");
    if (missingDetails()) return;
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(explainAuthError(error));
      else router.push("/onboarding");
    } catch (e) {
      setMessage(explainAuthError(e));
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#4497de] p-5">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-center text-2xl font-bold text-[#1d2a4a]">Welcome to Co-founder Lite</h1>
        <p className="mt-2 text-center text-[#4b5675]">Sign in to start your project.</p>

        {/* Shown only while the Supabase keys are missing, so the reason is never a mystery. */}
        {!supabaseReady && (
          <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold">Not connected to Supabase yet</p>
            <p className="mt-1">
              Open <code>.env.local</code> and paste your real project URL and anon key
              (Supabase → Project Settings → API). Then stop and restart <code>npm run dev</code>.
            </p>
          </div>
        )}

        {/* the email box */}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-6 w-full rounded-lg border border-gray-300 px-4 py-3 text-[#1d2a4a] placeholder-gray-400"
        />

        {/* the password box */}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (6 letters or more)"
          className="mt-3 w-full rounded-lg border border-gray-300 px-4 py-3 text-[#1d2a4a] placeholder-gray-400"
        />

        {/* the two buttons */}
        <button
          onClick={signIn}
          className="mt-5 w-full rounded-lg bg-[#1d2a4a] px-4 py-3 font-medium text-white hover:bg-[#2a3a60]"
        >
          Sign in
        </button>
        <button
          onClick={signUp}
          className="mt-3 w-full rounded-lg border border-gray-300 px-4 py-3 font-medium text-[#1d2a4a] hover:bg-gray-50"
        >
          First time? Sign up
        </button>

        {/* if something went wrong, show it here */}
        {message && <p className="mt-4 text-center text-sm text-red-600">{message}</p>}

        <p className="mt-5 text-center text-xs text-[#4b5675]">
          First visit? Type an email and a password, then press <b>Sign up</b>.
          After that, use <b>Sign in</b> with the same two.
        </p>
      </div>
    </main>
  );
}
