"use client";
// Dashboard: the robots work through the tasks, one Python call per task.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AgentDashboard from "@/components/AgentDashboard";
import { supabase } from "@/lib/supabase";
import { useUser, getProjectId, callAgent } from "@/lib/useUser";

export default function Dashboard() {
  const user = useUser();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [running, setRunning] = useState(true);
  const [question, setQuestion] = useState(null); // an agent's question when it needs info
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Atlas is planning the work…");
  const [error, setError] = useState(null);
  const tick = useRef(0);

  // 1. load the project and its tasks; ask Atlas for a plan if there are none yet
  useEffect(() => {
    if (!user) return;
    (async () => {
      const id = getProjectId();
      if (!id) return router.replace("/onboarding");
      const { data: p } = await supabase.from("projects").select("*").eq("id", id).single();
      setProject(p);
      if (p?.status === "paused") setRunning(false);
      const { data: t } = await supabase.from("tasks").select("*").eq("project_id", id).order("position");
      if (t?.length) { setTasks(t); setMessage(null); return; }
      try {
        const res = await callAgent("plan");
        setTasks(res.tasks);
        setMessage(null);
      } catch (e) { setError(e.message); }
    })();
  }, [user, router]);

  // 2. while running: send the next task to Python, show the result, repeat
  useEffect(() => {
    if (!running || busy || question || error || !tasks.length) return;
    const next = tasks.find((t) => t.status !== "done");
    if (!next) {
      if (!project?.report) finish();
      return;
    }
    setBusy(true);
    setTasks((list) => list.map((t) => (t.id === next.id ? { ...t, status: "working", progress: 10 } : t)));
    callAgent("step")
      .then((res) => {
        if (res.question) { setQuestion(res.question); setRunning(false); }
        setTasks(res.tasks);
      })
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
  }, [running, busy, question, error, tasks, project]);

  // fake progress bar while we wait for Python
  useEffect(() => {
    const id = setInterval(() => {
      tick.current++;
      setTasks((list) => list.map((t) => (t.status === "working" ? { ...t, progress: Math.min(90, (t.progress || 10) + 4) } : t)));
    }, 400);
    return () => clearInterval(id);
  }, []);

  async function finish() {
    setBusy(true);
    setMessage("Atlas is writing your final report…");
    try {
      const res = await callAgent("report");
      setProject((p) => ({ ...p, report: res.report }));
      setMessage("All done. Your report is ready.");
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  async function stop() {
    setRunning(false);
    await supabase.from("projects").update({ status: "paused" }).eq("id", getProjectId());
  }
  async function resume() {
    setRunning(true);
    await supabase.from("projects").update({ status: "running" }).eq("id", getProjectId());
  }
  async function sendAnswer() {
    await callAgent("answer", { answer });
    setQuestion(null);
    setAnswer("");
    setRunning(true);
  }

  if (!user || !project) return null;
  return (
    <AgentDashboard projectName="Co-founder Lite" idea={project.idea} tasks={tasks} running={running}
      onStop={stop} onResume={resume} message={error ? `Something went wrong: ${error}` : message}>
      {question && (
        <div className="ad-card ad-extra">
          <p><strong>Atlas needs your input:</strong> {question}</p>
          <textarea id="agent-answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer" />
          <div className="ad-extra-row"><button className="ad-btn ad-btn-dark" disabled={!answer} onClick={sendAnswer}>Send answer</button></div>
        </div>
      )}
      {project.report && (
        <div className="ad-card ad-extra">
          <div className="ad-extra-row"><button className="ad-btn ad-btn-dark" onClick={() => router.push("/report")}>View report →</button></div>
        </div>
      )}
    </AgentDashboard>
  );
}
