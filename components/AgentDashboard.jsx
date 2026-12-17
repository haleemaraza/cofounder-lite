"use client";
// AgentDashboard — glass dashboard cards around a 3D island with your 3 agent robots.
// Ships with a demo simulation. To connect your Python backend, pass `tasks`, `running`
// and `onStop` as props (see README) and the demo turns itself off.

import { useEffect, useMemo, useState } from "react";
// @next-fonts-start
import { Geist, Geist_Mono } from "next/font/google";
import RobotIsland from "./robot-island/RobotIsland";
import "./agent-dashboard.css";
const sans = Geist({ subsets: ["latin"], variable: "--ad-font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--ad-font-mono" });
const FONT_CLASSES = `${sans.variable} ${mono.variable}`;
// @next-fonts-end

export const DEFAULT_AGENTS = [
  { id: "atlas", name: "Atlas", role: "Co-founder", focus: "Strategy & decisions", color: "#6b6e73" },
  { id: "scout", name: "Scout", role: "Researcher", focus: "Market & competitors", color: "#d4b47a" },
  { id: "forge", name: "Forge", role: "Builder", focus: "Product & MVP plan", color: "#a08ae8" },
];

const DEMO_TASKS = [
  { id: "t1", agent: "scout", title: "Size the market", say: "Karachi has roughly 2.8M working households. I'm checking how many order food online weekly." },
  { id: "t2", agent: "scout", title: "Map 5 competitors", say: "Foodpanda, Cheetay and three home-chef pages on Instagram. Comparing delivery fees now." },
  { id: "t3", agent: "atlas", title: "Pick the target customer", say: "Let's start with office workers in Clifton and DHA who want home food at lunch." },
  { id: "t4", agent: "forge", title: "Draft MVP feature list", say: "WhatsApp ordering, a daily menu page and a simple chef dashboard. No app for v1." },
  { id: "t5", agent: "forge", title: "Estimate build timeline", say: "About 3 weeks for the MVP if we reuse a WhatsApp bot template." },
  { id: "t6", agent: "atlas", title: "Write the final report", say: "Pulling everything into one report with the plan, risks and next steps." },
];

const initialDemo = () => DEMO_TASKS.map((t, i) => ({ ...t, progress: 0, status: i === 0 ? "working" : "queued" }));

