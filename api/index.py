"""
Co-founder Lite agents — one Python file, run by Vercel at /api/py/agent.

Actions (the website sends one per request):
  tick    → do the ONE next thing and say what happened. The website just repeats this.
            The server decides the order, so the browser can never report too early:
              no tasks yet      -> plan this round          (stage "planned")
              a task is waiting -> run it                   (stage "working")
              all tasks done    -> write this round's report (stage "report")
              nothing left      ->                           (stage "idle")
  answer  → saves the founder's answer to an agent's question
  next    → the founder pressed "Go for it": start the next round with the saved tasks
"""
import os
import json
import time
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from google import genai
from google.genai.errors import ClientError, ServerError
from supabase import create_client

try:  # on your laptop, read keys from .env.local (Vercel sets them for you)
    from dotenv import load_dotenv
    load_dotenv(".env.local")
except ImportError:
    pass

MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
TASKS_PER_ROUND = 3   # keep this small: the free Gemini tier allows 20 calls a day
MAX_ROUNDS = 3        # after this many rounds the project is finished
gemini = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
db = create_client(os.environ["NEXT_PUBLIC_SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
app = FastAPI(docs_url="/api/py/docs", openapi_url="/api/py/openapi.json")

# -the team 
PERSONAS = {
    "visionary": "You think big and push the founder to aim higher, but you stay concrete.",
    "analyst": "You are careful and data-first. You name risks and assumptions clearly.",
    "hustler": "You are fast and practical. You focus on sales, first customers and cheap tests.",
}
AGENTS = {
    "atlas": "You are Atlas, the startup co-founder. You make clear decisions and give direction.",
    "scout": "You are Scout, a market researcher. You estimate market size, map competitors and back claims with reasoning.",
    "forge": "You are Forge, a product builder. You turn plans into a simple MVP, a feature list and a timeline.",
}
RULES = (
    "Write in plain English for a first-time founder. Be specific to their city and customer. "
    "Keep it under 250 words. Start with ONE short sentence (max 20 words) summarising your answer, then the details. "
    "Only if you truly cannot do the task without information from the founder, reply with exactly: "
    "QUESTION: <one short question>"
)


# Some models refuse the "do not think" setting. We find out once, then remember.
_THINKING_SUPPORTED = True


def ask_ai(system, prompt, max_tokens=800):
    """Send one question to Gemini and return its answer as plain text."""
    global _THINKING_SUPPORTED

    def call():
        config = {"system_instruction": system, "max_output_tokens": max_tokens}
        if _THINKING_SUPPORTED:
            # Gemini thinks privately before answering, and that thinking is paid for
            # out of max_output_tokens. Switching it off keeps the budget for the
            # real answer, so replies never come back empty.
            config["thinking_config"] = {"thinking_budget": 0}
        return gemini.models.generate_content(model=MODEL, contents=prompt, config=config)

    for attempt in range(3):
        try:
            reply = call()
            text = (reply.text or "").strip()
            if not text:
                raise HTTPException(502, "The model gave an empty answer. Press Resume to try again.")
            return text
        except ClientError as e:
            code = getattr(e, "code", None)
            if code == 400 and _THINKING_SUPPORTED:
                _THINKING_SUPPORTED = False   # this model dislikes the setting; drop it and retry
                continue
            if code == 429:
                raise HTTPException(429, (
                    "Gemini's free daily limit for this model is used up. It resets about "
                    "13 hours from when it ran out, or pick another model in .env.local "
                    "(GEMINI_MODEL) - each model has its own free allowance."
                ))
            raise
        except ServerError:
            # 503 "high demand" is temporary. Wait a moment and ask again.
            time.sleep(3)

    raise HTTPException(503, "Gemini is busy right now. Press Resume to try again in a minute.")


# ---------- helpers ----------
class Body(BaseModel):
    action: str
    project_id: str
    answer: str | None = None


def current_user(authorization: str | None):
    """Check the login token with Supabase so nobody can run someone else's project."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Not logged in")
    try:
        return db.auth.get_user(authorization.split(" ", 1)[1]).user
    except Exception:
        raise HTTPException(401, "Login expired, please sign in again")


def load(project_id, user_id):
    project = db.table("projects").select("*").eq("id", project_id).eq("user_id", user_id).single().execute().data
    if not project:
        raise HTTPException(404, "Project not found")
    tasks = db.table("tasks").select("*").eq("project_id", project_id).order("position").execute().data
    memories = db.table("memories").select("content").eq("user_id", user_id).order("created_at", desc=True).limit(15).execute().data
    messages = db.table("messages").select("*").eq("project_id", project_id).order("created_at").execute().data
    return project, tasks, memories, messages


def context(project, tasks, memories, messages):
    """Everything an agent should know: long-term memory + this project so far."""
    facts = "\n".join(f"- {m['content']}" for m in memories) or "- (nothing yet)"
    done = "\n".join(f"- {t['agent'].title()} on '{t['title']}': {(t['result'] or '')[:400]}" for t in tasks if t["status"] == "done") or "- (nothing yet)"
    chat = "\n".join(f"- {m['role']}: {m['content']}" for m in messages) or "- (none)"
    return (
        f"What you remember about this founder from earlier projects:\n{facts}\n\n"
        f"Startup idea: {project['idea']}\nCustomer: {project['customer']}\nMarket: {project['market']}\n"
        f"Stage: {project['stage']}\nGoal for this session: {project['goal']}\n"
        f"This is round {project.get('round') or 1} of {MAX_ROUNDS}.\n\n"
        f"Team findings so far:\n{done}\n\nQuestions and answers with the founder:\n{chat}\n"
    )


def system_for(agent, project):
    text = AGENTS[agent] + " " + RULES
    if agent == "atlas":
        text += " Co-founder style: " + PERSONAS.get(project.get("persona") or "analyst", "")
    return text


def plan_tasks(project, ctx, round_no, start_at):
    """Ask Atlas for this round's tasks and return rows ready to insert."""
    raw = ask_ai(
        system_for("atlas", project) + " Reply with JSON only.",
        ctx + f"\nPlan exactly {TASKS_PER_ROUND} tasks for round {round_no}, matching the founder's goal. "
        "Use agents scout (research), forge (product) and atlas (decisions). Do not include the report. "
        'Return a JSON list like [{"agent":"scout","title":"Size the market","say":"one friendly sentence the agent says while working"}]',
    )
    plan = json.loads(raw[raw.find("["): raw.rfind("]") + 1])[:TASKS_PER_ROUND]
    return [{"project_id": project["id"], "position": start_at + i, "round": round_no,
             "agent": t["agent"] if t.get("agent") in AGENTS else "atlas",
             "title": t["title"], "say": t.get("say", "")} for i, t in enumerate(plan)]


def write_report(project, ctx, round_no, user_id):
    """Atlas writes this round's report and, unless it is the last round, the
    tasks he wants to do next. Saved straight away so it is written only once."""
    last_round = round_no >= MAX_ROUNDS
    closing = (
        "This is the FINAL round, so finish the story and leave no next steps for yourself."
        if last_round else
        f"After this you get {MAX_ROUNDS - round_no} more round(s) of work."
    )
    raw = ask_ai(
        system_for("atlas", project).replace("Keep it under 250 words.", "Keep it under 700 words.").split("Only if you truly")[0],
        ctx + f"\nWrite the report for round {round_no}. {closing}\n"
        "Use these plain-text headings, each on its own line: Summary, What we found, "
        "Your tasks, What I will do next.\n"
        "Under 'Your tasks' list 2-3 things the FOUNDER must do by hand (talk to people, "
        "sign up for something, make a decision) - things an AI cannot do.\n"
        "Under 'What I will do next' list what the TEAM will research or build next.\n"
        + ("" if last_round else
           f"\nThen, on the very last line, add NEXT_TASKS: followed by JSON only, "
           f"exactly {TASKS_PER_ROUND} items, matching 'What I will do next', like\n"
           '[{"agent":"scout","title":"Check pricing","say":"one friendly sentence said while working"}]'),
        max_tokens=2000,
    )

    report, next_tasks = split_next_tasks(raw)
    db.table("projects").update({
        "report": report,
        "report_round": round_no,
        "next_tasks": json.dumps(next_tasks) if next_tasks else None,
        "status": "done" if last_round else "paused",
    }).eq("id", project["id"]).execute()

    # Long-term memory costs an extra call, so we only do it once, at the very end.
    if last_round:
        facts = ask_ai(
            "You extract lasting facts. Reply with 3 to 5 short lines, one fact per line, no numbering.",
            f"Founder's project:\n{ctx}\nReport:\n{report[:3000]}\n\nList facts worth remembering about this founder "
            "(their goals, constraints, market, preferences) for future projects.",
            max_tokens=300,
        )
        lines = [l.strip("-\u2022 ").strip() for l in facts.splitlines() if l.strip()][:5]
        if lines:
            db.table("memories").insert([{"user_id": user_id, "content": l} for l in lines]).execute()
    return report


def fetch_state(project_id, user_id):
    """Re-read everything from the database. The browser trusts this, not its own memory."""
    project = db.table("projects").select("*").eq("id", project_id).eq("user_id", user_id).single().execute().data
    tasks = db.table("tasks").select("*").eq("project_id", project_id).order("position").execute().data
    return project, tasks


def split_next_tasks(raw):
    """Separate the readable report from the NEXT_TASKS JSON Atlas adds at the end."""
    if "NEXT_TASKS:" not in raw:
        return raw.strip(), None
    report, _, tail = raw.partition("NEXT_TASKS:")
    try:
        items = json.loads(tail[tail.find("["): tail.rfind("]") + 1])
        items = [t for t in items if isinstance(t, dict) and t.get("title")]
        return report.strip(), items or None
    except Exception:
        return report.strip(), None   # unreadable JSON: we will just ask again later


# ---------- the one endpoint ----------
@app.post("/api/py/agent")
def agent(body: Body, authorization: str | None = Header(default=None)):
    user = current_user(authorization)
    project, tasks, memories, messages = load(body.project_id, user.id)
    ctx = context(project, tasks, memories, messages)

    round_no = project.get("round") or 1

    if body.action == "tick":
        # ONE step per call. The order below is the whole flow, decided here so the
        # browser cannot get it wrong, no matter what it still has on screen.

        # 1. No tasks for this round yet? Plan them.
        if not [t for t in tasks if (t.get("round") or 1) == round_no]:
            db.table("tasks").insert(plan_tasks(project, ctx, round_no, start_at=len(tasks))).execute()
            project, tasks = fetch_state(project["id"], user.id)
            return {"stage": "planned", "project": project, "tasks": tasks}

        # 2. A task still waiting? Run exactly one.
        task = next((t for t in tasks if t["status"] != "done"), None)
        if task:
            reply = ask_ai(system_for(task["agent"], project), ctx + f"\nYour task now: {task['title']}")
            if reply.startswith("QUESTION:"):
                question = reply.removeprefix("QUESTION:").strip()
                db.table("messages").insert({"project_id": project["id"], "role": "agent",
                                             "agent": task["agent"], "content": question}).execute()
                db.table("projects").update({"status": "paused"}).eq("id", project["id"]).execute()
                project, tasks = fetch_state(project["id"], user.id)
                return {"stage": "question", "question": question, "project": project, "tasks": tasks}
            db.table("tasks").update({"status": "done", "result": reply,
                                      "say": reply.split("\n")[0][:200]}).eq("id", task["id"]).execute()
            project, tasks = fetch_state(project["id"], user.id)
            return {"stage": "working", "project": project, "tasks": tasks}

        # 3. Every task is done. Write this round's report, once.
        if (project.get("report_round") or 0) < round_no:
            write_report(project, ctx, round_no, user.id)
            project, tasks = fetch_state(project["id"], user.id)
            return {"stage": "report", "project": project, "tasks": tasks}

        # 4. Nothing left to do: the founder decides what happens next.
        return {"stage": "idle", "project": project, "tasks": tasks}

    if body.action == "answer":
        db.table("messages").insert({"project_id": project["id"], "role": "founder", "content": body.answer or ""}).execute()
        db.table("projects").update({"status": "running"}).eq("id", project["id"]).execute()
        project, tasks = fetch_state(project["id"], user.id)
        return {"stage": "working", "project": project, "tasks": tasks}

    if body.action == "next":
        # The founder pressed "Go for it". Start the next round.
        if round_no >= MAX_ROUNDS:
            raise HTTPException(400, "This project has finished all its rounds.")
        if any(t["status"] != "done" for t in tasks):
            raise HTTPException(400, "This round is still running. Let the team finish first.")
        if (project.get("report_round") or 0) < round_no:
            raise HTTPException(400, "This round has no report yet.")

        new_round = round_no + 1
        saved = json.loads(project.get("next_tasks") or "null")
        if saved:
            rows = [{"project_id": project["id"], "position": len(tasks) + i, "round": new_round,
                     "agent": t["agent"] if t.get("agent") in AGENTS else "atlas",
                     "title": t["title"], "say": t.get("say", "")}
                    for i, t in enumerate(saved[:TASKS_PER_ROUND])]
            db.table("tasks").insert(rows).execute()
        # If Atlas left no usable list, tick will plan this round on its next call.
        db.table("projects").update({"round": new_round, "status": "running",
                                     "next_tasks": None}).eq("id", project["id"]).execute()
        project, tasks = fetch_state(project["id"], user.id)
        return {"stage": "working", "project": project, "tasks": tasks}

    raise HTTPException(400, "Unknown action")
