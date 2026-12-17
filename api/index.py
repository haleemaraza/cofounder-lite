"""
Co-founder Lite agents — one Python file, run by Vercel at /api/py/agent.

Actions (the website sends one per request):
  plan    → Atlas writes 6 tasks for the project
  step    → the next task runs with its agent's persona (may return a question instead)
  answer  → saves the founder's answer to an agent's question
  report  → Atlas writes the final report and saves long-term memories
"""
import os
import json
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from anthropic import Anthropic
from supabase import create_client

try:  # on your laptop, read keys from .env.local (Vercel sets them for you)
    from dotenv import load_dotenv
    load_dotenv(".env.local")
except ImportError:
    pass

MODEL = os.environ.get("CLAUDE_MODEL", "claude-haiku-5-5")
claude = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
db = create_client(os.environ["NEXT_PUBLIC_SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
app = FastAPI(docs_url="/api/py/docs", openapi_url="/api/py/openapi.json")

# ---------- the team ----------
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


def ask_claude(system, prompt, max_tokens=800):
    msg = claude.messages.create(
        model=MODEL, max_tokens=max_tokens, system=system,
        messages=[{"role": "user", "content": prompt}],
    )
    return msg.content[0].text.strip()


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
        f"Stage: {project['stage']}\nGoal for this session: {project['goal']}\n\n"
        f"Team findings so far:\n{done}\n\nQuestions and answers with the founder:\n{chat}\n"
    )


def system_for(agent, project):
    text = AGENTS[agent] + " " + RULES
    if agent == "atlas":
        text += " Co-founder style: " + PERSONAS.get(project.get("persona") or "analyst", "")
    return text


# ---------- the one endpoint ----------
@app.post("/api/py/agent")
def agent(body: Body, authorization: str | None = Header(default=None)):
    user = current_user(authorization)
    project, tasks, memories, messages = load(body.project_id, user.id)
    ctx = context(project, tasks, memories, messages)

    if body.action == "plan":
        if tasks:  # already planned
            return {"tasks": tasks}
        raw = ask_claude(
            system_for("atlas", project) + " Reply with JSON only.",
            ctx + "\nPlan exactly 6 tasks for the team, matching the founder's goal. "
            "Use agents scout (research), forge (product) and atlas (decisions). Do not include the final report. "
            'Return a JSON list like [{"agent":"scout","title":"Size the market","say":"one friendly sentence the agent says while working"}]',
        )
        plan = json.loads(raw[raw.find("["): raw.rfind("]") + 1])[:6]
        rows = [{"project_id": project["id"], "position": i, "agent": t["agent"] if t["agent"] in AGENTS else "atlas",
                 "title": t["title"], "say": t.get("say", "")} for i, t in enumerate(plan)]
        tasks = db.table("tasks").insert(rows).execute().data
        return {"tasks": sorted(tasks, key=lambda t: t["position"])}

    if body.action == "step":
        task = next((t for t in tasks if t["status"] != "done"), None)
        if not task:
            return {"tasks": tasks}
        reply = ask_claude(system_for(task["agent"], project), ctx + f"\nYour task now: {task['title']}")
        if reply.startswith("QUESTION:"):
            question = reply.removeprefix("QUESTION:").strip()
            db.table("messages").insert({"project_id": project["id"], "role": "agent", "agent": task["agent"], "content": question}).execute()
            db.table("projects").update({"status": "paused"}).eq("id", project["id"]).execute()
            return {"tasks": tasks, "question": question}
        say = reply.split("\n")[0][:200]
        db.table("tasks").update({"status": "done", "result": reply, "say": say}).eq("id", task["id"]).execute()
        tasks = db.table("tasks").select("*").eq("project_id", project["id"]).order("position").execute().data
        return {"tasks": tasks}

    if body.action == "answer":
        db.table("messages").insert({"project_id": project["id"], "role": "founder", "content": body.answer or ""}).execute()
        db.table("projects").update({"status": "running"}).eq("id", project["id"]).execute()
        return {"ok": True}

    if body.action == "report":
        report = ask_claude(
            system_for("atlas", project).replace("Keep it under 250 words.", "Keep it under 900 words.").split("Only if you truly")[0],
            ctx + "\nWrite the final report with these headings: Summary, Market, Competitors, Target customer, "
            "MVP plan, Risks, Next 7 days. Use plain text headings on their own line.",
            max_tokens=2000,
        )
        db.table("projects").update({"report": report, "status": "done"}).eq("id", project["id"]).execute()
        # long-term memory: a few lasting facts about this founder for next time
        facts = ask_claude(
            "You extract lasting facts. Reply with 3 to 5 short lines, one fact per line, no numbering.",
            f"Founder's project:\n{ctx}\nReport:\n{report[:3000]}\n\nList facts worth remembering about this founder "
            "(their goals, constraints, market, preferences) for future projects.",
            max_tokens=300,
        )
        lines = [l.strip("-• ").strip() for l in facts.splitlines() if l.strip()][:5]
        if lines:
            db.table("memories").insert([{"user_id": user.id, "content": l} for l in lines]).execute()
        return {"report": report}

    raise HTTPException(400, "Unknown action")
