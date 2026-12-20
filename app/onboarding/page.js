"use client";
// Onboarding: 5 questions, one per screen. Saves a new project in Supabase.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser, setProjectId } from "@/lib/useUser";
import TopBar from "@/components/TopBar";

const QUESTIONS = [
  { key: "idea", label: "What's your startup idea?", hint: "One sentence is enough.", type: "text" },
  { key: "customer", label: "Who is it for?", hint: "e.g. office workers, small shops, students", type: "text" },
  { key: "market", label: "Where will you start?", hint: "City or country", type: "text" },
  { key: "stage", label: "What stage are you at?", type: "choice", options: ["Just an idea", "Building it", "Already launched"] },
  { key: "goal", label: "What do you want from this session?", type: "choice", options: ["Validate the idea", "Plan the MVP", "Find first customers"] },
];

export default function Onboarding() {
  const user = useUser();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);
  const q = QUESTIONS[step];
  const value = answers[q.key] || "";

  async function next() {
    if (step < QUESTIONS.length - 1) return setStep(step + 1);
    setSaving(true);
    const { data, error } = await supabase.from("projects").insert(answers).select().single();
    if (error) { alert(error.message); setSaving(false); return; }
    setProjectId(data.id);
    router.push("/persona");
  }

  if (!user) return null;
  return (
    <main className="flex min-h-screen flex-col bg-[#f5f5f3]">
      <TopBar step={`Question ${step + 1} of ${QUESTIONS.length}`} />
      <div className="grid flex-1 place-items-center p-5">
      <div className="w-full max-w-lg">
        <p className="text-sm text-[#4b5675]">Hi {user.user_metadata?.full_name?.split(" ")[0] || "there"} · Question {step + 1} of {QUESTIONS.length}</p>
        <div className="mt-2 h-2 rounded bg-gray-200"><div className="h-2 rounded bg-[#4497de]" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} /></div>
        <h1 className="mt-8 text-3xl font-bold text-[#1d2a4a]">{q.label}</h1>
        {q.hint && <p className="mt-1 text-[#4b5675]">{q.hint}</p>}

        {q.type === "text" ? (
          <input autoFocus value={value} onChange={(e) => setAnswers({ ...answers, [q.key]: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && value && next()}
            className="mt-6 w-full rounded-lg border border-gray-300 p-4 text-lg" />
        ) : (
          <div className="mt-6 grid gap-3">
            {q.options.map((o) => (
              <button key={o} onClick={() => setAnswers({ ...answers, [q.key]: o })}
                className={`rounded-lg border p-4 text-left text-lg ${value === o ? "border-[#4497de] bg-blue-50" : "border-gray-300 bg-white"}`}>{o}</button>
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-between">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} className="px-4 py-3 text-[#4b5675] disabled:opacity-30">Back</button>
          <button disabled={!value || saving} onClick={next} className="rounded-lg bg-[#1d2a4a] px-6 py-3 font-medium text-white disabled:opacity-40">
            {step === QUESTIONS.length - 1 ? (saving ? "Saving…" : "Continue") : "Next"}
          </button>
        </div>
      </div>
      </div>
    </main>
  );
}
