"use client";
// Small "Log out" button. Signs out of Supabase, forgets which project you were
// working on, and sends you back to the home page.
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LogoutButton({ className = "" }) {
  const router = useRouter();

  async function logout() {
    await supabase.auth.signOut();
    localStorage.removeItem("projectId");
    router.replace("/");
  }

  return (
    <button
      onClick={logout}
      className={`rounded-lg border border-gray-300 bg-white/90 px-3 py-1.5 text-sm text-[#4b5675] shadow-sm hover:bg-white ${className}`}
    >
      Log out
    </button>
  );
}