export default function AgentDashboard({
  projectName = "Co-founder Lite",
  idea = "Home-cooked lunch delivery for offices in Karachi",
  agents = DEFAULT_AGENTS,
  tasks: tasksProp,
  running: runningProp,
  onStop,
  onResume,
  children, // optional: extra card under the speech bubble (agent question, report button)
  message,  // optional: override the speech bubble text
}) {
  const live = Array.isArray(tasksProp);
  const [demoTasks, setDemoTasks] = useState(initialDemo);
  const [demoRunning, setDemoRunning] = useState(true);
  const [filter, setFilter] = useState("all");
  const [focus, setFocus] = useState(null);

  const tasks = live ? tasksProp : demoTasks;
  const running = live ? runningProp ?? true : demoRunning;
  const current = tasks.find((t) => t.status === "working");
  const allDone = tasks.length > 0 && tasks.every((t) => t.status === "done");
  const speakerId = focus ?? current?.agent ?? null;
  const agentById = useMemo(() => Object.fromEntries(agents.map((a) => [a.id, a])), [agents]);

  // demo simulation
  useEffect(() => {
    if (live || !demoRunning) return;
    const id = setInterval(() => {
      setDemoTasks((list) => {
        const i = list.findIndex((t) => t.status === "working");
        if (i === -1) return list;
        const next = list.map((t) => ({ ...t }));
        next[i].progress = Math.min(100, next[i].progress + 2 + Math.random() * 4);
        if (next[i].progress >= 100) {
          next[i].status = "done";
          if (next[i + 1]) next[i + 1].status = "working";
        }
        return next;
      });
    }, 300);
    return () => clearInterval(id);
  }, [live, demoRunning]);

  useEffect(() => { if (!live && allDone) setDemoRunning(false); }, [live, allDone]);
  useEffect(() => { setFocus(null); }, [current?.id]);

  const stop = () => (live ? onStop?.() : setDemoRunning(false));
  const resume = () => {
    if (live) return onResume?.();
    if (allDone) setDemoTasks(initialDemo());
    setDemoRunning(true);
  };

  const done = tasks.filter((t) => t.status === "done").length;
  const overall = tasks.length ? Math.round(tasks.reduce((s, t) => s + (t.status === "done" ? 100 : t.progress || 0), 0) / tasks.length) : 0;
  const shown = tasks.filter((t) => filter === "all" || t.status === filter);
  const statusLabel = allDone ? "Report ready" : running ? "Working" : "Stopped";
  const speaker = agentById[speakerId];
  const line = focus ? `Hi, I'm the ${speaker?.role.toLowerCase()}. I handle ${speaker?.focus.toLowerCase()}.` : current?.say;

  return (
    <div className={`ad-root ${typeof FONT_CLASSES !== "undefined" ? FONT_CLASSES : ""}`}>
      <div className="ad-scene">
        <RobotIsland agents={agents} activeAgentId={speakerId} running={running && !allDone} />
      </div>

      <header className="ad-top">
        <div className="ad-card ad-brand">
          <span className="ad-logo" aria-hidden="true">◆</span>
          <div>
            <p className="ad-brand-name">{projectName}</p>
            <p className="ad-brand-idea">{idea}</p>
          </div>
        </div>
        <div className="ad-top-actions">
          <span className={`ad-pill ad-pill-${allDone ? "done" : running ? "run" : "stop"}`}>
            <span className="ad-pill-dot" />{statusLabel}
          </span>
          {running && !allDone ? (
            <button className="ad-btn ad-btn-dark" onClick={stop}>■ Stop agents</button>
          ) : live && allDone ? null : (
            <button className="ad-btn ad-btn-dark" onClick={resume}>{allDone ? "↻ Run again" : "▶ Resume"}</button>
          )}
        </div>
      </header>

      <aside className="ad-col ad-left">
        <section className="ad-card">
          <div className="ad-card-head"><h2>Progress</h2><span className="ad-muted">{done} of {tasks.length} tasks</span></div>
          <p className="ad-big">{overall}<span>%</span></p>
          <div className="ad-steps" role="img" aria-label={`${overall}% complete`}>
            {tasks.map((t) => (
              <span key={t.id} className="ad-step">
                <span style={{ width: `${t.status === "done" ? 100 : t.progress || 0}%`, background: agentById[t.agent]?.color }} />
              </span>
            ))}
          </div>
        </section>

        <section className="ad-card">
          <div className="ad-card-head"><h2>Team</h2><span className="ad-muted">tap to focus</span></div>
          <ul className="ad-team">
            {agents.map((a) => {
              const busy = current?.agent === a.id && running;
              const count = tasks.filter((t) => t.agent === a.id && t.status === "done").length;
              return (
                <li key={a.id}>
                  <button className={`ad-agent ${speakerId === a.id ? "is-on" : ""}`} onClick={() => setFocus(a.id)}>
                    <span className="ad-avatar" style={{ background: a.color }}>{a.name[0]}</span>
                    <span className="ad-agent-text">
                      <span className="ad-agent-name">{a.name} <em>{a.role}</em></span>
                      <span className="ad-muted">{a.focus}</span>
                    </span>
                    <span className={`ad-chip ${busy ? "is-busy" : ""}`}>{busy ? "Working" : `${count} done`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>

      <aside className="ad-col ad-right">
        <section className="ad-card ad-tasks">
          <div className="ad-tabs" role="tablist" aria-label="Filter tasks">
            {[["all", "All"], ["working", "Working"], ["queued", "Queued"], ["done", "Done"]].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? "is-on" : ""} onClick={() => setFilter(k)}>{label}</button>
            ))}
          </div>
          <ul className="ad-task-list">
            {shown.length === 0 && <li className="ad-empty">No {filter} tasks right now.</li>}
            {shown.map((t) => {
              const a = agentById[t.agent];
              const pct = t.status === "done" ? 100 : Math.round(t.progress || 0);
              return (
                <li key={t.id} className="ad-task">
                  <div className="ad-task-row">
                    <span className="ad-task-id">#{String(tasks.indexOf(t) + 1).padStart(2, "0")}</span>
                    <span className={`ad-status ad-status-${t.status}`}>{t.status === "working" ? "In progress" : t.status === "done" ? "Done" : "Queued"}</span>
                  </div>
                  <p className="ad-task-title">{t.title}</p>
                  <div className="ad-task-row">
                    <span className="ad-task-agent"><span className="ad-dot" style={{ background: a?.color }} />{a?.name}</span>
                    <span className="ad-track"><span style={{ width: `${pct}%`, background: a?.color }} /></span>
                    <span className="ad-pct">{pct}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>

      <div className="ad-bubble-wrap" aria-live="polite">
        {message ? (
          <div className="ad-card ad-bubble"><p>{message}</p></div>
        ) : speaker && line && (running || focus) && !allDone ? (
          <div className="ad-card ad-bubble" key={speakerId + (current?.id || "")}>
            <span className="ad-avatar ad-avatar-sm" style={{ background: speaker.color }}>{speaker.name[0]}</span>
            <p><strong>{speaker.name}</strong> {line}</p>
          </div>
        ) : (
          <div className="ad-card ad-bubble">
            <p>{allDone ? "All tasks finished. Your report is ready to review." : "Agents are stopped. Press Resume to continue."}</p>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
