"use client";
// Dashboard: repeat one call — "tick" — and show what comes back.
// The server decides what happens next (plan, run a task, write the report),
// so this page can never report too early or run two rounds at once.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AgentDashboard from "@/components/AgentDashboard";
import LogoutButton from "@/components/LogoutButton";
import { supabase } from "@/lib/supabase";
import { useUser, getProjectId, callAgent } from "@/lib/useUser";

const MAX_ROUNDS = 3;

const SAYS = {
  planned: "Atlas is planning this round…",
  working: "The team is working…",
};

export default function Dashboard() {
  const user = useUser();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [running, setRunning] = useState(true);
  const [stage, setStage] = useState(null);     // null = we have not asked the server yet
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // 1. First paint: show the project straight away, so the page is not blank
  //    while the first tick (which can take a few seconds) is running.
  useEffect(() => {
    if (!user) return;
    const id = getProjectId();
    if (!id) { router.replace("/onboarding"); return; }
    let alive = true;
    supabase.from("projects").select("*").eq("id", id).single().then(({ data }) => {
      if (alive) setProject(data);
    });
    supabase.from("tasks").select("*").eq("project_id", id).order("position").then(({ data }) => {
      if (alive) setTasks(data || []);
    });
    return () => { alive = false; };
  }, [user, router]);

  // 2. The loop: one tick at a time, until the server says there is nothing left.
  useEffect(() => {
    if (!user || !running || busy || question || error) return;
    if (stage === "idle" || stage === "report") return;   // this round is over

    setBusy(true);
    callAgent("tick")
      .then((res) => {
        setProject(res.project);
        setTasks(res.tasks);
        setStage(res.stage);
        if (res.stage === "question") {
          setQuestion(res.question);
          setRunning(false);
        }
        // When the stage is "report" the round is over. We simply stop ticking and
        // show the "View report" button. Nothing moves until the founder clicks it.
      })
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
  }, [user, running, busy, question, error, stage, router]);

  // a moving progress bar on the task the team is busy with
  useEffect(() => {
    const id = setInterval(() => {
      setTasks((list) => list.map((t) => (t.status === "working" ? { ...t, progress: Math.min(90, (t.progress || 10) + 4) } : t)));
    }, 400);
    return () => clearInterval(id);
  }, []);

  async function stop() {
    setRunning(false);
    await supabase.from("projects").update({ status: "paused" }).eq("id", getProjectId());
  }

  async function resume() {
    setError(null);           // clear the last failure, or the loop stays stuck
    setStage(null);           // ask the server again
    setRunning(true);
    await supabase.from("projects").update({ status: "running" }).eq("id", getProjectId());
  }

  async function sendAnswer() {
    setBusy(true);
    try {
      const res = await callAgent("answer", { answer });
      setProject(res.project);
      setTasks(res.tasks);
      setStage(res.stage);
      setQuestion(null);
      setAnswer("");
      setRunning(true);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  if (!user || !project) return null;

  // the task the server is actually working on, marked for the 3D scene
  const live = tasks.map((t, i) => {
    const firstPending = tasks.findIndex((x) => x.status !== "done");
    return i === firstPending && busy && !question ? { ...t, status: "working", progress: t.progress || 10 } : t;
  });

  const round = project.round || 1;
  const reportReady = (project.report_round || 0) >= round;

  return (
    <>
      <AgentDashboard
        projectName={`Co-founder Lite · round ${round} of ${MAX_ROUNDS}`}
        idea={project.idea}
        tasks={live}
        running={running && !error && !question}
        onStop={stop}
        onResume={resume}
        message={
          error ? `Something went wrong: ${error}`
            : stage === "report" ? `Round ${round} is finished. Your report is ready.`
            : stage === "idle" ? "This round is finished. Open the report to carry on."
            : SAYS[stage] || "Getting started…"
        }
      >
        {error && (
          <div className="ad-card ad-extra">
            <p><strong>That step failed:</strong> {error}</p>
            <div className="ad-extra-row"><button className="ad-btn ad-btn-dark" onClick={resume}>Try again</button></div>
          </div>
        )}
        {question && (
          <div className="ad-card ad-extra">
            <p><strong>Atlas needs your input:</strong> {question}</p>
            <textarea id="agent-answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer" />
            <div className="ad-extra-row">
              <button className="ad-btn ad-btn-dark" disabled={!answer || busy} onClick={sendAnswer}>Send answer</button>
            </div>
          </div>
        )}
        {reportReady && !question && (
          <div className="ad-card ad-extra">
            <div className="ad-extra-row">
              <button className="ad-btn ad-btn-dark" onClick={() => {
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- deliberate full reload so the report is read from the database
                window.location.assign("/report");
              }}>View report →</button>
            </div>
          </div>
        )}
      </AgentDashboard>
      <LogoutButton className="fixed bottom-5 right-5 z-50" />
    </>
  );
}
