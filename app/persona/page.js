"use client";
// Choose your co-founder style. Saved on the project; the Python agent reads it.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser, getProjectId } from "@/lib/useUser";
import TopBar from "@/components/TopBar";

const PERSONAS = [
  { id: "visionary", name: "The Visionary", text: "Bold and big-picture. Pushes you to think bigger." },
  { id: "analyst", name: "The Analyst", text: "Careful and data-first. Points out the risks." },
  { id: "hustler", name: "The Hustler", text: "Fast and practical. Focused on sales and first customers." },
];

export default function Persona() {
  const user = useUser();
  const router = useRouter();
  const [picked, setPicked] = useState(null);

  async function start() {
    const { error } = await supabase.from("projects").update({ persona: picked, status: "running" }).eq("id", getProjectId());
    if (error) return alert(error.message);
    router.push("/dashboard");
  }

  if (!user) return null;
  return (
    <main className="min-h-screen bg-[#f5f5f3]">
      <TopBar step="Choose your co-founder" />
      <div className="mx-auto max-w-4xl px-5 py-12">
        <h1 className="text-3xl font-bold text-[#1d2a4a]">Choose your co-founder</h1>
        <p className="mt-2 text-[#4b5675]">Atlas will work in this style. Scout and Forge join the team either way.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PERSONAS.map((p) => (
            <button key={p.id} onClick={() => setPicked(p.id)}
              className={`rounded-xl border-2 bg-white p-6 text-left ${picked === p.id ? "border-[#4497de] shadow-lg" : "border-transparent shadow-sm"}`}>
              <h2 className="text-xl font-bold text-[#1d2a4a]">{p.name}</h2>
              <p className="mt-2 text-[#4b5675]">{p.text}</p>
            </button>
          ))}
        </div>
        <button disabled={!picked} onClick={start} className="mt-10 rounded-lg bg-[#1d2a4a] px-6 py-3 font-medium text-white disabled:opacity-40">
          Start the team
        </button>
      </div>
    </main>
  );
}
