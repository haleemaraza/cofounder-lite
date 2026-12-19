"use client";
// LOGIN PAGE
// One box with an email and a password. Two buttons: Sign up (first time) and Sign in (after that).
// Supabase does all the hard work (checking the password, remembering who is logged in).

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();

  // These 3 boxes remember what the user typed / what went wrong.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  // Make a NEW account.
  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setMessage(error.message);
    else router.push("/onboarding");
  }

  // Log in to an account that already exists.
  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    else router.push("/onboarding");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#4497de] p-5">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-center text-2xl font-bold text-[#1d2a4a]">Welcome to Co-founder Lite</h1>
        <p className="mt-2 text-center text-[#4b5675]">Sign in to start your project.</p>

        {/* the email box */}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-6 w-full rounded-lg border border-gray-300 px-4 py-3"
        />

        {/* the password box */}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (6 letters or more)"
          className="mt-3 w-full rounded-lg border border-gray-300 px-4 py-3"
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
          className="mt-3 w-full rounded-lg border border-gray-300 px-4 py-3 font-medium hover:bg-gray-50"
        >
          First time? Sign up
        </button>

        {/* if something went wrong, show it here */}
        {message && <p className="mt-4 text-center text-sm text-red-600">{message}</p>}
      </div>
    </main>
  );
}
