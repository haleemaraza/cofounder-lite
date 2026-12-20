"use client";
// Report: what the team found this round, what you must do by hand, and what they
// will do next. "Go for it" starts the next round. After the last round it is finished.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser, getProjectId, callAgent } from "@/lib/useUser";
import TopBar from "@/components/TopBar";

const MAX_ROUNDS = 3;
const HEADINGS = ["summary", "what we found", "your tasks", "what i will do next"];

// The model writes plain text with headings on their own line. Turn those lines
// into real headings so the report reads like a document, not one grey block.
function ReportBody({ text }) {
  if (!text) return <p className="text-[#4b5675]">The report isn&apos;t ready yet.</p>;
  return (
    <div className="mt-6 space-y-1">
      {text.split("\n").map((line, i) => {
        const clean = line.trim().replace(/[:*#]+$/, "").replace(/^[*#\s]+/, "");
        if (!clean) return <div key={i} className="h-3" />;
        if (HEADINGS.includes(clean.toLowerCase())) {
          return <h2 key={i} className="pt-5 text-lg font-semibold text-[#1d2a4a]">{clean}</h2>;
        }
        return <p key={i} className="leading-7 text-[#38415c]">{clean}</p>;
      })}
    </div>
  );
}

export default function Report() {
  const user = useUser();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Always read the project fresh. Coming back from the dashboard must never
  // show the previous round's report or a left-over "Starting…" button.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabase.from("projects").select("*").eq("id", getProjectId()).single().then(({ data }) => {
      if (!alive) return;
      setProject(data);
      setNote("");
      setBusy(false);
      setError(null);
    });
    return () => { alive = false; };
  }, [user]);

  async function goForIt() {
    setBusy(true);
    setError(null);
    try {
      if (note.trim()) {
        await supabase.from("messages").insert({ project_id: getProjectId(), role: "founder", content: note.trim() });
      }
      await callAgent("next");
      // Full page load so the dashboard starts the new round from the database,
      // never from what this page left behind.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- deliberate full reload: the next page must start from the database, not from state left on screen
      window.location.assign("/dashboard");
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  if (!project) return null;

  const round = project.round || 1;
  const finished = project.status === "done" || round >= MAX_ROUNDS;
  const ready = (project.report_round || 0) >= round;   // this round's report is written

  return (
    <main className="min-h-screen bg-[#f5f5f3]">
      <TopBar step={`Round ${round} of ${MAX_ROUNDS}`} />

      <div className="mx-auto max-w-3xl px-5 pb-16 pt-8">
        {/* ---------- the report ---------- */}
        <article className="rounded-xl bg-white p-8 shadow-sm print:shadow-none">
          <p className="text-sm text-[#4b5675]">Report · round {round} of {MAX_ROUNDS}</p>
          <h1 className="mt-1 text-3xl font-bold leading-tight text-[#1d2a4a]">{project.idea}</h1>
          <ReportBody text={project.report} />
        </article>

        {/* ---------- what happens next ---------- */}
        {finished ? (
          <section className="mt-6 rounded-xl border border-[#d7e3f4] bg-[#f3f7fd] p-6">
            <h2 className="font-semibold text-[#1d2a4a]">That&apos;s the full plan</h2>
            <p className="mt-1 text-[#4b5675]">All {MAX_ROUNDS} rounds are done, so this project is finished. Save the report, then start a new one when you&apos;re ready.</p>
          </section>
        ) : ready ? (
          <section className="mt-6 rounded-xl bg-white p-6 shadow-sm print:hidden">
            <h2 className="font-semibold text-[#1d2a4a]">Anything to add before round {round + 1}?</h2>
            <p className="mt-1 text-sm text-[#4b5675]">Optional. Tell the team what you learned or decided — they read this next round.</p>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3}
              className="mt-3 w-full rounded-lg border border-gray-300 p-3 focus:border-[#4497de] focus:outline-none" />
          </section>
        ) : (
          <section className="mt-6 rounded-xl border border-[#e7dfc6] bg-[#fdfaf0] p-6 print:hidden">
            <h2 className="font-semibold text-[#1d2a4a]">Round {round} is still running</h2>
            <p className="mt-1 text-[#4b5675]">The team is finishing this round. The report above is from round {project.report_round || 0}.</p>
          </section>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-[#f1c9c4] bg-[#fdf3f2] p-3 text-[#b42318] print:hidden">{error}</p>
        )}

        {/* ---------- actions: back and tools on the left, main action on the right ---------- */}
        <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
          <button onClick={() => {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- deliberate full reload so the dashboard reads the round from the database
            window.location.assign("/dashboard");
          }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-[#1d2a4a] hover:bg-gray-50">
            ← Back to dashboard
          </button>
          <button onClick={() => navigator.clipboard.writeText(project.report || "")}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-[#4b5675] hover:bg-gray-50">
            Copy
          </button>
          <button onClick={() => window.print()}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-[#4b5675] hover:bg-gray-50">
            Print / Save as PDF
          </button>

          <div className="ml-auto">
            {finished ? (
              <button onClick={() => { localStorage.removeItem("projectId"); router.push("/onboarding"); }}
                className="rounded-lg bg-[#1d2a4a] px-6 py-2 font-medium text-white hover:bg-[#16203a]">
                Start a new project
              </button>
            ) : (
              <button onClick={goForIt} disabled={busy || !ready}
                className="rounded-lg bg-[#1d2a4a] px-6 py-2 font-medium text-white hover:bg-[#16203a] disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? "Starting…" : `Go for it → round ${round + 1}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
